// Local test: real SQLite stands in for Cloudflare D1, fetch is faked.
// Run with: node test/run.mjs
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import { parseXmlFeed, parseWpJson, feedLinksFromHtml, parsePage, pageImage, cleanImage } from '../src/feed.js';
import { cleanSummary, normalizeUrl } from '../src/text.js';
import { assess } from '../src/classify.js';
import { collect, reassess, prepareItems } from '../src/collect.js';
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
      bind(...a) { if (a.length > 100) throw new Error('D1 limit: more than 100 bound values'); st.args = a.map((v) => (v === undefined ? null : v)); return this; },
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
const statcan = { category: 'real-estate', filter: 'topic', corporate: 0 };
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
ok('video channels get their YouTube feed', () => assert.equal(sqlite.prepare("SELECT feed_url FROM sources WHERE id='yt-cao'").get().feed_url, 'https://www.youtube.com/feeds/videos.xml?channel_id=UCcTbd74PZGNViPDyIikyBxA'));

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
sqlite.exec(`UPDATE stories SET image='https://urbantoronto.ca/pic.jpg" onerror="alert(1)' WHERE url='https://urbantoronto.ca/a'`);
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
ok('story pictures render with their address escaped', () => { assert.match(home.body, /<img class="(ph|bg)" src="https:\/\/urbantoronto.ca\/pic.jpg&quot; onerror=&quot;alert\(1\)"/); assert.ok(!home.body.includes('onerror="alert(1)')); });
ok('homepage escapes hostile feed text', () => { assert.ok(!home.body.includes('<script>alert(1)'), 'raw script tag leaked'); assert.ok(!home.body.includes('<img src=x')); });
ok('homepage has search structured data', () => assert.match(home.body, /"SearchAction"/));
ok('homepage has phone swipe feed', () => assert.match(home.body, /class="swipe"/));
ok('company announcements are labelled', () => assert.match(home.body, /Company announcement/));
ok('key dates appear', () => assert.match(home.body, /Coming into force/));
ok('search finds stories', async () => {});

