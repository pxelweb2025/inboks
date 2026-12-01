// Server-rendered HTML for every page. All text from feeds goes through esc().
import { CSS } from './styles.js';
import { artPath } from './art.js';
import { TRAINING, CPE_RULES } from './training.js';
import { CATEGORIES, CATEGORY } from './config.js';
import { esc } from './text.js';

const TZ = 'America/Toronto';
const fmtDay = new Intl.DateTimeFormat('en-CA', { month: 'short', day: 'numeric', timeZone: TZ });
const fmtYear = new Intl.DateTimeFormat('en-CA', { month: 'short', day: 'numeric', year: 'numeric', timeZone: TZ });
const fmtLong = new Intl.DateTimeFormat('en-CA', { weekday: 'long', month: 'long', day: 'numeric', timeZone: TZ });

export function niceDate(ms, now = Date.now()) {
  const diff = now - ms;
  if (diff < 3600_000) return `${Math.max(1, Math.round(diff / 60_000))} min ago`;
  if (diff < 86_400_000) return `${Math.round(diff / 3600_000)} h ago`;
  return (now - ms > 300 * 86_400_000 ? fmtYear : fmtDay).format(ms);
}

const I = {
  search: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  save: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4z"/></svg>',
  share: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 12v8h16v-8M12 3v13M7 8l5-5 5 5"/></svg>',
  play: '<svg width="20" height="20" viewBox="0 0 24 24" fill="#fff" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>',
  home: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 11 12 4l9 7v9H3z"/></svg>',
  grid: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>',
  cal: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
  moon: '<svg class="moon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>',
  sun: '<svg class="sun" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
  app: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M12 6.5v7M9 10.5l3 3 3-3M10.5 18h3"/></svg>',
  plus: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8M8 12h8"/></svg>',
  dots: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>',
  up: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m6 15 6-6 6 6"/></svg>',
};

// Brand mark: a condo tower arriving in an inbox tray.
const TOWER = '<path d="M27 8h10v4h5v30H22V12h5z" fill="#FFFFFF"/>';
const TRAY = '<path d="M11 36h10l3 6h16l3-6h10v13a3 3 0 0 1-3 3H14a3 3 0 0 1-3-3z" fill="#2BB3A8"/>';
const windows = (c) => `<g fill="${c}"><rect x="26" y="16" width="5" height="4" rx="1"/><rect x="33" y="16" width="5" height="4" rx="1"/><rect x="26" y="23" width="5" height="4" rx="1"/><rect x="33" y="23" width="5" height="4" rx="1"/><rect x="26" y="30" width="5" height="4" rx="1"/><rect x="33" y="30" width="5" height="4" rx="1"/></g>`;
export const LOGO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#0F1A2A"/>${TOWER}${windows('#0F1A2A')}${TRAY}</svg>`;
const SMALL_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#0F1A2A"/>${TOWER}${TRAY}</svg>`;
const FAVICON = 'data:image/svg+xml,' + encodeURIComponent(SMALL_SVG);
const mark = (size, bg = '#0F1A2A') => `<svg width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="14" fill="${bg}"/>${TOWER}${windows(bg)}${TRAY}</svg>`;

const ldJson = (obj) => `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>`;

