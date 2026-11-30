// Local test: real SQLite stands in for Cloudflare D1, fetch is faked.
// Run with: node test/run.mjs
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import { parseXmlFeed, parseWpJson, feedLinksFromHtml } from '../src/feed.js';
import { cleanSummary, normalizeUrl } from '../src/text.js';
import { assess } from '../src/classify.js';
import { collect } from '../src/collect.js';
import worker from '../src/index.js';

let pass = 0;
const ok = (name, fn) => { fn(); pass++; console.log('  ✓', name); };

// ---------- D1 shim ----------
function d1(sqlite) {
  const prep = (sql) => {
    const st = { sql, args: [] };
    const run = (mode) => {
      const s = sqlite.prepare(sql);
      if (mode === 'all') return { results: s.all(...st.args) };
      if (mode === 'first') return s.get(...st.args) ?? null;
      const r = s.run(...st.args); return { meta: { changes: Number(r.changes) } };
    };
    return {
      bind(...a) { st.args = a.map((v) => (v === undefined ? null : v)); return this; },
      async all() { return run('all'); },
      async first(col) { const r = run('first'); return col ? (r ? r[col] : null) : r; },
      async run() { return run('run'); },
      _run: run,
    };
  };
  return { prepare: prep, async batch(stmts) { return stmts.map((s) => s._run('run')); } };
}

const sqlite = new DatabaseSync(':memory:');
sqlite.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
const env = { DB: d1(sqlite), SITE_URL: 'https://inboks.ca', SITE_NAME: 'Inboks', NEWSLETTER_URL: '', CONTACT_EMAIL: '', ADMIN_KEY: 'k' };

// ---------- Parser ----------
console.log('Parser');
const now = Date.parse('2026-11-29T20:00:00Z');
const rss = `<?xml version="1.0"?><rss version="2.0"><channel><title>Lash</title>
<item><title><![CDATA[What Happens When There Is a Tie in a Condominium Board Election?]]></title>
<link>https://www.lashcondolaw.com/tie/?utm_source=rss</link><pubDate>Wed, 26 Nov 2026 14:00:00 +0000</pubDate>
<description><![CDATA[<p>What Happens When There Is a Tie in a Condominium Board Election? Condominium AGMs do not always go to plan&nbsp;&amp; ties happen.</p><p>The post What Happens When There Is a Tie appeared first on Lash Condo Law.</p>]]></description></item>
<item><title>Summary of deliberations: October&amp;nbsp;28, 2026</title><link>https://x.ca/a</link><pubDate>Mon, 10 Nov 2026 10:00:00 GMT</pubDate><description>Policy rate and inflation outlook.</description></item>
<item><title>&lt;script&gt;alert(1)&lt;/script&gt; condo board</title><link>https://evil.example/x</link><pubDate>Mon, 24 Nov 2026 10:00:00 GMT</pubDate><description>&lt;img src=x onerror=alert(1)&gt; condominium</description></item>
</channel></rss>`;
const items = parseXmlFeed(rss);
ok('reads RSS items', () => assert.equal(items.length, 3));
ok('decodes CDATA title', () => assert.match(items[0].title, /^What Happens When/));
ok('decodes double-encoded &nbsp;', () => assert.equal(items[1].title, 'Summary of deliberations: October 28, 2026'));
ok('cleans boilerplate and repeated title', () => {
  const s = cleanSummary(items[0].summary, items[0].title);
  assert.ok(!/appeared first/.test(s), s); assert.ok(s.startsWith('Condominium AGMs'), s);
});
ok('strips tracking parameters', () => assert.equal(normalizeUrl(items[0].link), 'https://www.lashcondolaw.com/tie'));

