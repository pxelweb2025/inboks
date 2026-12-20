// The scheduled news collector. Runs every 5 minutes and handles a small batch of
// sources each time, so it stays inside Cloudflare's free-plan limits.
import { SOURCES, MAX_AGE_DAYS, EV_HEADLINE, ROUTED, ROUTE_TOPICS, CATEGORY, CONDO_MARKET } from './config.js';
import { parseXmlFeed, parseWpJson, parsePage, pageImage, looksLikeFeed, feedLinksFromHtml, FALLBACK_PATHS, WP_API_PATH } from './feed.js';
import { assess, bestTopic, sentenceWith } from './classify.js';
import { cleanSummary, normalizeUrl, titleKey, truncate } from './text.js';

const USER_AGENT = 'InboksBot/1.0 (+https://inboks.ca/sources)';
const BATCH_SOURCES = 6;          // sources per run
const BATCH_SUBREQUESTS = 40;     // free plan allows 50 outbound requests per run
const MIN = 60_000, HOUR = 60 * MIN, DAY = 24 * HOUR;
const RECHECK_OK = 45 * MIN;
const RECHECK_NOFEED = 7 * DAY;
const BY_ID = Object.fromEntries(SOURCES.map((s) => [s.id, s]));
const EV_RE = new RegExp(`(?<![\\p{L}\\p{N}])(?:${EV_HEADLINE.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?![\\p{L}\\p{N}])`, 'iu');
// EV-charging headlines go to the EV Charging topic whatever the source
// Multi-subject sources (CCI, ACMO, CondoBusiness...) are filed per story by keywords
const CONDO_MARKET_RE = new RegExp(`(?<![\\p{L}\\p{N}])(?:${CONDO_MARKET.join('|')})(?![\\p{L}\\p{N}])`, 'iu');
export function topicFor(title, category, sourceId, summary = '') {
  if (category === 'video') return category;
  if (EV_RE.test(title)) return 'ev';
  if (ROUTED.has(sourceId)) {
    // A source can be kept out of some topics (e.g. CondoBusiness never goes to Condo Law)
    const skip = BY_ID[sourceId]?.notTopics;
    const t = bestTopic({ title, summary }, skip ? ROUTE_TOPICS.filter((x) => !skip.includes(x)) : ROUTE_TOPICS);
    // Real Estate is for the condo market only
    if (t === 'real-estate' && !CONDO_MARKET_RE.test(`${title} ${summary}`)) return category;
    return t || category;
  }
  return category;
}

export async function collect(env, { now = Date.now(), force = false } = {}) {
  const db = env.DB;
  const log = [];
  const hasSources = await db.prepare('SELECT COUNT(*) AS n FROM sources').first('n');
  const inDb = await db.prepare(`SELECT COUNT(*) AS n FROM sources WHERE id IN (SELECT value FROM json_each(?))`).bind(JSON.stringify(SOURCES.map((s) => s.id))).first('n');
  if (!hasSources || force || inDb !== SOURCES.length || new Date(now).getUTCMinutes() < 5) {
    try {
      await syncSources(db);
      await runOnce(db);
      const removed = await reassess(db, now);
      log.push(`refresh: sources synced, ${removed} stories removed by filter`);
    } catch (e) {
      log.push(`refresh failed: ${String(e?.message || e).slice(0, 300)}`);
    }
  }

  const due = await db.prepare(`
    SELECT * FROM sources
    WHERE (status IN ('new','ok') AND last_checked < ?1)
       OR (status = 'error'  AND last_checked < ?1 - MIN(fail_count, 12) * 7200000)
       OR (status = 'nofeed' AND last_checked < ?2)
    ORDER BY last_checked ASC LIMIT ?3`)
    .bind(now - RECHECK_OK, now - RECHECK_NOFEED, BATCH_SOURCES).all();

  const budget = { left: BATCH_SUBREQUESTS };
  for (const src of due.results || []) {
    if (budget.left < 2) break;
    try {
      const r = await processSource(db, src, budget, now);
      log.push(`${src.id}: ${r}`);
    } catch (e) {
      const msg = String(e?.message || e).slice(0, 300);
      await db.prepare(`UPDATE sources SET status='error', error=?, last_checked=?, fail_count=fail_count+1 WHERE id=?`)
        .bind(msg, now, src.id).run();
      log.push(`${src.id}: error ${msg}`);
    }
  }

  // Pictures: for recent stories whose feed had none, read the article's social-preview image
  if (budget.left >= 2) {
    try {
      const n = await fillImages(db, budget, Math.min(8, budget.left));
      if (n) log.push(`pictures: checked ${n} articles`);
    } catch (e) {
      log.push(`pictures failed: ${String(e?.message || e).slice(0, 200)}`);
    }
  }

  if (new Date(now).getUTCHours() === 3 && new Date(now).getUTCMinutes() < 5) {
    await db.prepare('DELETE FROM stories WHERE published < ?').bind(now - 400 * DAY).run();
  }
  return log;
}