export function layout(env, { title, description, path, body, active = '', tab = 'feed', noindex = false, ld = [], extraHead = '', image = '', ogType = 'website' }) {
  const site = env.SITE_URL.replace(/\/$/, '');
  const full = title ? `${title} · ${env.SITE_NAME}` : `${env.SITE_NAME} — Ontario condominium news`;
  const canon = site + path;
  const chips = [['', 'For you', '/'], ...CATEGORIES.map((c) => [c.slug, c.short, `/topic/${c.slug}`])]
    .map(([slug, label, href]) => `<a class="chip${active === slug ? ' on' : ''}" href="${href}"${active === slug ? ' aria-current="page"' : ''}>${esc(label)}</a>`).join('');
  return `<!doctype html>
<html lang="en-CA">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(full)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${esc(canon)}">
${noindex ? '<meta name="robots" content="noindex,follow">' : '<meta name="robots" content="index,follow,max-snippet:-1">'}
<meta property="og:type" content="${ogType}">
<meta property="og:site_name" content="${esc(env.SITE_NAME)}">
<meta property="og:title" content="${esc(full)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(canon)}">
<meta name="twitter:card" content="${image ? 'summary_large_image' : 'summary'}">
<meta name="theme-color" content="#FFFFFF">
<script>(function(){var t;try{t=localStorage.getItem('inboks.theme')}catch(e){}if(t!=='light'&&t!=='dark'){t=window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}document.documentElement.setAttribute('data-theme',t);if(t==='dark'){var m=document.querySelector('meta[name=theme-color]');if(m)m.setAttribute('content','#0B121B')}})();</script>
<link rel="icon" href="${FAVICON}">
<link rel="icon" type="image/svg+xml" href="/icon.svg" sizes="any">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/manifest.webmanifest">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="${esc(env.SITE_NAME)}">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<meta name="application-name" content="${esc(env.SITE_NAME)}">
<meta property="og:image" content="${image ? esc(image) : `${esc(site)}/icons/icon-512.png`}">
<link rel="alternate" type="application/rss+xml" title="${esc(env.SITE_NAME)}" href="${site}/feed.xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Space+Grotesk:wght@600;700&display=swap" rel="stylesheet">
<style>${CSS}</style>
${ld.map(ldJson).join('\n')}
${extraHead}
</head>
<body>
<a class="sr" href="#main">Skip to content</a>
<header class="top">
  <div class="wrap">
    <div class="bar">
      <a class="logo" href="/" aria-label="${esc(env.SITE_NAME)} home">${mark(36)}<span class="wm">inboks<span>.ca</span></span></a>
      <span class="tag">Ontario condominium news, in one place</span>
      <span class="grow"></span>
      <form class="search" action="/search" role="search">
        ${I.search}<label class="sr" for="q">Search stories</label>
        <input id="q" name="q" type="search" placeholder="Search condo law, buildings, sources…">
      </form>
      <a class="icon" href="/search" aria-label="Search" style="display:none" id="m-search">${I.search}</a>
      <button class="getapp" type="button" id="get-app" aria-label="Get the app" title="Add Inboks to your home screen or bookmarks" hidden>${I.app}<span>Get the app</span></button>
      <button class="icon theme" type="button" id="theme-toggle" aria-label="Switch to dark mode">${I.moon}${I.sun}</button>
      ${env.NEWSLETTER_URL ? `<a class="btn accent" href="${esc(env.NEWSLETTER_URL)}">Get the weekly brief</a>` : ''}
    </div>
    <nav class="chips" aria-label="Topics">${chips}</nav>
  </div>
</header>
<main id="main"><div class="wrap">${body}</div></main>
<footer>
  <div class="wrap">
    <div style="max-width:440px">
      <div class="logo" style="color:#fff;font-size:22px;margin-bottom:10px;display:flex">${mark(30, '#1C2A3E')}<span>inboks<span style="color:#2BB3A8">.ca</span></span></div>
      Headlines and short summaries link to the original publishers. Inboks does not republish full articles.
    </div>
    <nav aria-label="Site">
      <a href="/about">About</a><a href="/sources">Our sources</a><a href="/key-dates">Key dates</a><a href="/training">Training &amp; CPE</a><a href="/privacy">Privacy</a><a href="/feed.xml">RSS</a><a href="#get-app" data-getapp>Get the app</a>
      ${env.CONTACT_EMAIL ? `<a href="mailto:${esc(env.CONTACT_EMAIL)}">Contact</a>` : ''}
    </nav>
  </div>
</footer>
<nav class="tabbar" aria-label="Main">
  <a href="/" class="${tab === 'feed' ? 'on' : ''}">${I.home}Feed</a>
  <a href="/topics" class="${tab === 'topics' ? 'on' : ''}">${I.grid}Topics</a>
  <a href="/saved" class="${tab === 'saved' ? 'on' : ''}">${I.save}Saved</a>
  <a href="/key-dates" class="${tab === 'dates' ? 'on' : ''}">${I.cal}Dates</a>
</nav>
${appDialog(env)}
<script>${CLIENT_JS}</script>
</body>
</html>`;
}

// "Get the app" instructions. The browser's own install prompt is used where it exists
// (Android, Chrome, Edge); iPhone/iPad and other browsers get these short steps instead.
function appDialog(env) {
  const n = esc(env.SITE_NAME);
  return `<dialog id="app-dlg" class="appdlg" aria-labelledby="app-dlg-t">
  <div class="dl-head">${mark(48)}<div><h2 id="app-dlg-t">Get ${n} on your device</h2><p>Free, no app store needed. Opens full screen like an app.</p></div></div>
  <div data-for="ios" hidden>
    <ol class="steps">
      <li><span class="si">${I.share}</span><span>Tap the <b>Share</b> button in your browser's toolbar (at the bottom in Safari on iPhone, top right on iPad).</span></li>
      <li><span class="si">${I.plus}</span><span>Scroll down and tap <b>Add to Home Screen</b>.</span></li>
      <li><span class="si">${mark(22)}</span><span>Tap <b>Add</b>. ${n} now sits on your home screen with your other apps.</span></li>
    </ol>
  </div>
  <div data-for="android" hidden>
    <ol class="steps">
      <li><span class="si">${I.dots}</span><span>Open your browser's menu (the <b>⋮</b> or <b>☰</b> button).</span></li>
      <li><span class="si">${I.plus}</span><span>Tap <b>Install app</b> or <b>Add to Home screen</b>.</span></li>
      <li><span class="si">${mark(22)}</span><span>Confirm. ${n} now sits on your home screen with your other apps.</span></li>
    </ol>
  </div>
  <div data-for="desktop" hidden>
    <ol class="steps">
      <li><span class="si">${I.save}</span><span>Press <kbd data-key>Ctrl</kbd> + <kbd>D</kbd> to bookmark ${n}, or drag the address into your bookmarks bar.</span></li>
      <li><span class="si">${I.app}</span><span>In Chrome or Edge you can also install it as an app: click the install icon at the right end of the address bar.</span></li>
      <li><span class="si">${I.share}</span><span>On your phone, open <b>inboks.ca</b> and tap <b>Get the app</b> to add it to your home screen.</span></li>
    </ol>
  </div>
  <div class="row" style="justify-content:flex-end"><button class="btn dark" type="button" data-close>Got it</button></div>
</dialog>`;
}

