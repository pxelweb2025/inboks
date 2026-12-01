// Inboks — Cloudflare Worker entry point: web pages + scheduled collector.
import { collect } from './collect.js';
import { CATEGORY } from './config.js';
import * as R from './render.js';
import { SCHEMA } from './schema.js';
import { SOURCES } from './config.js';
import { parsePage, parseXmlFeed } from './feed.js';
import { prepareItems } from './collect.js';
import { assess } from './classify.js';
import * as I from './icons.js';
import { artSvg } from './art.js';

// Creates the database tables on first run, so no manual setup is needed.
let schemaReady = false;
async function ensureSchema(db) {
  if (schemaReady) return;
  const have = await db.prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE name IN ('sources','stories','stories_fts','keydates','meta')").first('n');
  if (have < 5) {
    for (const sql of SCHEMA) await db.prepare(sql).run();
  }
  // Add columns introduced after the first version
  const cols = (await db.prepare("SELECT name FROM pragma_table_info('stories')").all()).results.map((r) => r.name);
  if (!cols.includes('image')) await db.prepare('ALTER TABLE stories ADD COLUMN image TEXT').run();
  schemaReady = true;
}

const PAGE_SIZE = 24;
const STORY_COLS = `s.id, s.url, s.title, s.summary, s.source_id, s.category, s.published, s.corporate, s.video_id, s.score, s.image,
  src.name AS source_name, src.homepage AS source_homepage`;