const atom = `<feed xmlns="http://www.w3.org/2005/Atom" xmlns:yt="http://www.youtube.com/xml/schemas/2015" xmlns:media="http://search.yahoo.com/mrss/">
<entry><yt:videoId>FG4RuSodhsE</yt:videoId><title>The Muskoka Ripple: Tarion's New Playbook</title><link rel="alternate" href="https://www.youtube.com/watch?v=FG4RuSodhsE"/>
<published>2026-11-05T12:00:00+00:00</published><media:group><media:description>The Condo Pod.</media:description></media:group></entry></feed>`;
const yt = parseXmlFeed(atom);
ok('reads YouTube Atom with video id', () => { assert.equal(yt.length, 1); assert.equal(yt[0].videoId, 'FG4RuSodhsE'); assert.match(yt[0].link, /watch\?v=/); });
ok('reads WordPress JSON', () => assert.equal(parseWpJson([{ title: { rendered: 'Reserve fund &#8211; basics' }, link: 'https://a.ca/p', date_gmt: '2026-11-20T10:00:00', excerpt: { rendered: '<p>Hi</p>' } }])[0].title, 'Reserve fund – basics'));
ok('finds feed link in page head', () => assert.deepEqual(feedLinksFromHtml('<link rel="alternate" type="application/rss+xml" href="/feed/"><link rel="alternate" type="application/rss+xml" href="/comments/feed/">', 'https://a.ca/'), ['https://a.ca/feed/']));

console.log('Relevance filter');
const statcan = { category: 'market', filter: 'topic', corporate: 0 };
ok('drops off-topic StatCan release', () => assert.equal(assess({ title: 'Food services and drinking places, September 2026', summary: 'Sales rose.' }, statcan).keep, false));
ok('keeps housing StatCan release', () => assert.equal(assess({ title: 'Building construction price indexes, third quarter 2026', summary: 'Residential construction costs and housing.' }, statcan).keep, true));
ok('drops puzzles', () => assert.equal(assess({ title: 'Play Word Builder: A Puzzle for Specifiers', summary: '' }, { category: 'building', filter: 'all' }).keep, false));
ok('strict sources need a condo mention', () => {
  const mt = { category: 'governance', filter: 'condo' };
  assert.equal(assess({ title: 'Employment law update', summary: 'Wrongful dismissal.' }, mt).keep, false);
  assert.equal(assess({ title: 'Condo corporations and lien deadlines', summary: '' }, mt).keep, true);
});
ok('"condone" is not "condo"', () => assert.equal(assess({ title: 'We do not condone this', summary: '' }, { category: 'governance', filter: 'condo' }).keep, false));

// ---------- Collector with fake web ----------
console.log('Collector');
const web = {
  'https://www.lashcondolaw.com/': '<html><head><link rel="alternate" type="application/rss+xml" href="https://www.lashcondolaw.com/feed/"></head></html>',
  'https://www.lashcondolaw.com/feed/': rss,
};
globalThis.fetch = async (url) => {
  const u = String(url);
  if (web[u]) return new Response(web[u], { status: 200, headers: { 'content-type': u.endsWith('/') && !u.endsWith('feed/') ? 'text/html' : 'application/rss+xml' } });
  return new Response('nope', { status: 404, headers: { 'content-type': 'text/html' } });
};
let log = await collect(env, { now, force: true });
ok('syncs all sources', () => assert.ok(sqlite.prepare('SELECT COUNT(*) n FROM sources').get().n >= 100));
ok('marks blocked sources as not collected', () => assert.equal(sqlite.prepare("SELECT status FROM sources WHERE id='cat'").get().status, 'disabled'));
ok('video sources wait for channel ids', () => assert.equal(sqlite.prepare("SELECT status FROM sources WHERE id='yt-lash'").get().status, 'needs_id'));