// Save-for-later (kept in the reader's own browser) and share.
const CLIENT_JS = `
(function(){
  var K='inboks.saved';
  function load(){try{return JSON.parse(localStorage.getItem(K)||'[]')}catch(e){return[]}}
  function store(a){try{localStorage.setItem(K,JSON.stringify(a.slice(0,200)))}catch(e){}}
  function mark(){var ids=load().map(function(x){return x.url});document.querySelectorAll('[data-save]').forEach(function(b){var d=JSON.parse(b.getAttribute('data-save'));b.setAttribute('aria-pressed',ids.indexOf(d.url)>-1?'true':'false')})}
  document.addEventListener('click',function(e){
    var b=e.target.closest('[data-save]');
    if(b){var d=JSON.parse(b.getAttribute('data-save')),a=load(),i=a.findIndex(function(x){return x.url===d.url});if(i>-1)a.splice(i,1);else a.unshift(d);store(a);mark();return}
    var s=e.target.closest('[data-share]');
    if(s){var u=new URL(s.getAttribute('data-share'),location.href).href,t=s.getAttribute('data-title');if(navigator.share){navigator.share({title:t,url:u}).catch(function(){})}else if(navigator.clipboard){navigator.clipboard.writeText(u).then(function(){toast('Link copied. Paste it anywhere to share this story.')}).catch(function(){toast(u)})}else{toast(u)}}
  });
  function toast(msg){var t=document.getElementById('toast');if(!t){t=document.createElement('div');t.id='toast';t.className='toast';t.setAttribute('role','status');document.body.appendChild(t)}t.textContent=msg;t.classList.add('on');clearTimeout(t._h);t._h=setTimeout(function(){t.classList.remove('on')},3200)}
  mark();
  var tb=document.getElementById('theme-toggle'),root=document.documentElement;
  var label=function(){var d=root.getAttribute('data-theme')==='dark';tb.setAttribute('aria-label',d?'Switch to light mode':'Switch to dark mode');tb.setAttribute('title',d?'Light mode':'Dark mode')};
  if(tb){label();tb.addEventListener('click',function(){var t=root.getAttribute('data-theme')==='dark'?'light':'dark';root.setAttribute('data-theme',t);try{localStorage.setItem('inboks.theme',t)}catch(e){}var m=document.querySelector('meta[name=theme-color]');if(m)m.setAttribute('content',t==='dark'?'#0B121B':'#FFFFFF');label()})}
  var rot=document.querySelector('.lead-rot');
  if(rot){
    var items=rot.querySelectorAll('.lead'),dots=rot.querySelectorAll('.dot'),cur=0,paused=false;
    var still=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var show=function(n){items[cur].hidden=true;dots[cur].setAttribute('aria-current','false');cur=n;items[cur].hidden=false;dots[cur].setAttribute('aria-current','true')};
    dots.forEach(function(d,n){d.addEventListener('click',function(){show(n);paused=true})});
    rot.addEventListener('mouseenter',function(){paused=true});
    rot.addEventListener('mouseleave',function(){paused=false});
    rot.addEventListener('focusin',function(){paused=true});
    rot.addEventListener('focusout',function(){paused=false});
    if(!still)setInterval(function(){if(!paused&&!document.hidden)show((cur+1)%items.length)},5000);
  }
  var box=document.getElementById('saved-list');
  if(box){var a=load();if(!a.length){box.innerHTML='<p class="empty">Nothing saved yet. Tap the bookmark on any story to keep it here. Saved stories stay on this device only.</p>'}
    else a.forEach(function(x){var row=document.createElement('div');row.className='li';var l=document.createElement('a');l.href=x.url;l.rel='noopener';var h=document.createElement('h3');h.textContent=x.title;l.appendChild(h);var m=document.createElement('div');m.className='meta';m.textContent=x.source;var w=document.createElement('div');w.appendChild(l);w.appendChild(m);row.appendChild(w);box.appendChild(row)})}
  var ga=document.getElementById('get-app'),dlg=document.getElementById('app-dlg'),deferred=null;
  var standalone=(window.matchMedia&&matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true;
  var ua=navigator.userAgent||'';
  var ios=/iPad|iPhone|iPod/.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  var android=/Android/i.test(ua);
  if(ga&&!standalone)ga.hidden=false;
  if(standalone){document.querySelectorAll('[data-getapp]').forEach(function(a){a.hidden=true})}
  window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();deferred=e});
  window.addEventListener('appinstalled',function(){deferred=null;if(ga)ga.hidden=true});
  var openApp=function(){
    if(deferred){var d=deferred;deferred=null;d.prompt();if(d.userChoice)d.userChoice.then(function(c){if(c&&c.outcome==='accepted'&&ga)ga.hidden=true}).catch(function(){});return}
    if(!dlg)return;
    var kind=ios?'ios':(android?'android':'desktop');
    dlg.querySelectorAll('[data-for]').forEach(function(x){x.hidden=x.getAttribute('data-for')!==kind});
    var k=dlg.querySelector('[data-key]');if(k&&/Mac/.test(navigator.platform||ua))k.textContent='\u2318';
    if(dlg.showModal){dlg.showModal()}else{dlg.setAttribute('open','')}
  };
  if(ga)ga.addEventListener('click',openApp);
  document.querySelectorAll('[data-getapp]').forEach(function(a){a.addEventListener('click',function(e){e.preventDefault();openApp()})});
  if(dlg){dlg.addEventListener('click',function(e){if(e.target===dlg||e.target.closest('[data-close]')){if(dlg.close)dlg.close();else dlg.removeAttribute('open')}})}
  if('serviceWorker' in navigator){window.addEventListener('load',function(){navigator.serviceWorker.register('/sw.js').catch(function(){})})}
  if(window.matchMedia('(max-width:720px)').matches){var ms=document.getElementById('m-search');if(ms)ms.style.display='inline-grid'}
})();`;