const FROM = 'FROM stories s JOIN sources src ON src.id = s.source_id';

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method not allowed', { status: 405 });

    // Manual collector run (protected): /admin/collect?key=YOUR_ADMIN_KEY
    if (url.pathname === '/admin/collect') {
      if (!env.ADMIN_KEY || url.searchParams.get('key') !== env.ADMIN_KEY) return new Response('Not found', { status: 404 });
      const log = await collect(env, { force: true });
      return new Response(log.join('\n') || 'Nothing due right now.', { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });
    }

    // Live status for checking the collector (never cached)
    if (url.pathname === '/status.json' || url.pathname.startsWith('/status/live')) {
      const db = env.DB;
      await ensureSchema(db);
      const counts = (await db.prepare('SELECT status, COUNT(*) AS n FROM sources GROUP BY status').all()).results;
      const rows = (await db.prepare(`SELECT id, status, feed_type, last_checked, error FROM sources
        WHERE id IN ('tarion','acmo','acmo-news','cci','ccito','ccieo','ccihur','ccilon','onnews-mpbsdp','onnews-mmah','statcan-housing','statcan-construction','cmrao','orr','statcan','onnews')`).all()).results;
      let collector = null;
      try { collector = JSON.parse((await db.prepare("SELECT value FROM meta WHERE key = 'collector'").first('value')) || 'null'); } catch {}
      const stories = await db.prepare('SELECT COUNT(*) AS n, MAX(collected) AS last FROM stories').first();
      return new Response(JSON.stringify({ now: Date.now(), build: 'status-v1', collector, counts, stories, rows }, null, 1),
        { headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
    }

    // Look up a YouTube channel ID from a channel, handle or video address (youtube.com only)
    if (url.pathname === '/status/yt' || url.pathname.startsWith('/status/yt/')) {
      // /status/yt/h/<handle>, /status/yt/c/<channel id>, /status/yt/v/<video id>, /status/yt/u/<user name>
      const [, , , kind, val] = url.pathname.split('/');
      const target = kind && val ? ({ h: `https://www.youtube.com/@${val}`, c: `https://www.youtube.com/channel/${val}`,
        v: `https://www.youtube.com/watch?v=${val}`, u: `https://www.youtube.com/user/${val}` }[kind] || '') : (url.searchParams.get('u') || '');
      let t; try { t = new URL(target); } catch { return new Response('bad url', { status: 400 }); }
      if (!/(^|\.)youtube\.com$/.test(t.hostname)) return new Response('youtube only', { status: 400 });
      const r = await fetch(t.toString(), { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; InboksBot/1.0; +https://inboks.ca/sources)', 'Accept-Language': 'en-CA,en' } });
      const h = await r.text();
      const pick = (re) => (h.match(re) || [])[1] || null;
      const out = {
        status: r.status,
        channelId: pick(/"(?:externalId|channelId)":"(UC[\w-]{22})"/) || pick(/channel\/(UC[\w-]{22})/),
        title: pick(/<meta property="og:title" content="([^"]*)"/) || pick(/<title>([^<]*)<\/title>/),
        author: pick(/"ownerChannelName":"([^"]*)"/) || pick(/"author":"([^"]*)"/),
      };
      if (out.channelId) {
        const f = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${out.channelId}`);
        const x = await f.text();
        out.feed = f.status;
        out.channelName = (x.match(/<title>([^<]*)<\/title>/) || [])[1] || null;
        out.latest = [...x.matchAll(/<entry>[\s\S]*?<title>([^<]*)<\/title>[\s\S]*?<published>([^<]*)<\/published>/g)].slice(0, 3).map((m) => `${m[2].slice(0, 10)} ${m[1]}`);
      }
      return new Response(JSON.stringify(out, null, 1), { headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
    }

    // Diagnose a feed source: which items does the filter keep, and why? (configured sources only)
    if (url.pathname.startsWith('/status/feed/')) {
      const fid = url.pathname.split('/')[3];
      const conf = SOURCES.find((x) => x.id === fid);
      if (!conf) return new Response('unknown source', { status: 404 });
      await ensureSchema(env.DB);
      const row = await env.DB.prepare('SELECT feed_url, feed_type, status, last_ok FROM sources WHERE id = ?').bind(fid).first();
      const feedUrl = conf.feed || row?.feed_url;
      if (!feedUrl || row?.feed_type === 'page') return new Response(JSON.stringify({ note: 'no feed', row }), { headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
      const src = { ...conf, last_ok: row?.last_ok || 0 };
      const stored = await env.DB.prepare('SELECT COUNT(*) AS n FROM stories WHERE source_id = ?').bind(fid).first('n');
      const r = await fetch(feedUrl, { headers: { 'User-Agent': 'InboksBot/1.0 (+https://inboks.ca/sources)' }, redirect: 'follow' });
      const items = parseXmlFeed(await r.text());
      const now = Date.now();
      const kept = new Set(prepareItems(src, items, now).map((x) => x.title));
      const rows = items.slice(0, 20).map((it) => ({ title: it.title, date: it.date ? new Date(it.date).toISOString() : null,
        summary: (it.summary || '').slice(0, 160), assess: assess({ title: it.title, summary: it.summary || '' }, src), kept: kept.has(it.title) }));
      return new Response(JSON.stringify({ feedUrl, row, stored, status: r.status, items: items.length, rows }, null, 1), { headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
    }

    // Diagnose a page-reader source: what does the site send our collector? (configured sources only)
    if (url.pathname.startsWith('/status/page')) {
      const pid = url.searchParams.get('id') || url.pathname.split('/')[3];
      const src = SOURCES.find((x) => x.id === pid && x.page);
      if (!src) return new Response('unknown source', { status: 404 });
      const r = await fetch(src.page.url, { headers: { 'User-Agent': 'InboksBot/1.0 (+https://inboks.ca/sources)', Accept: 'text/html' }, redirect: 'follow' });
      const body = await r.text();
      const items = parsePage(body, r.url || src.page.url, src.page.match);
      const hrefs = [...body.matchAll(/href\s*=\s*["']([^"']+)["']/gi)].map((m) => m[1]).filter((h) => !/\.(css|js|png|jpg|svg|ico|woff2?)(\?|$)/i.test(h));
      const near = url.searchParams.get('near');
      const i = near ? body.indexOf(near) : body.search(/news\/view|cm-magazine\/article/i);
      return new Response(JSON.stringify({ status: r.status, finalUrl: r.url, length: body.length,
        title: (body.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1], parsed: items.slice(0, 5),
        sampleHrefs: hrefs.slice(0, 60), snippet: i >= 0 ? body.slice(Math.max(0, i - 1500), i + 2500) : body.slice(0, 1500) }, null, 1),
        { headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
    }

    // App files (install as an app): no database needed
    const asset = appAsset(url.pathname, env);
    if (asset) return asset;

    // Short edge cache for anonymous page views
    const cache = caches.default;
    const cacheKey = new Request(url.toString(), { method: 'GET' });
    const hit = await cache.match(cacheKey);
    if (hit) return hit;

    let res;
    try {
      if (!env.DB) throw new Error('Database is not connected (DB binding missing).');
      await ensureSchema(env.DB);
      res = await route(url, env);
    } catch (e) {
      console.error(e);
      const detail = String(e?.message || e).slice(0, 300);
      const dbg = url.searchParams.has('diag');
      res = new Response(`Something went wrong. Please try again shortly.\n\nDetails: ${detail}${dbg ? '\n\n' + String(e?.stack || '').slice(0, 1500) : ''}`, { status: dbg ? 200 : 500, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });
    }
    if (res.status === 200 && !url.pathname.startsWith('/search')) {
      res.headers.set('cache-control', 'public, max-age=300');
      ctx.waitUntil(cache.put(cacheKey, res.clone()));
    }
    return res;
  },

  async scheduled(event, env, ctx) {
    ctx.waitUntil((async () => {
      const at = Date.now();
      let status;
      try {
        await ensureSchema(env.DB);
        const log = await collect(env);
        status = { at, ok: !log.some((l) => /refresh failed/.test(l)), log: log.slice(0, 12) };
      } catch (e) {
        status = { at, ok: false, log: [`collector failed: ${String(e?.message || e).slice(0, 300)}`] };
      }
      console.log(JSON.stringify(status));
      try {
        await env.DB.prepare("INSERT INTO meta (key, value) VALUES ('collector', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value")
          .bind(JSON.stringify(status)).run();
      } catch {}
    })());
  },
};

// ---- Installable app: manifest, icons and a small offline-friendly service worker ----
const ICONS = {
  '/icons/icon-192.png': I.ICON_192,
  '/icons/icon-512.png': I.ICON_512,
  '/icons/icon-maskable-512.png': I.ICON_MASKABLE,
  '/apple-touch-icon.png': I.APPLE_TOUCH,
  '/apple-touch-icon-precomposed.png': I.APPLE_TOUCH,
};
const pngCache = new Map();
const png = (b64) => {
  if (!pngCache.has(b64)) pngCache.set(b64, Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)));
  return pngCache.get(b64);
};

export const SW_VERSION = 'v1';
const SW_JS = `// Inboks service worker: lets the installed app open, and shows a friendly page when offline.
var C='inboks-${SW_VERSION}';
var OFFLINE='<!doctype html><html lang="en-CA"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Offline · Inboks</title><body style="font-family:system-ui,sans-serif;margin:0;display:grid;place-items:center;min-height:100vh;background:#F6F7F9;color:#0F1A2A;text-align:center;padding:24px"><div><h1 style="font-size:22px">You are offline</h1><p>Inboks needs a connection to load the latest condo news.</p><p><a href="/" style="color:#0E7C74">Try again</a></p></div></body></html>';
self.addEventListener('install',function(e){self.skipWaiting();e.waitUntil(caches.open(C).then(function(c){return c.addAll(['/','/icon.svg']).catch(function(){})}))});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(k){return Promise.all(k.filter(function(n){return n!==C}).map(function(n){return caches.delete(n)}))}).then(function(){return self.clients.claim()}))});
self.addEventListener('fetch',function(e){
  var r=e.request;if(r.method!=='GET')return;var u=new URL(r.url);if(u.origin!==location.origin)return;
  if(r.mode==='navigate'){
    e.respondWith(fetch(r).then(function(res){if(res.ok&&(u.pathname==='/'||u.pathname.indexOf('/topic/')===0)){var cp=res.clone();caches.open(C).then(function(c){c.put(r,cp)})}return res}).catch(function(){return caches.match(r).then(function(m){return m||caches.match('/')}).then(function(m){return m||new Response(OFFLINE,{headers:{'content-type':'text/html; charset=utf-8'}})})}));
  }
});
`;

function appAsset(path, env) {
  if (ICONS[path]) return new Response(png(ICONS[path]), { headers: { 'content-type': 'image/png', 'cache-control': 'public, max-age=604800' } });
  if (path === '/manifest.webmanifest') {
    const manifest = {
      id: '/',
      name: `${env.SITE_NAME} — Ontario condo news`,
      short_name: env.SITE_NAME,
      description: 'Ontario condominium news, in one place.',
      start_url: '/?source=app',
      scope: '/',
      display: 'standalone',
      background_color: '#FFFFFF',
      theme_color: '#0F1A2A',
      lang: 'en-CA',
      categories: ['news'],
      icons: [
        { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
        { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' },
      ],
      shortcuts: [
        { name: 'Saved stories', url: '/saved', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
        { name: 'Key dates', url: '/key-dates', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
      ],
    };
    return new Response(JSON.stringify(manifest), { headers: { 'content-type': 'application/manifest+json; charset=utf-8', 'cache-control': 'public, max-age=86400' } });
  }
  const art = path.match(/^\/art\/([a-z-]+)-(\d)\.svg$/);
  if (art) {
    const svg = artSvg(art[1], art[2]);
    if (svg) return new Response(svg, { headers: { 'content-type': 'image/svg+xml; charset=utf-8', 'cache-control': 'public, max-age=604800' } });
  }
  if (path === '/sw.js') return new Response(SW_JS, { headers: { 'content-type': 'application/javascript; charset=utf-8', 'cache-control': 'no-cache' } });
  return null;
}

const html = (body, status = 200) => new Response(body, { status, headers: {
  'content-type': 'text/html; charset=utf-8',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'content-security-policy': "default-src 'self'; img-src 'self' data: https:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; script-src 'self' 'unsafe-inline'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
} });
const xml = (body, type = 'application/xml') => new Response(body, { headers: { 'content-type': `${type}; charset=utf-8` } });

function pageNum(url) {
  const p = parseInt(url.searchParams.get('page') || '1', 10);
  return Number.isFinite(p) && p > 0 && p < 500 ? p : 1;
}

async function list(db, where, binds, page) {
  const r = await db.prepare(`SELECT ${STORY_COLS} ${FROM} ${where} ORDER BY s.published DESC LIMIT ? OFFSET ?`)
    .bind(...binds, PAGE_SIZE + 1, (page - 1) * PAGE_SIZE).all();
  const rows = r.results || [];
  return { stories: rows.slice(0, PAGE_SIZE), hasMore: rows.length > PAGE_SIZE };
}

async function upcomingDates(db, now) {
  const today = new Date(now).toISOString().slice(0, 10);
  return (await db.prepare('SELECT * FROM keydates WHERE date >= ? ORDER BY date').bind(today).all()).results || [];
}

async function route(url, env) {
  const db = env.DB;
  const now = Date.now();
  const path = url.pathname.replace(/\/+$/, '') || '/';
  const page = pageNum(url);

  if (path === '/') {
    let leads = [];
    if (page === 1) {
      // Featured: up to 5 strong recent stories, one per topic where possible (newest as fallback)
      const pool = (await db.prepare(`SELECT ${STORY_COLS} ${FROM} WHERE s.category != 'video' AND s.published > ? AND s.corporate = 0
        ORDER BY s.score DESC, s.published DESC LIMIT 80`).bind(now - 7 * 86_400_000).all()).results || [];
      const seen = new Set();
      for (const s of pool) if (leads.length < 5 && !seen.has(s.category)) { seen.add(s.category); leads.push(s); }
      for (const s of pool) if (leads.length < 5 && !leads.includes(s)) leads.push(s);
      if (!leads.length) {
        const newest = await db.prepare(`SELECT ${STORY_COLS} ${FROM} WHERE s.category != 'video' ORDER BY s.published DESC LIMIT 1`).first();
        if (newest) leads.push(newest);
      }
    }
    const ids = leads.map((s) => s.id);
    const { stories, hasMore } = await list(db, `WHERE s.category != 'video'${ids.length ? ` AND s.id NOT IN (${ids.map(() => '?').join(',')})` : ''}`, ids, page);
    const videos = page === 1 ? ((await db.prepare(`SELECT ${STORY_COLS} ${FROM} WHERE s.category = 'video' ORDER BY s.published DESC LIMIT 3`).all()).results || []) : [];
    const dates = await upcomingDates(db, now);
    const updated = await db.prepare('SELECT MAX(last_ok) AS t FROM sources').first('t');
    return html(R.homePage(env, { leads, stories, videos, dates, updated, page, hasMore, now }));
  }

  let m;
  if (path === '/topic/market') return Response.redirect(new URL('/topic/real-estate', url).toString(), 301);
  if (path === '/topic/management') return Response.redirect(new URL('/topic/governance', url).toString(), 301);
  if ((m = path.match(/^\/topic\/([a-z-]+)$/))) {
    const cat = CATEGORY[m[1]];
    if (!cat) return html(R.notFoundPage(env), 404);
    const { stories, hasMore } = await list(db, 'WHERE s.category = ?', [cat.slug], page);
    return html(R.topicPage(env, { cat, stories, page, hasMore, now }));
  }

  if ((m = path.match(/^\/story\/(\d{1,10})(?:-[a-z0-9-]*)?$/))) {
    const s = await db.prepare(`SELECT ${STORY_COLS} ${FROM} WHERE s.id = ?`).bind(Number(m[1])).first();
    if (!s) return html(R.notFoundPage(env), 404);
    const want = R.storyPath(s);
    if (path !== want) return Response.redirect(new URL(want, url).toString(), 301);
    const more = (await db.prepare(`SELECT ${STORY_COLS} ${FROM} WHERE s.category = ? AND s.id != ? ORDER BY s.published DESC LIMIT 6`).bind(s.category, s.id).all()).results || [];
    return html(R.storyPage(env, { s, more, now }));
  }

  if ((m = path.match(/^\/source\/([a-z0-9-]+)$/))) {
    const src = await db.prepare('SELECT * FROM sources WHERE id = ?').bind(m[1]).first();
    if (!src) return html(R.notFoundPage(env), 404);
    const { stories, hasMore } = await list(db, 'WHERE s.source_id = ?', [src.id], page);
    return html(R.sourcePage(env, { src, stories, page, hasMore, now }));
  }

  if (path === '/search') {
    const q = (url.searchParams.get('q') || '').trim().slice(0, 100);
    let stories = [];
    const terms = q.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
    if (terms.length) {
      const match = terms.slice(0, 8).map((t) => `"${t}"*`).join(' ');
      stories = (await db.prepare(`SELECT ${STORY_COLS} FROM stories_fts f JOIN stories s ON s.id = f.rowid JOIN sources src ON src.id = s.source_id
        WHERE stories_fts MATCH ? ORDER BY bm25(stories_fts) + (? - s.published) / 8.64e9 LIMIT 48`).bind(match, now).all()).results || [];
    }
    return html(R.searchPage(env, { q, stories, now }));
  }

  if (path === '/topics') {
    const rows = (await db.prepare('SELECT category, COUNT(*) AS n FROM stories GROUP BY category').all()).results || [];
    return html(R.topicsPage(env, { counts: Object.fromEntries(rows.map((r) => [r.category, r.n])) }));
  }
  if (path === '/key-dates') return html(R.keyDatesPage(env, { dates: await upcomingDates(db, now) }));
  if (path === '/sources') {
    const sources = (await db.prepare('SELECT id, name, category, status, corporate, last_checked, error, note FROM sources ORDER BY name').all()).results || [];
    let collector = null;
    try { collector = JSON.parse((await db.prepare("SELECT value FROM meta WHERE key = 'collector'").first('value')) || 'null'); } catch {}
    return html(R.sourcesPage(env, { sources, collector }));
  }
  if (path === '/saved') return html(R.savedPage(env));
  if (path === '/training') return html(R.trainingPage(env));
  if (path === '/about') return html(R.aboutPage(env));
  if (path === '/privacy') return html(R.privacyPage(env));

  if (path === '/feed.xml') {
    const rows = (await db.prepare(`SELECT ${STORY_COLS} ${FROM} ORDER BY s.published DESC LIMIT 50`).all()).results || [];
    return xml(R.rssFeed(env, rows), 'application/rss+xml');
  }
  if (path === '/sitemap.xml') {
    const sources = (await db.prepare(`SELECT id FROM sources WHERE id IN (SELECT source_id FROM stories GROUP BY source_id HAVING COUNT(*) >= 3)`).all()).results || [];
    const latest = await db.prepare('SELECT MAX(published) AS t FROM stories').first('t');
    return xml(R.sitemap(env, { sources, latest }));
  }
  if (path === '/icon.svg') return new Response(R.LOGO_SVG, { headers: { 'content-type': 'image/svg+xml', 'cache-control': 'public, max-age=86400' } });
  if (path === '/robots.txt') {
    const site = env.SITE_URL.replace(/\/$/, '');
    return new Response(`User-agent: *\nAllow: /\nDisallow: /search\nDisallow: /saved\nDisallow: /admin\n\nSitemap: ${site}/sitemap.xml\n`, { headers: { 'content-type': 'text/plain; charset=utf-8' } });
  }

  return html(R.notFoundPage(env), 404);
}