// One-time clean-ups, each run once and remembered in the meta table.
const ONCE = [
  // metroEV was first read from its blog page with headlines and links out of step
  ['metroev-page-cleanup', "DELETE FROM stories WHERE source_id = 'metroev'"],
  // Look again for a photo inside articles that had no share picture
  ['recheck-pictures-1', "UPDATE stories SET image = NULL WHERE image = ''"],
  // CondoBusiness no longer files stories under Condo Law
  ['condobiz-out-of-condo-law', "UPDATE stories SET category = 'building' WHERE source_id = 'condobiz' AND category = 'governance'"],
];
export async function runOnce(db) {
  for (const [key, sql] of ONCE) {
    const done = await db.prepare('SELECT 1 FROM meta WHERE key = ?').bind('once:' + key).first();
    if (done) continue;
    await db.batch([db.prepare(sql), db.prepare("INSERT INTO meta (key, value) VALUES (?, 'done')").bind('once:' + key)]);
  }
}

// Copies the source list from config.js into the database.
export async function syncSources(db) {
  const stmts = SOURCES.map((s) => {
    let feed = s.feed || (s.page ? s.page.url : null), type = s.feed ? 'rss' : (s.page ? 'page' : null), status = null;
    if (s.channel !== undefined) {
      if (s.channel) { feed = `https://www.youtube.com/feeds/videos.xml?channel_id=${s.channel}`; type = 'youtube'; }
      else status = 'needs_id';
    }
    if (s.disabled) status = 'disabled';
    return db.prepare(`
      INSERT INTO sources (id, name, homepage, category, filter, corporate, feed_url, feed_type, status, note)
      VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, COALESCE(?9, 'new'), ?10)
      ON CONFLICT(id) DO UPDATE SET
        name=?2, homepage=?3, category=?4, filter=?5, corporate=?6, note=?10,
        feed_url = COALESCE(?7, CASE WHEN sources.feed_type = 'youtube' THEN NULL ELSE sources.feed_url END),
        feed_type = COALESCE(?8, CASE WHEN sources.feed_type = 'youtube' THEN NULL ELSE sources.feed_type END),
        last_checked = CASE WHEN ?7 IS NOT NULL AND sources.feed_url IS NOT ?7 THEN 0 ELSE sources.last_checked END,
        status = CASE
          WHEN ?9 IS NOT NULL THEN ?9
          WHEN ?7 IS NOT NULL AND sources.feed_url IS NOT ?7 THEN 'new'
          WHEN sources.status IN ('disabled','needs_id') THEN 'new'
          ELSE sources.status END`)
      .bind(s.id, s.name, s.homepage, s.category, s.filter, s.corporate ? 1 : 0, feed, type, status, s.disabled || null);
  });
  // Remove sources that were taken out of config.js
  const ids = SOURCES.map((s) => s.id);
  // One JSON value instead of 100+ separate values (D1 allows at most 100 per query)
  stmts.push(db.prepare('DELETE FROM sources WHERE id NOT IN (SELECT value FROM json_each(?))').bind(JSON.stringify(ids)));
  // Stories left from removed sources are hidden and would block current sources from
  // adding the same links, so clear them out
  stmts.push(db.prepare('DELETE FROM stories WHERE source_id NOT IN (SELECT value FROM json_each(?))').bind(JSON.stringify(ids)));
  await db.batch(stmts);
}