function saveBtn(s, cls = 'icon save') {
  const d = JSON.stringify({ url: s.url, title: s.title, source: s.source_name });
  return `<button class="${cls}" type="button" aria-label="Save story" aria-pressed="false" data-save="${esc(d)}">${I.save}</button>`;
}
// Each story's own page on Inboks, e.g. /story/412-new-rules-for-owners-meetings
export const slug = (t) => String(t || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 70).replace(/-+$/, '');
export const storyPath = (s) => `/story/${s.id}${slug(s.title) ? '-' + slug(s.title) : ''}`;
const shareBtn = (s, cls = 'icon') => `<button class="${cls}" type="button" aria-label="Share story" data-share="${esc(storyPath(s))}" data-title="${esc(s.title)}">${I.share}</button>`;
const corpTag = (s) => (s.corporate ? '<span class="corp">Company announcement</span>' : '');
const out = (s) => `href="${esc(s.url)}" rel="noopener"`;

// Publisher's picture (decorative: the headline sits right next to it). If it fails to
// load it removes itself and the topic colour shows instead.
// The story's own photo, or Inboks' illustrated picture for its topic when it has none
// (also used if the photo fails to load)
const pic = (s, cls, eager = false) => {
  const art = artPath(s);
  return `<img class="${cls}${s.image ? '' : ' art'}" src="${esc(s.image || art)}" alt="" ${eager ? '' : 'loading="lazy" '}decoding="async" referrerpolicy="no-referrer"${s.image ? ` onerror="this.onerror=null;this.src='${art}'"` : ''}>`;
};

export function card(s, now) {
  const c = CATEGORY[s.category] || CATEGORIES[0];
  return `<article class="card">
  <div class="thumb" style="background:${c.color}">${pic(s, 'ph')}<span class="tcat">${esc(c.short)}</span></div>
  <div class="in">
    <div class="meta"><a href="/source/${esc(s.source_id)}">${esc(s.source_name)}</a> · <time datetime="${new Date(s.published).toISOString()}">${niceDate(s.published, now)}</time>${corpTag(s)}</div>
    <h3><a ${out(s)}>${esc(s.title)}</a></h3>
    ${s.summary ? `<p>${esc(s.summary)}</p>` : ''}
    <div class="foot"><span></span><span class="row" style="gap:6px">${shareBtn(s, 'icon save')}${saveBtn(s)}</span></div>
  </div>
</article>`;
}

function leadBlock(s, now, i = 0, total = 1) {
  const c = CATEGORY[s.category] || CATEGORIES[0];
  return `<article class="lead"${i ? ' hidden' : ''} aria-roledescription="slide" aria-label="${i + 1} of ${total}">
  <div class="cover has-pic" style="background:${c.color}">${pic(s, 'bg', i === 0)}
    <div class="row" style="justify-content:space-between"><span class="pill">${esc(c.name)}</span><span style="font-size:13px">${esc(s.source_name)} · ${niceDate(s.published, now)}</span></div>
    <h2><a ${out(s)} style="color:#fff">${esc(s.title)}</a></h2>
  </div>
  <div class="body">
    ${s.summary ? `<p>${esc(s.summary)}</p>` : ''}${corpTag(s)}
    <div class="row"><a class="btn dark" ${out(s)}>Read at ${esc(s.source_name)}</a>${saveBtn(s, 'icon')}${shareBtn(s)}</div>
  </div>
</article>`;
}

function slide(s, i, total, now) {
  const c = CATEGORY[s.category] || CATEGORIES[0];
  return `<div class="slide"><article class="has-pic" style="background:${c.color}">${pic(s, 'bg', i === 0)}
  <div class="row s-top" style="justify-content:space-between"><span class="pill">${esc(c.short)}</span><span style="font-size:12px">${i + 1} of ${total}</span></div>
  <div class="mid">
    <span style="font-size:13px;opacity:.9">${esc(s.source_name)} · ${niceDate(s.published, now)}${s.corporate ? ' · Company announcement' : ''}</span>
    <h2><a ${out(s)}>${esc(s.title)}</a></h2>
    ${s.summary ? `<p>${esc(s.summary)}</p>` : ''}
  </div>
  <div class="row s-bot" style="flex-wrap:nowrap"><a class="read" ${out(s)}>Read story</a>${saveBtn(s, 'icon')}${shareBtn(s)}</div>
</article></div>`;
}