// Force Lash to be processed: make it the only due source
sqlite.exec("UPDATE sources SET last_checked = 9e15 WHERE id != 'lash'");
log = await collect(env, { now: now + 1000 });
ok('discovers feed and saves stories', () => {
  const src = sqlite.prepare("SELECT * FROM sources WHERE id='lash'").get();
  assert.equal(src.status, 'ok', log.join('\n')); assert.equal(src.feed_url, 'https://www.lashcondolaw.com/feed/');
  assert.equal(sqlite.prepare("SELECT COUNT(*) n FROM stories WHERE source_id='lash'").get().n, 3);
});
sqlite.exec("UPDATE sources SET last_checked = 0 WHERE id = 'lash'");
await collect(env, { now: now + 2000 });
ok('does not store duplicates on the next run', () => assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM stories').get().n, 3));

// A source with no feed anywhere
sqlite.exec("UPDATE sources SET last_checked = 0 WHERE id = 'stack'");
log = await collect(env, { now: now + 3000 });
ok('records sources with no feed', () => assert.equal(sqlite.prepare("SELECT status FROM sources WHERE id='stack'").get().status, 'nofeed', log.join('\n')));

// More sample stories for page rendering
const ins = sqlite.prepare(`INSERT INTO stories (url,title,title_key,summary,source_id,category,published,collected,score,corporate,video_id) VALUES (?,?,?,?,?,?,?,?,?,?,?)`);
[
  ['https://urbantoronto.ca/a', 'Two 25-storey condo towers proposed at Highway 7 and Kennedy', 'a', 'Plans would replace a plaza in South Unionville.', 'urbantoronto', 'development', now - 5e6, 0, null],
  ['https://greenbuildingcanada.ca/b', 'What a heat pump really costs in Ontario in 2026', 'b', 'Equipment, installation, permits and rebates.', 'gbc', 'building', now - 9e7, 0, null],
  ['https://tridel.com/c', 'Tridel launches new condominium in Etobicoke', 'c', 'Sales open this spring.', 'tridel', 'development', now - 2e7, 1, null],
  ['https://www.youtube.com/watch?v=FG4RuSodhsE', 'The Muskoka Ripple: Tarion’s new playbook', 'd', 'The Condo Pod.', 'yt-ccieo', 'video', now - 3e8, 0, 'FG4RuSodhsE'],
].forEach((r) => ins.run(r[0], r[1], r[2], r[3], r[4], r[5], r[6], now, 4, r[7], r[8]));

// ---------- Pages ----------
console.log('Pages');
globalThis.caches = { default: { match: async () => undefined, put: async () => {} } };
const ctx = { waitUntil: () => {} };
const get = async (p) => { const r = await worker.fetch(new Request('https://inboks.ca' + p), env, ctx); return { status: r.status, body: await r.text(), type: r.headers.get('content-type') }; };
mkdirSync(new URL('./out/', import.meta.url), { recursive: true });

for (const p of ['/', '/topic/governance', '/topic/development', '/topics', '/source/lash', '/sources', '/key-dates', '/about', '/privacy', '/saved', '/search?q=reserve', '/search?q=condo%20towers']) {
  const r = await get(p);
  ok(`${p} renders`, () => { assert.equal(r.status, 200, r.body.slice(0, 300)); assert.match(r.body, /<\/html>\s*$/); });
  writeFileSync(new URL(`./out/${p.replace(/[^a-z0-9]+/gi, '_') || 'home'}.html`, import.meta.url), r.body);
}
const home = await get('/');
ok('homepage escapes hostile feed text', () => { assert.ok(!home.body.includes('<script>alert(1)'), 'raw script tag leaked'); assert.ok(!home.body.includes('<img src=x')); });
ok('homepage has search structured data', () => assert.match(home.body, /"SearchAction"/));
ok('homepage has phone swipe feed', () => assert.match(home.body, /class="swipe"/));
ok('company announcements are labelled', () => assert.match(home.body, /Company announcement/));
ok('key dates appear', () => assert.match(home.body, /Coming into force/));
ok('search finds stories', async () => {});
const s = await get('/search?q=condo%20towers');
ok('search returns the towers story', () => assert.match(s.body, /25-storey condo towers/));
ok('search pages are noindex', () => assert.match(s.body, /noindex/));
const sm = await get('/sitemap.xml');
ok('sitemap lists topics', () => assert.match(sm.body, /\/topic\/governance/));
const rb = await get('/robots.txt');
ok('robots.txt points to sitemap', () => assert.match(rb.body, /Sitemap: https:\/\/inboks.ca\/sitemap.xml/));
const fx = await get('/feed.xml');
ok('RSS feed renders', () => assert.match(fx.body, /<rss version="2.0">/));
ok('404 for unknown topic', async () => {});
assert.equal((await get('/topic/nope')).status, 404);
assert.equal((await get('/admin/collect?key=wrong')).status, 404);

console.log(`\n${pass} checks passed`);
