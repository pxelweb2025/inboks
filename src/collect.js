// The scheduled news collector. Runs every 5 minutes and handles a small batch of
// sources each time, so it stays inside Cloudflare's free-plan limits.
import { SOURCES, MAX_AGE_DAYS } from './config.js';
import { parseXmlFeed, parseWpJson, looksLikeFeed, feedLinksFromHtml, FALLBACK_PATHS, WP_API_PATH } from './feed.js';
import { assess } from './classify.js';
import { cleanSummary, normalizeUrl, titleKey, truncate } from './text.js';

const USER_AGENT = 'InboksBot/1.0 (+https://inboks.ca/sources)';
const BATCH_SOURCES = 6;          // sources per run
const BATCH_SUBREQUESTS = 40;     // free plan allows 50 outbound requests per run
const MIN = 60_000, HOUR = 60 * MIN, DAY = 24 * HOUR;
const RECHECK_OK = 45 * MIN;
const RECHECK_NOFEED = 7 * DAY;

export async function collect(env, { now = Date.now(), force = false } = {}) {
  const db = env.DB;
  const log = [];
  const hasSources = await db.prepare('SELECT COUNT(*) AS n FROM sources').first('n');
  if (!hasSources || force || new Date(now).getUTCMinutes() < 5) await syncSources(db);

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

  if (new Date(now).getUTCHours() === 3 && new Date(now).getUTCMinutes() < 5) {
    await db.prepare('DELETE FROM stories WHERE published < ?').bind(now - 400 * DAY).run();
  }
  return log;
}

// Copies the source list from config.js into the database.
export async function syncSources(db) {
  const stmts = SOURCES.map((s) => {
    let feed = s.feed || null, type = s.feed ? 'rss' : null, status = null;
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
        status = CASE
          WHEN ?9 IS NOT NULL THEN ?9
          WHEN sources.status IN ('disabled','needs_id') THEN 'new'
          ELSE sources.status END`)
      .bind(s.id, s.name, s.homepage, s.category, s.filter, s.corporate ? 1 : 0, feed, type, status, s.disabled || null);
  });
  await db.batch(stmts);
}

async function get(url, budget, accept) {
  if (budget.left <= 0) throw new Error('request budget used up for this run');
  budget.left--;
  const res = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT, Accept: accept || 'application/rss+xml, application/atom+xml, application/xml, text/xml, text/html;q=0.8, */*;q=0.5' },
    redirect: 'follow',
    signal: AbortSignal.timeout(10_000),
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
    const res = await get(src.feed_url, budget, src.feed_type === 'wp' ? 'application/json' : undefined);
    if (!res.ok) throw new Error(`Feed returned HTTP ${res.status}`);
    found = src.feed_type === 'wp'
      ? { type: 'wp', json: await res.json() }
      : { type: src.feed_type, body: await res.text() };
  }

  const items = found.type === 'wp' ? parseWpJson(found.json) : parseXmlFeed(found.body || '');
  if (!items.length && found.type !== 'wp' && !looksLikeFeed(found.body || '')) throw new Error('Response was not a feed');

  const added = await saveItems(db, src, items, now);
  await db.prepare(`UPDATE sources SET status='ok', error=NULL, last_checked=?, last_ok=?, fail_count=0 WHERE id=?`)
    .bind(now, now, src.id).run();
  return `${items.length} items, ${added} new`;
}

export function prepareItems(src, items, now) {
  const oldest = now - MAX_AGE_DAYS * DAY;
  const out = [];
  for (const it of items) {
    const url = normalizeUrl(it.link, src.homepage);
    if (!url) continue;
    const published = it.date && it.date <= now + 2 * DAY ? Math.min(it.date, now) : now;
    if (published < oldest) continue;
    const title = truncate(it.title, 220);
    const summary = cleanSummary(it.summary, title);
    const { keep, score } = assess({ title, summary }, src);
    if (!keep) continue;
    out.push({ url, title, key: titleKey(title), summary, published, score, videoId: it.videoId });
  }
  return out;
}

async function saveItems(db, src, items, now) {
  const rows = prepareItems(src, items, now);
  if (!rows.length) return 0;
  const stmts = rows.map((r) => db.prepare(`
    INSERT OR IGNORE INTO stories (url, title, title_key, summary, source_id, category, published, collected, score, corporate, video_id)
    SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11
    WHERE NOT EXISTS (SELECT 1 FROM stories WHERE title_key = ?3 AND published > ?12)`)
    .bind(r.url, r.title, r.key, r.summary, src.id, src.category, r.published, now, r.score, src.corporate ? 1 : 0, r.videoId, now - 60 * DAY));
  const results = await db.batch(stmts);
  return results.reduce((n, x) => n + (x.meta?.changes || 0), 0);
}