function featured(leads, now) {
  if (!leads.length) return `<div class="lead" style="justify-content:center">${emptyState}</div>`;
  if (leads.length === 1) return leadBlock(leads[0], now);
  return `<div class="lead-rot" aria-roledescription="carousel" aria-label="Featured stories">
  ${leads.map((s, i) => leadBlock(s, now, i, leads.length)).join('')}
  <div class="dots" role="group" aria-label="Choose a featured story">${leads.map((s, i) => `<button type="button" class="dot" aria-label="Show story ${i + 1}: ${esc(s.title)}" aria-current="${i ? 'false' : 'true'}"></button>`).join('')}</div>
</div>`;
}

function keyDatesBox(dates) {
  if (!dates.length) return '';
  return `<div class="box kd"><h2>Coming into force</h2>
  ${dates.slice(0, 3).map((d) => {
    const dt = new Date(d.date + 'T12:00:00Z');
    return `<div class="date"><div class="d"><small>${dt.toLocaleString('en-CA', { month: 'short', timeZone: 'UTC' }).toUpperCase()}</small><b>${dt.getUTCDate()}</b></div>
    <div class="t">${d.url ? `<a href="${esc(d.url)}" rel="noopener">${esc(d.title)}</a>` : esc(d.title)}<div class="meta">${dt.getUTCFullYear()}</div></div></div>`;
  }).join('')}
  <p style="margin:10px 0 0"><a class="more" href="/key-dates">All key dates →</a></p></div>`;
}

function newsletterBox(env) {
  if (!env.NEWSLETTER_URL) return '';
  return `<div class="box dark"><h2>The Monday condo brief</h2><p style="margin:8px 0 14px">The week's most important stories for boards and managers. Free.</p>
  <a class="btn accent" href="${esc(env.NEWSLETTER_URL)}">Subscribe</a></div>`;
}

function videoRow(videos, now) {
  if (!videos.length) return '';
  return `<section><div class="head"><h2>Watch &amp; listen</h2><a class="more" href="/topic/video">All videos →</a></div>
  <div class="vids">${videos.map((v) => `<a class="vid" ${out(v)}><span class="pl">${I.play}</span><span><b style="display:block;font-size:15px;line-height:1.3">${esc(v.title)}</b><span class="meta">${esc(v.source_name)} · ${niceDate(v.published, now)}</span></span></a>`).join('')}</div></section>`;
}

const pager = (base, page, hasMore) => (page > 1 || hasMore)
  ? `<nav class="pager" aria-label="Pages">${page > 1 ? `<a class="btn" href="${base}${page - 1 > 1 ? `?page=${page - 1}` : ''}">← Newer</a>` : ''}${hasMore ? `<a class="btn" href="${base}?page=${page + 1}">Older →</a>` : ''}</nav>`
  : '';

const emptyState = '<p class="empty">Stories will appear here as soon as the collector finishes its first rounds. Check back in a few minutes.</p>';

// ---------- Pages ----------

export function homePage(env, { leads = [], stories, videos, dates, updated, page, hasMore, now }) {
  const site = env.SITE_URL.replace(/\/$/, '');
  const swipeItems = [...leads, ...stories].filter(Boolean).slice(0, 24);
  const body = `<div class="home">
  <div class="head"><h1>Today in Condo</h1><span class="meta">${fmtLong.format(now)}${updated ? ` · updated ${niceDate(updated, now)}` : ''}</span></div>
  ${swipeItems.length ? `<div class="swipe" aria-label="Story feed">${swipeItems.map((s, i) => slide(s, i, swipeItems.length, now)).join('')}</div>
  <div class="hint swipe-hint" style="display:none">${I.up} Swipe up for the next story</div>` : ''}
  <section class="lead-row">${featured(leads, now)}<aside class="side">${keyDatesBox(dates)}${newsletterBox(env)}</aside></section>
  <section class="latest"><div class="head"><h2>Latest from all topics</h2><a class="more" href="/topics">Browse topics →</a></div>
  <div class="grid">${stories.map((s) => card(s, now)).join('')}</div>${pager('/', page, hasMore)}</section>
  ${videoRow(videos, now)}
  </div><style>@media (max-width:720px){.swipe-hint{display:flex!important;justify-content:center;gap:6px}}</style>`;
  return layout(env, {
    title: page > 1 ? `Latest stories, page ${page}` : '',
    description: 'Ontario condominium news for boards, managers and owners: condo law and tribunal decisions, building science, new developments, market data and regulation, from 80+ trusted sources.',
    path: page > 1 ? `/?page=${page}` : '/',
    body, active: '', tab: 'feed',
    ld: [{ '@context': 'https://schema.org', '@type': 'WebSite', name: env.SITE_NAME, url: site + '/',
      potentialAction: { '@type': 'SearchAction', target: `${site}/search?q={search_term_string}`, 'query-input': 'required name=search_term_string' } },
    { '@context': 'https://schema.org', '@type': 'Organization', name: env.SITE_NAME, url: site + '/', logo: site + '/icon.svg' }],
  });
}