// Re-applies the current relevance rules to recent stories, so rule changes also
// clean up stories collected earlier.
export async function reassess(db, now) {
  const rows = (await db.prepare(`SELECT st.id, st.title, st.summary, st.category AS cur, so.id AS sid, so.category, so.filter, so.corporate
    FROM stories st JOIN sources so ON so.id = st.source_id WHERE st.collected > ?`).bind(now - 30 * DAY).all()).results || [];
  const drop = rows.filter((r) => !assess(r, { ...r, require: BY_ID[r.sid]?.require, requireTitle: BY_ID[r.sid]?.requireTitle }).keep).map((r) => r.id);
  // Move earlier EV-charging stories into the EV Charging topic
  const toEv = rows.filter((r) => !drop.includes(r.id) && topicFor(r.title, r.category, '') === 'ev').map((r) => r.id);
  for (let i = 0; i < toEv.length; i += 50) {
    const chunk = toEv.slice(i, i + 50);
    await db.prepare(`UPDATE stories SET category = 'ev' WHERE id IN (${chunk.map(() => '?').join(',')})`).bind(...chunk).run();
  }
  // Re-route recent stories from mixed-topic sources when the topic rules change
  const moves = rows.filter((r) => !drop.includes(r.id) && ROUTED.has(r.sid))
    .map((r) => ({ id: r.id, to: topicFor(r.title, r.category, r.sid, r.summary), from: r.cur }))
    .filter((x) => x.to !== x.from && x.from !== 'ev' && x.from !== 'video');
  if (moves.length) await db.batch(moves.map((x) => db.prepare('UPDATE stories SET category = ? WHERE id = ?').bind(x.to, x.id)));
  // The Market topic was renamed Real Estate
  await db.prepare("UPDATE stories SET category = 'real-estate' WHERE category = 'market'").run();
  // Re-file stories whose topic no longer exists (e.g. the old Management topic), at any age
  const orphans = (await db.prepare(`SELECT st.id, st.title, st.summary, st.source_id, so.category AS def FROM stories st
    JOIN sources so ON so.id = st.source_id WHERE st.category NOT IN (SELECT value FROM json_each(?))`)
    .bind(JSON.stringify(Object.keys(CATEGORY))).all()).results || [];
  if (orphans.length) {
    await db.batch(orphans.map((r) => db.prepare('UPDATE stories SET category = ? WHERE id = ?')
      .bind(topicFor(r.title, CATEGORY[r.def] ? r.def : 'governance', r.source_id, r.summary), r.id)));
  }
  for (let i = 0; i < drop.length; i += 50) {
    const chunk = drop.slice(i, i + 50);
    await db.prepare(`DELETE FROM stories WHERE id IN (${chunk.map(() => '?').join(',')})`).bind(...chunk).run();
  }
  return drop.length;
}

async function get(url, budget, accept) {
  if (budget.left <= 0) throw new Error('request budget used up for this run');
  budget.left--;
  const res = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT, Accept: accept || 'application/rss+xml, application/atom+xml, application/xml, text/xml, text/html;q=0.8, */*;q=0.5' },
    redirect: 'follow',
    signal: AbortSignal.timeout(accept === 'text/html' ? 20_000 : 10_000),
    cf: { cacheTtl: 300 },
  });
  return res;
}

async function tryFeed(url, budget) {
  try {
    const res = await get(url, budget);
    if (!res.ok) return null;
    const text = await res.text();
    return looksLikeFeed(text) ? text : null;
  } catch { return null; }
}

async function tryWp(base, budget) {
  try {
    const url = new URL(WP_API_PATH, base).toString();
    const res = await get(url, budget, 'application/json');
    if (!res.ok || !(res.headers.get('content-type') || '').includes('json')) return null;
    const json = await res.json();
    return Array.isArray(json) && json.length ? { url, json } : null;
  } catch { return null; }
}

// Finds a feed for a source that has none yet.
async function discover(src, budget) {
  const base = src.homepage.endsWith('/') ? src.homepage : src.homepage + '/';
  try {
    const res = await get(base, budget, 'text/html');
    if (res.ok) {
      const html = await res.text();
      if (looksLikeFeed(html)) return { url: base, type: 'rss', body: html };
      for (const link of feedLinksFromHtml(html, res.url || base).slice(0, 2)) {
        const body = await tryFeed(link, budget);
        if (body) return { url: link, type: 'rss', body };
      }
    }
  } catch {}
  for (const p of FALLBACK_PATHS) {
    if (budget.left < 2) return null;
    const url = new URL(p, base).toString();
    const body = await tryFeed(url, budget);
    if (body) return { url, type: 'rss', body };
  }
  const wp = await tryWp(base, budget);
  if (wp) return { url: wp.url, type: 'wp', json: wp.json };
  return null;
}