console.log('Pictures for every story');
const { contentImage } = await import('../src/feed.js');
ok('finds a photo inside the article when there is no share picture', () => assert.equal(contentImage('<header><img src="/logo.png"></header><main><img src="/img/esa-logo.png" width="200"><img src="/uploads/2026/11/panel.jpg" width="800" height="450"></main>', 'https://esasafe.com/a'), 'https://esasafe.com/uploads/2026/11/panel.jpg'));
ok('ignores logos and icons inside articles', () => assert.equal(contentImage('<main><img src="/icons/x.png"><img src="/media/ontario-logo.jpg"><img src="/a/b.jpg" width="40"></main>', 'https://x.ca/'), null));
ok('stories without a photo get the topic illustration', () => { assert.match(home.body, /src="\/art\/[a-z-]+-[0-2]\.svg"/); assert.ok(!/class="cover" style/.test(home.body.replace(/class="cover has-pic"/g, ''))); });
ok('photos fall back to the illustration if they fail to load', () => assert.match(home.body, /onerror="this.onerror=null;this.src='\/art\//));
for (const slug of ['governance', 'regulation', 'building', 'fire', 'ev', 'development', 'real-estate', 'insurance', 'video']) {
  const r = await get(`/art/${slug}-2.svg`);
  ok(`illustration for ${slug}`, () => { assert.equal(r.status, 200); assert.match(r.type, /svg/); assert.match(r.body, /^<svg/); });
}
const badArt = await get('/art/nothing-1.svg');
ok('unknown illustrations are not found', () => assert.equal(badArt.status, 404));

const { SOURCES: SOURCES_ALL } = await import('../src/config.js');
ok('Toronto Fire videos: safety topics kept, staff events dropped', () => {
  const tf = SOURCES_ALL.find((x) => x.id === 'yt-torontofire');
  assert.equal(assess({ title: 'Take Our Kids To Work Day 2026 #TOKTWD #Toronto', summary: 'Toronto Fire Services welcomed students.' }, tf).keep, false);
  assert.equal(assess({ title: 'Team Citation presentation to crews of A322 and P322', summary: 'Toronto Fire' }, tf).keep, false);
  assert.equal(assess({ title: 'Lithium-ion battery fire safety in your apartment', summary: '' }, tf).keep, true);
});
const { topicFor: routeTo } = await import('../src/collect.js');
ok('CondoBusiness stories never go to Condo Law', () => {
  assert.notEqual(routeTo('New rules for owners meetings: what boards and directors must know', 'building', 'condobiz', 'The Condominium Act changes how owners requisition meetings.'), 'governance');
  assert.equal(routeTo('Toronto condos face higher utility costs in 2027', 'building', 'condobiz'), 'building');
});
console.log('Training & CPE');
const tr = await get('/training');
ok('training page renders', () => { assert.equal(tr.status, 200); assert.match(tr.body, /<h1>Training &amp; CPE<\/h1>/); assert.match(tr.body, /10 CPE credits/); assert.match(tr.body, /Counts for CMRAO CPE/); assert.match(tr.body, /Humber College/); });
writeFileSync(new URL('./out/training.html', import.meta.url), tr.body);
const vt = await get('/topic/video');
ok('videos topic links to training', () => assert.match(vt.body, /href="\/training"/));
const smt = await get('/sitemap.xml');
ok('sitemap lists training', () => assert.match(smt.body, /\/training</));
ok('every video channel has an ID or a channel page', () => SOURCES_ALL.filter((x) => x.category === 'video').forEach((x) => assert.ok(x.channel || /youtube\.com\/@/.test(x.homepage), x.id)));

console.log('Story pages');
const sid = sqlite.prepare("SELECT id FROM stories WHERE url='https://urbantoronto.ca/a'").get().id;
ok('share buttons point to the Inboks story page', () => { assert.match(home.body, new RegExp('data-share="/story/' + sid + '-two-25-storey-condo-towers-proposed-at-highway-7-and-kennedy"')); assert.ok(!/data-share="https?:/.test(home.body)); });
const sp = await get(`/story/${sid}-two-25-storey-condo-towers-proposed-at-highway-7-and-kennedy`);
ok('story page renders', () => { assert.equal(sp.status, 200); assert.match(sp.body, /<h1>Two 25-storey condo towers/); assert.match(sp.body, /Read the full story at/); assert.match(sp.body, /href="https:\/\/urbantoronto.ca\/a"/); });
ok('story page has link previews with the picture', () => { assert.match(sp.body, /og:title" content="Two 25-storey/); assert.match(sp.body, /og:image" content="https:\/\/urbantoronto.ca\/pic.jpg&quot;/); assert.match(sp.body, /summary_large_image/); assert.match(sp.body, /og:type" content="article"/); });
ok('story page shows more on the topic', () => assert.match(sp.body, /More in New Developments &amp; Construction/));
writeFileSync(new URL('./out/story.html', import.meta.url), sp.body);
const short = await worker.fetch(new Request(`https://inboks.ca/story/${sid}`), env, ctx);
ok('short story links redirect to the full address', () => { assert.equal(short.status, 301); assert.match(short.headers.get('location'), new RegExp('/story/' + sid + '-two-25')); });
ok('missing stories show not found', async () => {});
const miss = await get('/story/999999');
ok('missing story is a 404', () => assert.equal(miss.status, 404));

console.log('Install as an app');
const getBin = async (p) => { const r = await worker.fetch(new Request('https://inboks.ca' + p), env, ctx); return { status: r.status, type: r.headers.get('content-type'), buf: new Uint8Array(await r.arrayBuffer()) }; };
const man = await get('/manifest.webmanifest');
ok('manifest is served', () => { assert.equal(man.status, 200); assert.match(man.type, /manifest\+json/); });
const mj = JSON.parse(man.body);
ok('manifest opens full screen with icons', () => { assert.equal(mj.display, 'standalone'); assert.equal(mj.start_url.charAt(0), '/'); assert.ok(mj.icons.some((i) => i.purpose === 'maskable')); assert.ok(mj.icons.some((i) => i.sizes === '512x512')); });
for (const ic of ['/icons/icon-192.png', '/icons/icon-512.png', '/icons/icon-maskable-512.png', '/apple-touch-icon.png']) {
  const r = await getBin(ic);
  ok(`${ic} is a PNG`, () => { assert.equal(r.status, 200); assert.equal(r.type, 'image/png'); assert.deepEqual([...r.buf.slice(1, 4)], [80, 78, 71]); });
}
const swr = await get('/sw.js');
ok('service worker is served as JavaScript', () => { assert.equal(swr.status, 200); assert.match(swr.type, /javascript/); assert.doesNotThrow(() => new Function(swr.body)); });
ok('pages link the manifest and phone icon', () => { assert.match(home.body, /rel="manifest" href="\/manifest.webmanifest"/); assert.match(home.body, /rel="apple-touch-icon" href="\/apple-touch-icon.png"/); assert.match(home.body, /apple-mobile-web-app-capable/); });
ok('pages have the Get the app button and steps', () => { assert.match(home.body, /id="get-app"/); assert.match(home.body, /Add to Home Screen/); assert.match(home.body, /<dialog id="app-dlg"/); });
ok('page script is valid', () => { const js = home.body.match(/<script>\s*(\(function\(\)\{\s*var K[\s\S]*?)<\/script>/)[1]; assert.doesNotThrow(() => new Function(js)); });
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


// ---------- Page reader + new filter rules ----------
console.log('Page reader');
const huronia = `<html><body><header><nav><a href="/news/view/menu-item-should-be-ignored">Menu item should be ignored</a></nav></header>
<main><div class="item"><span>November 3, 2026</span><span>Podcast</span><h3><a href="/news/view/state-of-the-condo-market-what-the-data-really-says">State of the Condo Market: What the Data Really Says</a></h3></div>
<div class="item"><span>September 4, 2026</span><span>Other News</span><h3><a href="https://ccihuronia.com/news/view/manager-participation-in-condominium-authority-tribunal-proceedings/">Manager Participation in Condominium Authority Tribunal Proceedings</a></h3>
<a href="/news/view/manager-participation-in-condominium-authority-tribunal-proceedings">Read more</a></div>
<a href="/events/2026/12/10/holiday-luncheon">Holiday Luncheon event page</a><a href="https://elsewhere.ca/news/view/x-y-z-story">Other site story title</a></main></body></html>`;
const hp = parsePage(huronia, 'https://ccihuronia.com/news', '^/news/view/[a-z0-9-]+$');
ok('reads story links and ignores menu, events and other sites', () => assert.deepEqual(hp.map((i) => i.title), ['State of the Condo Market: What the Data Really Says', 'Manager Participation in Condominium Authority Tribunal Proceedings']));
ok('finds the date written above each link', () => assert.deepEqual(hp.map((i) => new Date(i.date).toISOString().slice(0, 10)), ['2026-11-03', '2026-09-04']));
ok('keeps the full title over "Read more"', () => assert.equal(hp[1].link, 'https://ccihuronia.com/news/view/manager-participation-in-condominium-authority-tribunal-proceedings'));
const acmo = `<div><a href="/publications/cm-magazine/article/643"><h4>Funding the Unexpected</h4></a><a href="/publications/cm-magazine/article/642">Shared Spaces, Shared Responsibilities</a><a href="/publications/cm-magazine?issue=41">Summer 2026 issue list</a></div>`;
const ap = parsePage(acmo, 'https://acmo.org/publications/cm-magazine', '^/publications/cm-magazine/article/\\d+$');
ok('reads undated magazine articles', () => { assert.equal(ap.length, 2); assert.equal(ap[0].date, 0); });
const first = prepareItems({ id: 'acmo', homepage: 'https://acmo.org', category: 'management', filter: 'all', last_ok: 0 }, ap, now);
const later = prepareItems({ id: 'acmo', homepage: 'https://acmo.org', category: 'management', filter: 'all', last_ok: now - 1 }, ap, now);
ok('undated items are filed as older on the first visit', () => assert.ok(first.every((r) => r.published < now - 40 * 86400000)));
ok('undated items found later are dated when first seen', () => assert.ok(later.every((r) => r.published === now)));

const readMore = `<div class="news"><div><span>November 3, 2026</span> <span>Podcast</span>
<h4>State of the Condo Market: What the Data Really Says</h4><p>A look at what the latest condo market data shows for owners and buyers.</p>
<!-- <p>old teaser</p> --><p align="right"><a href="news/view/state-of-the-condo-market-what-the-data-really-says">Read More</a></p></div><hr>
<div><span>September 4, 2026</span> <span>Other News</span><h4>Manager Participation in Condominium Authority Tribunal Proceedings</h4>
<p>What managers should know before taking part in a CAT case on behalf of a corporation.</p><p align="right"><a href="news/view/manager-participation">Read More</a></p></div></div>`;
const rm = parsePage(readMore, 'https://ccihuronia.com/news', '^/news/view/[a-z0-9-]+$');
ok('"Read More" links take the heading above as the title', () => assert.deepEqual(rm.map((i) => i.title), ['State of the Condo Market: What the Data Really Says', 'Manager Participation in Condominium Authority Tribunal Proceedings']));
ok('"Read More" stories get their own dates', () => assert.deepEqual(rm.map((i) => new Date(i.date).toISOString().slice(0, 10)), ['2026-11-03', '2026-09-04']));
ok('"Read More" stories get the teaser as summary', () => { assert.match(rm[0].summary, /^A look at what the latest condo market/); assert.ok(!/old teaser/.test(rm[0].summary)); });
ok('relative links resolve to full addresses', () => assert.equal(rm[1].link, 'https://ccihuronia.com/news/view/manager-participation'));

const based = `<html><head><base href="/"></head><body><hr><a href="publications/cm-magazine/article/629"><h4>Smarter Maintenance for Lasting Value</h4><h6>Building Longevity</h6></a></body></html>`;
const bp = parsePage(based, 'https://acmo.org/publications/cm-magazine', '^/publications/cm-magazine/article/\\d+$');
ok('follows the page base address for relative links', () => { assert.equal(bp.length, 1); assert.equal(bp[0].title, 'Smarter Maintenance for Lasting Value'); assert.equal(bp[0].link, 'https://acmo.org/publications/cm-magazine/article/629'); });

console.log('Pictures');
const picFeed = `<rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/"><channel>
<item><title>Media content picture story</title><link>https://a.ca/1</link><media:content url="https://a.ca/img/one.jpg" medium="image"/></item>
<item><title>Enclosure picture story here</title><link>https://a.ca/2</link><enclosure url="https://a.ca/img/two.jpg" type="image/jpeg"/></item>
<item><title>Inline picture story here</title><link>https://a.ca/3</link><description><![CDATA[<img src="https://a.ca/pixel.gif" width="1"><img src="/uploads/three.jpg" width="800"> Text]]></description></item>
<item><title>No picture story at all</title><link>https://a.ca/4</link><description>Just text</description></item>
</channel></rss>`;
const pf = parseXmlFeed(picFeed);
ok('reads feed pictures (media, enclosure, inline)', () => assert.deepEqual(pf.map((i) => i.image), ['https://a.ca/img/one.jpg', 'https://a.ca/img/two.jpg', 'https://a.ca/uploads/three.jpg', null]));
ok('YouTube items get the video thumbnail', () => assert.equal(yt[0].image, 'https://i.ytimg.com/vi/FG4RuSodhsE/hqdefault.jpg'));
ok('WordPress featured image is read', () => assert.equal(parseWpJson([{ title: { rendered: 'A WordPress post title' }, link: 'https://w.ca/p', jetpack_featured_media_url: 'https://w.ca/f.jpg' }])[0].image, 'https://w.ca/f.jpg'));
ok('reads og:image from an article page', () => assert.equal(pageImage('<head><meta property="og:image" content="//cdn.x.ca/a.jpg"></head>', 'https://x.ca/story'), 'https://cdn.x.ca/a.jpg'));
ok('rejects non-web and tracking images', () => { assert.equal(cleanImage('javascript:alert(1)'), null); assert.equal(cleanImage('https://x.ca/logo.png'), null); assert.equal(cleanImage('data:image/png;base64,AAA'), null); assert.equal(cleanImage('https://cdn.x.com/sites/default/files/'), null); assert.ok(cleanImage('https://i.ytimg.com/vi/abc/hqdefault.jpg')); });
ok('news pages: picture inside the story link', () => assert.equal(parsePage('<a href="/news/view/some-story-slug"><img src="/i/p.jpg"><h4>Some story title here</h4></a>', 'https://c.ca/news', '^/news/view/[a-z0-9-]+$')[0].image, 'https://c.ca/i/p.jpg'));

console.log('Fire & Safety');
const tfs = { id: 'toronto-fire', homepage: 'https://www.toronto.ca', category: 'fire', filter: 'all' };
const tor = prepareItems(tfs, [
  { title: 'Toronto Fire Services reminds residents to test smoke alarms this winter', link: 'https://www.toronto.ca/news/a', date: now - 1000, summary: '' },
  { title: 'City of Toronto unveils its winter recreation activities', link: 'https://www.toronto.ca/news/b', date: now - 1000, summary: 'Skating and swimming.' },
], now);
ok('Toronto Fire keeps only fire stories from the City feed', () => assert.deepEqual(tor.map((r) => r.url), ['https://www.toronto.ca/news/a']));
const chiefs = { category: 'fire', filter: 'topic' };
ok('fire chiefs: safety news kept, retirements dropped', () => {
  assert.equal(assess({ title: "Fire Marshal's Public Fire Safety Council Fall 2026 Newsletter", summary: '' }, chiefs).keep, true);
  assert.equal(assess({ title: 'Greater Napanee Fire Chief Announces Retirement', summary: '' }, chiefs).keep, false);
});
ok('housing ministry: housing news kept, appointments dropped', () => {
  const mmah = { category: 'regulation', filter: 'topic' };
  assert.equal(assess({ title: 'Ontario and Canada Making Homes More Affordable in Guelph', summary: '' }, mmah).keep, true);
  assert.equal(assess({ title: 'Ontario Appoints Heads of Council in Eight Upper-Tier Municipalities', summary: '' }, mmah).keep, false);
});

console.log('EV charging');
const ea = prepareItems({ id: 'electricautonomy', homepage: 'https://electricautonomy.ca', category: 'building', filter: 'all' }, [
  { title: 'SWTCH project modernizes older MURBs with more than 400 new EV chargers', link: 'https://electricautonomy.ca/a', date: now - 1000, summary: '' },
  { title: 'Prevost unveils first battery-electric highway coach', link: 'https://electricautonomy.ca/b', date: now - 1000, summary: 'A new bus.' },
], now);
ok('EV news: keeps charging in condos/MURBs, drops vehicles', () => assert.deepEqual(ea.map((r) => r.url), ['https://electricautonomy.ca/a']));
const sw = prepareItems({ id: 'swtch', homepage: 'https://swtchenergy.com', category: 'building', filter: 'all' }, [
  { title: 'Groupe Denux Installs 400+ SWTCH EV Chargers to Retrofit 21 Apartment Communities across Canada', link: 'https://swtchenergy.com/blog/news/a', date: now - 1000, summary: '' },
  { title: 'Colorado fleet operators can get $5,000 to $150,000 per charging port', link: 'https://swtchenergy.com/blog/incentives/b', date: now - 1000, summary: '' },
], now);
ok('SWTCH: keeps Canadian projects, drops US grants', () => assert.deepEqual(sw.map((r) => r.url), ['https://swtchenergy.com/blog/news/a']));
ok('SWTCH page reader skips off-topic "uncategorized" posts', () => assert.deepEqual(parsePage('<a href="/blog/uncategorized/why-a-live-table-replay-keeps-the-dealer-in-frame/">Why a Live Table Replay Keeps the Dealer in Frame</a><a href="/blog/news/groupe-denux-installs-400-swtch-ev-chargers/">Groupe Denux Installs 400+ SWTCH EV Chargers</a>', 'https://swtchenergy.com/blog/', '^/blog/(news|ev-insights|technology-spotlight|incentives|case-studies)/[a-z0-9-]+$').map((i) => i.title), ['Groupe Denux Installs 400+ SWTCH EV Chargers']));

const lawEv = prepareItems({ id: 'lash', homepage: 'https://www.lashcondolaw.com', category: 'governance', filter: 'all' }, [
  { title: 'EV Charging Requests Under the Condominium Act: What Boards Must Do', link: 'https://www.lashcondolaw.com/ev', date: now - 1000, summary: '' },
  { title: 'Tie votes in board elections', link: 'https://www.lashcondolaw.com/tie2', date: now - 1000, summary: '' }], now);
ok('EV headlines from any source go to the EV Charging topic', () => assert.deepEqual(lawEv.map((r) => r.category), ['ev', 'governance']));
ok('EV sources file into EV Charging', () => assert.ok(ea.every((r) => r.category === 'ev')));

console.log('Building energy');
const mb = prepareItems({ id: 'mechbiz', homepage: 'https://www.mechanicalbusiness.com', category: 'building', filter: 'all' }, [
  { title: 'Vancouver to enact bylaw on replacing hot water equipment', link: 'https://mb.ca/a', date: now - 1000, summary: '' },
  { title: 'New board of directors chair at NKBA', link: 'https://mb.ca/b', date: now - 1000, summary: 'Kitchen and bath association.' },
  { title: 'Cold-climate heat pumps for Toronto high-rises', link: 'https://mb.ca/c', date: now - 1000, summary: '' },
], now);
ok('trade magazine: keeps equipment news, drops people news', () => assert.deepEqual(mb.map((r) => r.url), ['https://mb.ca/c']));
const cr = prepareItems({ id: 'canrea', homepage: 'https://renewablesassociation.ca', category: 'building', filter: 'all' }, [
  { title: 'Rooftop solar on Ontario condos: what boards should know', link: 'https://cr.ca/a', date: now - 1000, summary: '' },
  { title: 'Energy and Electricity Workforce Alliance launches', link: 'https://cr.ca/b', date: now - 1000, summary: '' },
], now);
ok('renewables: keeps solar, drops general policy', () => assert.deepEqual(cr.map((r) => r.url), ['https://cr.ca/a']));

console.log('Management topic removed');
const { topicFor, syncSources: syncSrc } = await import('../src/collect.js');
ok('CCI/ACMO/CondoBusiness stories are filed by subject', () => assert.deepEqual([
  topicFor('Time to Investigate: Before a Small Leak Becomes a Bigger Problem', 'governance', 'condobiz', 'Water damage from leaks and plumbing.'),
  topicFor('Preparing for your AGM: reserve fund and budget questions owners ask', 'governance', 'ccito'),
  topicFor('Fire alarm inspections and evacuation planning in high-rise condos', 'governance', 'acmo'),
  topicFor('Meet Your 2026–2027 CCI Eastern Ontario Board of Directors!', 'governance', 'ccieo'),
  topicFor('Rising condo insurance premiums and deductibles', 'governance', 'cci', 'Insurance claims and premium increases.'),
], ['building', 'governance', 'fire', 'governance', 'insurance']));
ok('other sources keep their own topic', () => assert.equal(topicFor('Fire alarm inspections in high-rise condos', 'governance', 'lash'), 'governance'));
sqlite.prepare(`INSERT INTO stories (url,title,title_key,summary,source_id,category,published,collected,score) VALUES (?,?,?,?,?,?,?,?,?)`)
  .run('https://ccieo.ca/old', 'Garage restoration and concrete repair for older condo buildings', 'old-garage', '', 'ccieo', 'management', now - 200 * 86400000, now - 200 * 86400000, 1);
await syncSrc(env.DB);
await reassess(env.DB, now);
ok('old Management stories are re-filed (any age)', () => assert.equal(sqlite.prepare("SELECT category FROM stories WHERE url='https://ccieo.ca/old'").get().category, 'building'));
ok('no stories left in the removed topic', () => assert.equal(sqlite.prepare("SELECT COUNT(*) n FROM stories WHERE category='management'").get().n, 0));

console.log('Tighter filter');
const cu = { category: 'insurance', filter: 'condo' };
ok('drops a company AGM story', () => assert.equal(assess({ title: 'Stronger Together: ServiceMaster Restore Showcases National CAT Response at 2026 AGM', summary: '' }, cu).keep, false));
ok('drops out-of-province projects', () => assert.equal(assess({ title: 'Chandos completes rehabilitation of Hawrelak Park', summary: 'The Edmonton park reopened.' }, { category: 'management', filter: 'all' }).keep, false));
ok('keeps national stories that mention other cities', () => assert.equal(assess({ title: 'Condo prices fall in Vancouver and Toronto', summary: '' }, { category: 'real-estate', filter: 'topic' }).keep, true));
ok('drops weekly round-ups', () => assert.equal(assess({ title: 'This Week’s Top Stories: Canada’s Rich Are Defaulting On Mortgages', summary: '' }, { category: 'real-estate', filter: 'topic' }).keep, false));
ok('still keeps condo AGM stories', () => assert.equal(assess({ title: 'Preparing for your condo AGM', summary: '' }, { category: 'governance', filter: 'condo' }).keep, true));
ok('matches terms ending in punctuation', () => assert.equal(assess({ title: 'Condo insurance rates in the U.S. rise', summary: '' }, { category: 'insurance', filter: 'condo' }).keep, false));

// Clean-up of earlier stories under new rules
sqlite.prepare(`INSERT INTO stories (url,title,title_key,summary,source_id,category,published,collected,score) VALUES (?,?,?,?,?,?,?,?,?)`)
  .run('https://canund.ca/agm', 'ServiceMaster Restore Showcases CAT Response at 2026 AGM', 'agm', '', 'canund', 'insurance', now, now, 1);
const removed = await reassess(env.DB, now + 1);
ok('re-checks earlier stories and removes ones that now fail', () => { assert.ok(removed >= 1); assert.equal(sqlite.prepare("SELECT COUNT(*) n FROM stories WHERE url='https://canund.ca/agm'").get().n, 0); });

console.log('Insurance routing');
sqlite.prepare(`INSERT INTO stories (url,title,title_key,summary,source_id,category,published,collected,score) VALUES (?,?,?,?,?,?,?,?,?)`)
  .run('https://cpm.ca/util', 'Toronto condos face higher utility costs in 2027', 'util', '', 'cpm', 'insurance', now, now, 1);
await reassess(env.DB, now + 2);
ok('general condo stories move out of Insurance', () => assert.notEqual(sqlite.prepare("SELECT category FROM stories WHERE url='https://cpm.ca/util'").get().category, 'insurance'));
ok('real insurance stories still route to Insurance', () => assert.equal(topicFor("Don't Get Caught Uncovered: Insurance for Condos", 'governance', 'ccihur'), 'insurance'));

console.log('Real Estate (condo market only)');
const { SOURCES: ALL } = await import('../src/config.js');
const src = (id) => ALL.find((x) => x.id === id);
ok('every Real Estate source requires a condo mention', () => ALL.filter((x) => x.category === 'real-estate').forEach((x) => assert.ok(x.require && x.require.includes('condo'), x.id)));
ok('keeps condo sales reports', () => assert.equal(assess({ title: 'GTHA New Condo Sales Double from a Year Ago in Q3', summary: '' }, src('urbanation')).keep, true));
ok('keeps high-rise new home sales reports', () => assert.equal(assess({ title: 'New high-rise sales in the GTA hit record low for September, while low-rise new home sales outperform', summary: '' }, src('bild')).keep, true));
ok('drops general housing stories', () => assert.equal(assess({ title: 'Canadian Home Sales Inch Up In October As Interest Rates Climb', summary: 'National sales rose 1%.' }, src('storeys')).keep, false));
ok('drops condo stories from other provinces', () => assert.equal(assess({ title: 'Buying a Foreclosure Condo in Vancouver: A Buyer’s Story', summary: '' }, src('remax')).keep, false));
const rep = prepareItems({ ...src('oreb'), last_ok: 1 }, [{ title: 'Ottawa Home Sales Edge Higher in October as New Listings Ease', link: 'https://www.oreb.ca/oct', date: now - 1e7,
  summary: 'Market Overview Ottawa’s housing market continued to lean in buyers’ favour in October.',
  body: 'Market Overview Ottawa’s housing market continued to lean in buyers’ favour in October. Freehold sales were up 4% year over year. Condominium sales totalled 312 units in October, down 8% from a year ago, while the average condo price fell 3% to $412,000. Listings eased.' }], now);
ok('monthly reports are kept when condo figures are further down', () => assert.equal(rep.length, 1));
ok('their summary shows the condo figures', () => assert.match(rep[0].summary, /^Condominium sales totalled 312 units in October, down 8%/));
ok('reports with no condo figures are still dropped', () => assert.equal(prepareItems({ ...src('oreb'), last_ok: 1 }, [{ title: 'OREB Statement on the Federal Budget', link: 'https://www.oreb.ca/b', date: now - 1e7, summary: 'OREB welcomes measures.', body: 'OREB welcomes several housing measures in the budget. More supply is needed.' }], now).length, 0));
const fxb = parseXmlFeed('<rss><channel><item><title>T</title><link>https://x.ca/a</link><description>Short teaser.</description><content:encoded><![CDATA[<p>Long text. Condo sales fell 5%.</p>]]></content:encoded></item></channel></rss>');
ok('feed parser keeps the full article text', () => assert.match(fxb[0].body, /Condo sales fell 5%/));
const mk = await worker.fetch(new Request('https://inboks.ca/topic/market'), env, ctx);
ok('old Market address forwards to Real Estate', () => { assert.equal(mk.status, 301); assert.match(mk.headers.get('location'), /\/topic\/real-estate$/); });
const re = await get('/topic/real-estate');
ok('Real Estate topic page renders', () => { assert.equal(re.status, 200); assert.match(re.body, /<h1>Real Estate<\/h1>/); });
sqlite.prepare(`INSERT INTO stories (url,title,title_key,summary,source_id,category,published,collected,score) VALUES (?,?,?,?,?,?,?,?,?)`).run('https://trreb.ca/q3', 'Condo sales rise in Q3', 'q3condo', '', 'trreb', 'market', now, now, 1);
await reassess(env.DB, now + 3);
ok('stories filed under Market move to Real Estate', () => assert.equal(sqlite.prepare("SELECT category FROM stories WHERE url='https://trreb.ca/q3'").get().category, 'real-estate'));

console.log('Real Estate clean-up');
ok('RE/MAX posts that mention condos in passing are dropped', () => assert.equal(assess({ title: '5 Things You Need to Know About Living in a Mobile Home', summary: 'More privacy than apartments or condos.' }, src('remax')).keep, false));
ok('RE/MAX condo market posts are kept', () => assert.equal(assess({ title: 'Toronto Condo Market: Investor Activity Stalls', summary: '' }, src('remax')).keep, true));
ok('green-building news is not filed under Real Estate', () => assert.notEqual(topicFor('New benchmark to track decarbonization progress', 'governance', 'condobiz', 'Five commercial real estate firms will pilot benchmarking.'), 'real-estate'));
ok('rental tower openings are not filed under Real Estate', () => assert.notEqual(topicFor('Cadillac Fairview unveils new Ottawa rental tower', 'governance', 'condobiz', 'A 288-unit rental community has opened.'), 'real-estate'));
ok('condo sales news from mixed sources goes to Real Estate', () => assert.equal(topicFor('GTHA condo sales fall as unsold inventory climbs', 'governance', 'condobiz', 'New condo sales dropped 30%.'), 'real-estate'));

console.log('More EV sources');
ok('Enercare keeps only EV stories', () => { assert.equal(assess({ title: 'Water Heater Maintenance: 5 Simple Steps', summary: '' }, src('enercare')).keep, false); assert.equal(assess({ title: 'Supercharge your Buildings with an EV Energy Management System', summary: '' }, src('enercare')).keep, true); });
ok('metroEV keeps condo posts, not house-charger guides', () => { assert.equal(assess({ title: 'EV Charger Fees Explained for Multi-Unit Residential Buildings', summary: '' }, src('metroev')).keep, true); assert.equal(assess({ title: '32A vs 48A Charging: Guide to Choosing the Best EV Home Charger', summary: '' }, src('metroev')).keep, false); });

const { runOnce } = await import('../src/collect.js');
sqlite.prepare(`INSERT INTO stories (url,title,title_key,summary,source_id,category,published,collected,score) VALUES (?,?,?,?,?,?,?,?,?)`).run('https://www.metroev.ca/blog/x', 'Wrong title', 'wrong', '', 'metroev', 'ev', now, now, 1);
sqlite.exec("DELETE FROM meta WHERE key LIKE 'once:%'");
await runOnce(env.DB);
ok('one-time clean-up removes mismatched metroEV stories', () => assert.equal(sqlite.prepare("SELECT COUNT(*) n FROM stories WHERE source_id='metroev'").get().n, 0));
sqlite.prepare(`INSERT INTO stories (url,title,title_key,summary,source_id,category,published,collected,score) VALUES (?,?,?,?,?,?,?,?,?)`).run('https://www.metroev.ca/blog/y', 'Right title', 'right', '', 'metroev', 'ev', now, now, 1);
await runOnce(env.DB);
ok('and runs only once', () => assert.equal(sqlite.prepare("SELECT COUNT(*) n FROM stories WHERE source_id='metroev'").get().n, 1));

console.log('Source refresh');
sqlite.exec("INSERT OR REPLACE INTO sources (id,name,homepage,category,filter,status,last_checked) VALUES ('statcan','Old StatCan','x','real-estate','topic','error',5)");
sqlite.prepare(`INSERT INTO stories (url,title,title_key,summary,source_id,category,published,collected,score) VALUES (?,?,?,?,?,?,?,?,?)`).run('https://news.ontario.ca/x', 'Leftover story', 'leftover', '', 'statcan', 'real-estate', now, now, 1);
sqlite.exec("UPDATE sources SET status='nofeed', feed_url=NULL, last_checked=123 WHERE id='ccihur'");
const { syncSources } = await import('../src/collect.js');
await syncSources(env.DB);
ok('removes stories left from removed sources', () => assert.equal(sqlite.prepare("SELECT COUNT(*) n FROM stories WHERE source_id='statcan'").get().n, 0));
ok('removes sources no longer in the list', () => assert.equal(sqlite.prepare("SELECT COUNT(*) n FROM sources WHERE id='statcan'").get().n, 0));
ok('sources given a news page are re-checked right away', () => { const r = sqlite.prepare("SELECT status, feed_type, last_checked FROM sources WHERE id='ccihur'").get(); assert.deepEqual([r.status, r.feed_type, r.last_checked], ['new', 'page', 0]); });
ok('blocked sources are marked as not collected', () => assert.equal(sqlite.prepare("SELECT status FROM sources WHERE id='cmrao'").get().status, 'disabled'));

console.log(`\n${pass} checks passed`);