export function trainingPage(env) {
  const badge = (c) => c === 'approved'
    ? '<span class="cpe ok">Counts for CMRAO CPE</span>'
    : '<span class="cpe">Check CPE eligibility</span>';
  const body = `<div class="head"><h1>Training &amp; CPE</h1></div>
  <p class="intro">Courses, webinars and training videos for Ontario condo managers, boards and the professionals who work with them, including programs that count toward the CMRAO's continuing education requirement.</p>
  <section class="cpebox" aria-labelledby="cpe-h">
    <h2 id="cpe-h">CPE for licensed condo managers: the basics</h2>
    <ul>${CPE_RULES.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>
    <p class="note">Always confirm an activity on the <a href="https://cmrao.ca/?p=5393" rel="noopener" target="_blank">CMRAO's CPE page</a> and its list of eligible activities before relying on it. Inboks is not affiliated with any provider listed here.</p>
  </section>
  ${TRAINING.map((g) => `<section class="tgroup"><h2>${esc(g.group)}</h2><p class="intro">${esc(g.intro)}</p>
    <div class="tlist">${g.items.map((it) => `<article class="titem">
      <div class="trow"><h3><a href="${esc(it.url)}" rel="noopener" target="_blank">${esc(it.name)}</a></h3>${badge(it.cpe)}</div>
      <div class="by">${esc(it.by)}</div>
      <p>${esc(it.note)}</p>
      <div class="tags"><span>${esc(it.format)}</span><span>${esc(it.cost)}</span></div>
    </article>`).join('')}</div></section>`).join('')}
  <p class="intro" style="margin-top:28px">New webinars and training videos from these organizations appear in <a href="/topic/video">Videos &amp; Training</a> as they are posted.</p>`;
  return layout(env, { title: 'Training & CPE for Ontario condo managers', description: 'Courses, webinars and videos that count toward CMRAO continuing education credits, plus condo law, fire safety, building and flood restoration training.', path: '/training', body, tab: 'topics' });
}

export function topicPage(env, { cat, stories, page, hasMore, now }) {
  const site = env.SITE_URL.replace(/\/$/, '');
  const body = `<div class="head"><h1>${esc(cat.name)}</h1><span class="meta">${page > 1 ? `Page ${page}` : ''}</span></div>
  <p class="intro">${esc(cat.intro)}</p>
  ${cat.slug === 'video' ? '<p class="intro"><a class="btn" href="/training">Training &amp; CPE courses for condo managers →</a></p>' : ''}
  ${stories.length ? `<div class="grid">${stories.map((s) => card(s, now)).join('')}</div>` : emptyState}
  ${pager(`/topic/${cat.slug}`, page, hasMore)}`;
  return layout(env, {
    title: page > 1 ? `${cat.name} — page ${page}` : `${cat.name} — Ontario condo news`,
    description: cat.intro, path: `/topic/${cat.slug}${page > 1 ? `?page=${page}` : ''}`, body, active: cat.slug, tab: 'topics',
    ld: [{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: cat.name, description: cat.intro, url: `${site}/topic/${cat.slug}`,
      mainEntity: { '@type': 'ItemList', itemListElement: stories.slice(0, 20).map((s, i) => ({ '@type': 'ListItem', position: i + 1, url: s.url, name: s.title })) } },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: site + '/' },
      { '@type': 'ListItem', position: 2, name: cat.name, item: `${site}/topic/${cat.slug}` }] }],
  });
}

export function storyPage(env, { s, more, now }) {
  const site = env.SITE_URL.replace(/\/$/, '');
  const c = CATEGORY[s.category] || CATEGORIES[0];
  const path = storyPath(s);
  const desc = s.summary ? s.summary.slice(0, 200) : `${s.title}, from ${s.source_name}. Ontario condominium news on Inboks.`;
  const body = `<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> › <a href="/topic/${c.slug}">${esc(c.name)}</a></nav>
<article class="lead story">
  <div class="cover has-pic" style="background:${c.color}">${pic(s, 'bg', true)}
    <div class="row" style="justify-content:space-between"><a class="pill" href="/topic/${c.slug}" style="color:#fff">${esc(c.name)}</a></div>
    <div>
      <div style="font-size:14px;opacity:.92;margin-bottom:8px"><a href="/source/${esc(s.source_id)}" style="color:#fff">${esc(s.source_name)}</a> · <time datetime="${new Date(s.published).toISOString()}">${niceDate(s.published, now)}</time></div>
      <h1>${esc(s.title)}</h1>
    </div>
  </div>
  <div class="body">
    ${s.summary ? `<p>${esc(s.summary)}</p>` : ''}${corpTag(s)}
    <div class="row"><a class="btn dark" ${out(s)}>Read the full story at ${esc(s.source_name)}</a>${saveBtn(s, 'icon')}${shareBtn(s)}</div>
    <p class="note">Inboks shows the headline and a short summary. The full article is published by ${esc(s.source_name)}.</p>
  </div>
</article>
${more.length ? `<div class="head" style="margin-top:36px"><h2>More in ${esc(c.name)}</h2><a class="more" href="/topic/${c.slug}">See all →</a></div>
<div class="grid">${more.map((x) => card(x, now)).join('')}</div>` : ''}`;
  return layout(env, {
    title: s.title, description: desc, path, body, active: c.slug, tab: 'topics', noindex: true,
    image: s.image || '', ogType: 'article',
    ld: [{ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: site + '/' },
      { '@type': 'ListItem', position: 2, name: c.name, item: `${site}/topic/${c.slug}` },
      { '@type': 'ListItem', position: 3, name: s.title, item: site + path }] }],
  });
}