async function processSource(db, src, budget, now) {
  let found;
  if (!src.feed_url) {
    found = await discover(src, budget);
    if (!found) {
      if (budget.left <= 0) return 'paused (will continue next run)';
      await db.prepare(`UPDATE sources SET status='nofeed', last_checked=?, error='No feed found automatically. Add one by hand in config.js.' WHERE id=?`)
        .bind(now, src.id).run();
      return 'no feed found';
    }
    await db.prepare('UPDATE sources SET feed_url=?, feed_type=? WHERE id=?').bind(found.url, found.type, src.id).run();
  } else {
    const accept = src.feed_type === 'wp' ? 'application/json' : src.feed_type === 'page' ? 'text/html' : undefined;
    const res = await get(src.feed_url, budget, accept);
    if (!res.ok) throw new Error(`${src.feed_type === 'page' ? 'News page' : 'Feed'} returned HTTP ${res.status}`);
    found = src.feed_type === 'wp'
      ? { type: 'wp', json: await res.json() }
      : { type: src.feed_type, body: await res.text(), url: res.url || src.feed_url };
  }

  let items;
  if (found.type === 'page') {
    const cfg = BY_ID[src.id]?.page;
    if (!cfg) throw new Error('Page reader settings missing in config.js');
    items = parsePage(found.body || '', found.url, cfg.match);
    if (!items.length) throw new Error('No matching story links found on the news page (the site layout may have changed)');
  } else {
    items = found.type === 'wp' ? parseWpJson(found.json) : parseXmlFeed(found.body || '');
    if (!items.length && found.type !== 'wp' && !looksLikeFeed(found.body || '')) throw new Error('Response was not a feed');
  }

  const added = await saveItems(db, src, items, now);
  await db.prepare(`UPDATE sources SET status='ok', error=NULL, last_checked=?, last_ok=?, fail_count=0 WHERE id=?`)
    .bind(now, now, src.id).run();
  return `${items.length} items, ${added} new`;
}

export function prepareItems(src, items, now) {
  src = { ...src, require: src.require || BY_ID[src.id]?.require, requireTitle: src.requireTitle ?? BY_ID[src.id]?.requireTitle };
  const oldest = now - MAX_AGE_DAYS * DAY;
  const out = [];
  for (const it of items) {
    const url = normalizeUrl(it.link, src.homepage);
    if (!url) continue;
    // Undated links from a news page: on the first visit, file them as older items so
    // they don't crowd the top of the homepage; later new links are dated when first seen.
    const firstVisit = !src.last_ok;
    const published = it.date && it.date <= now + 2 * DAY ? Math.min(it.date, now)
      : firstVisit ? now - 45 * DAY - (it.order || 0) * HOUR : now;
    if (published < oldest) continue;
    const title = truncate(it.title, 220);
    let summary = cleanSummary(it.summary, title);
    let { keep, score } = assess({ title, summary }, src);
    if (!keep && src.require?.length && it.body) {
      // Market reports often mention condos only further down: show that sentence as the summary
      const hit = sentenceWith(it.body, src.require);
      if (hit) {
        const alt = truncate(hit, 240);
        const again = assess({ title, summary: alt }, src);
        if (again.keep) { summary = alt; keep = true; score = again.score; }
      }
    }
    if (!keep) continue;
    out.push({ url, title, key: titleKey(title), summary, published, score, videoId: it.videoId, image: it.image || null, category: topicFor(title, src.category, src.id, summary) });
  }
  return out;
}

async function saveItems(db, src, items, now) {
  const rows = prepareItems(src, items, now);
  if (!rows.length) return 0;
  const stmts = rows.map((r) => db.prepare(`
    INSERT OR IGNORE INTO stories (url, title, title_key, summary, source_id, category, published, collected, score, corporate, video_id, image)
    SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?13
    WHERE NOT EXISTS (SELECT 1 FROM stories WHERE title_key = ?3 AND published > ?12)`)
    .bind(r.url, r.title, r.key, r.summary, src.id, r.category, r.published, now, r.score, src.corporate ? 1 : 0, r.videoId, now - 60 * DAY, r.image));
  const added = (await db.batch(stmts)).reduce((n, x) => n + (x.meta?.changes || 0), 0);
  // Give stories collected before pictures were supported their feed picture
  const withImg = rows.filter((r) => r.image);
  if (withImg.length) {
    await db.batch(withImg.map((r) => db.prepare("UPDATE stories SET image = ? WHERE url = ? AND (image IS NULL OR image = '')").bind(r.image, r.url)));
  }
  return added;
}

// Reads og:image from article pages for stories without a picture.
// image NULL = not checked yet, '' = checked, none found.
export async function fillImages(db, budget, max) {
  const rows = (await db.prepare(`SELECT id, url FROM stories WHERE image IS NULL AND category != 'video'
    ORDER BY published DESC LIMIT ?`).bind(max).all()).results || [];
  for (const r of rows) {
    let img = null;
    try {
      const res = await get(r.url, budget, 'text/html');
      if (res.ok && /html/i.test(res.headers.get('content-type') || '')) img = pageImage(await res.text(), res.url || r.url);
    } catch {}
    await db.prepare('UPDATE stories SET image = ? WHERE id = ?').bind(img || '', r.id).run();
  }
  return rows.length;
}