export function topicsPage(env, { counts }) {
  const body = `<div class="head"><h1>Topics</h1></div>
  <div class="grid">${CATEGORIES.map((c) => `<a class="card" href="/topic/${c.slug}">
    <div class="cover" style="background:${c.color}"><span class="cat">${counts[c.slug] || 0} stories</span><span class="mk" aria-hidden="true">${c.mark}</span></div>
    <div class="in"><h3>${esc(c.name)}</h3><p>${esc(c.intro)}</p></div></a>`).join('')}</div>`;
  return layout(env, { title: 'Topics', description: 'Browse Ontario condominium news by topic.', path: '/topics', body, tab: 'topics' });
}

export function sourcePage(env, { src, stories, page, hasMore, now }) {
  const c = CATEGORY[src.category];
  const body = `<div class="head"><h1>${esc(src.name)}</h1><a class="more" href="${esc(src.homepage)}" rel="noopener">Visit website →</a></div>
  <p class="intro">Stories from ${esc(src.name)} collected by Inboks${c ? `, filed under <a class="more" href="/topic/${c.slug}">${esc(c.name)}</a>` : ''}.${src.corporate ? ' This is a company, so its posts are labelled as company announcements.' : ''}</p>
  ${stories.length ? `<div class="grid">${stories.map((s) => card(s, now)).join('')}</div>` : emptyState}
  ${pager(`/source/${src.id}`, page, hasMore)}`;
  return layout(env, { title: src.name, description: `Latest condominium-related stories from ${src.name}.`, path: `/source/${src.id}`, body, noindex: stories.length < 3 });
}

export function searchPage(env, { q, stories, now }) {
  const body = `<div class="head"><h1>Search</h1></div>
  <form action="/search" role="search" class="row" style="margin-bottom:24px">
    <label class="sr" for="q2">Search stories</label>
    <input id="q2" name="q" type="search" value="${esc(q)}" placeholder="e.g. reserve fund, e-bikes, Tarion" style="flex:1 1 260px;height:48px;border:1px solid var(--line);border-radius:12px;padding:0 16px;font:inherit;background:var(--soft);color:var(--ink)">
    <button class="btn dark" type="submit">Search</button>
  </form>
  ${q ? (stories.length ? `<p class="meta">${stories.length} result${stories.length === 1 ? '' : 's'} for “${esc(q)}”</p><div class="grid">${stories.map((s) => card(s, now)).join('')}</div>`
    : `<p class="empty">No stories match “${esc(q)}”. Try fewer or different words.</p>`) : ''}`;
  return layout(env, { title: q ? `Search: ${q}` : 'Search', description: 'Search Ontario condominium news.', path: '/search', body, noindex: true });
}

export function keyDatesPage(env, { dates }) {
  const body = `<div class="head"><h1>Key dates</h1></div>
  <p class="intro">Upcoming legislative and regulatory changes for Ontario condominiums. Always confirm details with the official source or your lawyer.</p>
  ${dates.length ? `<div class="list">${dates.map((d) => {
    const dt = new Date(d.date + 'T12:00:00Z');
    return `<div class="li"><div class="date" style="margin:0"><div class="d"><small>${dt.toLocaleString('en-CA', { month: 'short', timeZone: 'UTC' }).toUpperCase()}</small><b>${dt.getUTCDate()}</b></div></div>
    <div><h3>${d.url ? `<a href="${esc(d.url)}" rel="noopener">${esc(d.title)}</a>` : esc(d.title)}</h3><p>${esc(d.detail)}</p><div class="meta">${dt.getUTCFullYear()}</div></div></div>`;
  }).join('')}</div>` : '<p class="empty">No upcoming dates.</p>'}`;
  return layout(env, { title: 'Key dates for Ontario condominiums', description: 'Upcoming Condominium Act and regulatory changes for Ontario boards, managers and owners.', path: '/key-dates', body, tab: 'dates' });
}

export function sourcesPage(env, { sources, collector }) {
  const label = { ok: ['ok', 'Active'], new: ['wait', 'Starting'], nofeed: ['off', 'No feed found'], error: ['off', 'Temporarily unavailable'], disabled: ['off', 'Not collected yet'], needs_id: ['wait', 'Setting up'] };
  const byCat = CATEGORIES.map((c) => ({ c, list: sources.filter((s) => s.category === c.slug) })).filter((x) => x.list.length);
  const body = `<div class="head"><h1>Our sources</h1></div>
  <p class="intro">Inboks lists headlines and short summaries from these publishers and links to their original articles. We check each source about once an hour. Publishers can ask to be added or removed at any time.</p>
  ${collector ? `<p class="meta" style="margin:-12px 0 24px">Collector last ran ${niceDate(collector.at)} · ${collector.ok ? 'OK' : 'with a problem'}${collector.ok ? '' : ` — ${esc((collector.log || []).find((l) => /fail/.test(l)) || '')}`}</p>` : ''}
  ${byCat.map(({ c, list }) => `<section><h2 style="font-size:22px;margin-bottom:10px">${esc(c.name)}</h2><div class="tablewrap"><table class="src"><thead><tr><th>Source</th><th>Status</th><th>Last checked</th></tr></thead><tbody>
  ${list.map((s) => { const [k, t] = label[s.status] || ['wait', s.status]; return `<tr><td><a href="/source/${esc(s.id)}">${esc(s.name)}</a>${s.corporate ? '<span class="corp">Company</span>' : ''}</td><td><span class="st ${k}" title="${esc(s.note || s.error || '')}">${esc(t)}</span></td><td class="meta">${s.last_checked ? niceDate(s.last_checked) : '—'}</td></tr>`; }).join('')}
  </tbody></table></div></section>`).join('')}`;
  return layout(env, { title: 'Our sources', description: 'The publishers, regulators, law firms and engineers Inboks collects Ontario condominium news from.', path: '/sources', body });
}

export function savedPage(env) {
  return layout(env, { title: 'Saved stories', description: 'Stories you saved on this device.', path: '/saved', body: '<div class="head"><h1>Saved</h1></div><div class="list" id="saved-list"></div>', noindex: true, tab: 'saved' });
}

export function aboutPage(env) {
  const body = `<div class="head"><h1>About Inboks</h1></div><div class="prose">
  <p>Inboks brings together news that matters to Ontario condominium boards, property managers, owners and the professionals who serve them, from regulators, condominium lawyers, engineers, industry associations and market researchers, in one clean, searchable place.</p>
  <h2>How it works</h2>
  <p>We check more than 80 public sources about once an hour. Stories are kept only if they are relevant to condominiums or to the topic they cover, duplicates are removed, and each one links straight to the original publisher. We show the headline and a short summary; the full article stays on the publisher's site.</p>
  <h2>Transparency</h2>
  <p>Posts from developers and other companies are labelled as company announcements, so they are not mistaken for independent reporting. You can see every source and its status on <a class="more" href="/sources">Our sources</a>.</p>
  <h2>Not legal advice</h2>
  <p>Inboks is a news service. Nothing here is legal, engineering or financial advice; consult a qualified professional about your situation.</p>
  ${env.CONTACT_EMAIL ? `<h2>Contact</h2><p>Suggestions, corrections or source requests: <a class="more" href="mailto:${esc(env.CONTACT_EMAIL)}">${esc(env.CONTACT_EMAIL)}</a>.</p>` : ''}
  </div>`;
  return layout(env, { title: 'About', description: 'What Inboks is and how it collects Ontario condominium news.', path: '/about', body });
}

export function privacyPage(env) {
  const body = `<div class="head"><h1>Privacy</h1></div><div class="prose">
  <p>Inboks does not require an account and does not use advertising or tracking cookies.</p>
  <p>Stories you save are stored only in your own browser on your device. We never receive them.</p>
  <p>Our hosting provider, Cloudflare, processes standard technical data (such as IP addresses) to deliver and protect the site. Fonts are loaded from Google Fonts.</p>
  <p>When you follow a link to a publisher, their own privacy policy applies.</p>
  ${env.CONTACT_EMAIL ? `<p>Questions: <a class="more" href="mailto:${esc(env.CONTACT_EMAIL)}">${esc(env.CONTACT_EMAIL)}</a></p>` : ''}
  </div>`;
  return layout(env, { title: 'Privacy', description: 'How Inboks handles your data.', path: '/privacy', body });
}

export function notFoundPage(env) {
  return layout(env, { title: 'Page not found', description: 'Page not found.', path: '/404', body: '<div class="head"><h1>Page not found</h1></div><p><a class="btn dark" href="/">Back to the latest news</a></p>', noindex: true });
}

export function rssFeed(env, stories) {
  const site = env.SITE_URL.replace(/\/$/, '');
  const x = (s) => esc(s);
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
<title>${x(env.SITE_NAME)} — Ontario condominium news</title><link>${site}/</link>
<description>Ontario condominium news from 80+ sources.</description><language>en-ca</language>
${stories.map((s) => `<item><title>${x(s.title)}</title><link>${x(s.url)}</link><guid isPermaLink="true">${x(s.url)}</guid><pubDate>${new Date(s.published).toUTCString()}</pubDate><source url="${x(s.source_homepage || site)}">${x(s.source_name)}</source><description>${x(s.summary)}</description></item>`).join('\n')}
</channel></rss>`;
}

export function sitemap(env, { sources, latest }) {
  const site = env.SITE_URL.replace(/\/$/, '');
  const lm = new Date(latest || Date.now()).toISOString();
  const urls = ['/', '/topics', '/key-dates', '/training', '/sources', '/about', '/privacy', ...CATEGORIES.map((c) => `/topic/${c.slug}`), ...sources.map((s) => `/source/${s.id}`)];
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `<url><loc>${esc(site + u)}</loc><lastmod>${lm}</lastmod></url>`).join('\n')}
</urlset>`;
}
