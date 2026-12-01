// Parses RSS 2.0, RSS 1.0 (RDF), Atom, YouTube and WordPress JSON into plain items,
// and finds a site's feed when none is configured.
import { plain, decodeEntities, stripCdata } from './text.js';

function tag(block, name) {
  const re = new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'i');
  const m = block.match(re);
  return m ? m[1] : '';
}

function attr(tagText, name) {
  const m = tagText.match(new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)')`, 'i'));
  return m ? decodeEntities(m[2] ?? m[3] ?? '') : '';
}

// Accept only real web images (https, not tracking pixels or icons)
export function cleanImage(u, base) {
  if (!u) return null;
  try {
    const url = new URL(decodeEntities(stripCdata(u)).trim(), base || undefined);
    if (url.protocol === 'http:') url.protocol = 'https:';
    if (url.protocol !== 'https:') return null;
    const s = url.toString();
    if (url.pathname.endsWith('/') || !/\.[a-z0-9]{3,4}$|\/[^/.]{6,}$/i.test(url.pathname)) return null; // a folder, not an image file
    if (/(pixel|spacer|blank|tracking|feedburner|gravatar|emoji|\/icons?\/|logo|1x1|\.svg(\?|$)|\.gif(\?|$))/i.test(s)) return null;
    return s.length < 1000 ? s : null;
  } catch { return null; }
}

// The picture a feed item carries: media:content / media:thumbnail / enclosure / first <img>
function itemImage(b, base) {
  for (const t of b.match(/<media:(?:content|thumbnail)\b[^>]*>/gi) || []) {
    const type = attr(t, 'type'), medium = attr(t, 'medium');
    if ((!type || /^image\//i.test(type)) && (!medium || medium === 'image')) { const u = cleanImage(attr(t, 'url'), base); if (u) return u; }
  }
  for (const t of b.match(/<enclosure\b[^>]*>/gi) || []) if (/image\//i.test(attr(t, 'type'))) { const u = cleanImage(attr(t, 'url'), base); if (u) return u; }
  const html = decodeEntities(stripCdata(tag(b, 'content:encoded') || tag(b, 'description') || tag(b, 'content') || tag(b, 'summary')));
  for (const im of html.match(/<img\b[^>]*>/gi) || []) {
    const w = parseInt(attr(im, 'width') || '0', 10);
    if (w && w < 120) continue;
    const u = cleanImage(attr(im, 'src') || attr(im, 'data-src'), base);
    if (u) return u;
  }
  return null;
}

function parseDate(s) {
  if (!s) return 0;
  const t = Date.parse(plain(s));
  return Number.isFinite(t) ? t : 0;
}

export function parseXmlFeed(xml) {
  const items = [];
  const isAtom = /<feed[\s>]/i.test(xml) && !/<rss[\s>]/i.test(xml);
  const blocks = xml.match(isAtom ? /<entry[\s>][\s\S]*?<\/entry>/gi : /<item[\s>][\s\S]*?<\/item>/gi) || [];
  for (const b of blocks.slice(0, 50)) {
    const title = plain(tag(b, 'title'));
    let link = '';
    if (isAtom) {
      const links = b.match(/<link\b[^>]*>/gi) || [];
      const alt = links.find((l) => !/rel=/i.test(l) || /rel=["']alternate["']/i.test(l)) || links[0] || '';
      link = attr(alt, 'href');
    } else {
      link = plain(tag(b, 'link')) || plain(tag(b, 'guid'));
      if (!link) link = attr(b.match(/<link\b[^>]*>/i)?.[0] || '', 'href');
    }
    const date = parseDate(tag(b, 'pubDate') || tag(b, 'published') || tag(b, 'updated') || tag(b, 'dc:date'));
    const raw = tag(b, 'description') || tag(b, 'summary') || tag(b, 'media:description') || tag(b, 'content:encoded') || tag(b, 'content');
    const videoId = plain(tag(b, 'yt:videoId')) || null;
    const cleanLink = stripCdata(link).trim();
    const image = videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : itemImage(b, cleanLink);
    // Full article text (when the feed carries it), used to find condo figures further down
    const full = tag(b, 'content:encoded') || tag(b, 'content');
    const body = full && full !== raw ? plain(full).slice(0, 20000) : '';
    if (title && link) items.push({ title, link: cleanLink, date, summary: plain(raw), body, videoId, image });
  }
  return items;
}

export function parseWpJson(json) {
  if (!Array.isArray(json)) return [];
  return json.slice(0, 50).map((p) => ({
    title: plain(p?.title?.rendered),
    link: p?.link || '',
    date: Date.parse((p?.date_gmt || p?.date || '') + (p?.date_gmt ? 'Z' : '')) || 0,
    summary: plain(p?.excerpt?.rendered),
    videoId: null,
    image: cleanImage(p?.jetpack_featured_media_url || p?._embedded?.['wp:featuredmedia']?.[0]?.source_url, p?.link),
  })).filter((i) => i.title && i.link);
}

export function looksLikeFeed(text) {
  const head = text.slice(0, 2000);
  return /<rss[\s>]|<feed[\s>]|<rdf:RDF[\s>]/i.test(head);
}

// Feed links declared in a page's <head>.
export function feedLinksFromHtml(html, base) {
  const out = [];
  for (const l of html.match(/<link\b[^>]*>/gi) || []) {
    if (!/rel=["']?alternate/i.test(l)) continue;
    if (!/type=["']application\/(rss|atom)\+xml/i.test(l)) continue;
    const href = attr(l, 'href');
    if (!href || /comments/i.test(href)) continue;
    try { out.push(new URL(href, base).toString()); } catch {}
  }
  return out;
}

export const FALLBACK_PATHS = ['feed/', 'rss', 'rss.xml', 'feed.xml', 'atom.xml', 'blog/feed/', 'news/feed/'];
export const WP_API_PATH = 'wp-json/wp/v2/posts?per_page=20&_embed=wp:featuredmedia&_fields=title,link,date_gmt,excerpt,jetpack_featured_media_url,_links,_embedded';

// ---- Page reader for sites without a feed ----
// Collects links whose path matches `match` from a news listing page, and looks
// for a date written near each link ("November 3, 2026", "Nov 3, 2026", "2026-11-03").
const MONTHS = 'jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?';
const DATE_RE = new RegExp(`\\b(?:(?:${MONTHS})\\.?\\s+\\d{1,2},?\\s+\\d{4}|\\d{1,2}\\s+(?:${MONTHS})\\.?\\s+\\d{4}|\\d{4}-\\d{2}-\\d{2})\\b`, 'gi');

function toTime(s) {
  const t = Date.parse(s.replace(/\./g, '').replace(/^(\d{4}-\d{2}-\d{2})$/, '$1T12:00:00Z') + (/\d{4}-\d{2}-\d{2}/.test(s) ? '' : ' 12:00 UTC'));
  return Number.isFinite(t) ? t : 0;
}

export function parsePage(html, pageUrl, match) {
  const re = new RegExp(match, 'i');
  // Honour <base href> — some sites write links relative to the site root this way
  const baseTag = html.match(/<base\b[^>]*\shref\s*=\s*["']([^"']+)["']/i);
  if (baseTag) { try { pageUrl = new URL(decodeEntities(baseTag[1]), pageUrl).toString(); } catch {} }
  let host;
  try { host = new URL(pageUrl).hostname.replace(/^www\./, ''); } catch { return []; }
  // Ignore page chrome where nav links live
  const body = html.replace(/<!--[\s\S]*?-->/g, ' ').replace(/<(script|style|noscript|svg)[\s\S]*?<\/\1>/gi, ' ').replace(/<(nav|header|footer)\b[\s\S]*?<\/\1>/gi, ' ');
  const found = new Map();
  const aRe = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = aRe.exec(body))) {
    const href = (m[1].match(/\shref\s*=\s*("([^"]*)"|'([^']*)')/i) || [])[2] ?? (m[1].match(/\shref\s*=\s*'([^']*)'/i) || [])[1];
    if (!href) continue;
    let u;
    try { u = new URL(decodeEntities(href), pageUrl); } catch { continue; }
    if (u.hostname.replace(/^www\./, '') !== host || !re.test(u.pathname.replace(/\/$/, ''))) continue;
    // If the link wraps a heading (title + subtitle), the first heading is the title
    const innerHead = m[2].match(/<h[1-6]\b[^>]*>([\s\S]*?)<\/h[1-6]>/i);
    let title = plain(innerHead ? innerHead[1] : m[2]);
    let summary = '';
    let anchorPos = m.index; // where this story starts on the page (for finding its date)
    // "Read more" style links: take the title from the nearest heading above the link,
    // and the text between that heading and the link as a summary.
    if (title.length < 12 || /^(read|learn|view|see|more|continue|details|full story)\b/i.test(title)) {
      const win = body.slice(Math.max(0, m.index - 2500), m.index);
      const heads = [...win.matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi)];
      const h = heads.pop();
      if (h) {
        const ht = plain(h[2]);
        if (ht.length >= 12) {
          title = ht;
          anchorPos = m.index - win.length + h.index;
          const between = plain(win.slice(h.index + h[0].length));
          if (between.length >= 40) summary = between.replace(DATE_RE, '').trim().slice(0, 400);
        }
      }
    }
    const before = plain(body.slice(Math.max(0, anchorPos - 700), anchorPos));
    const after = plain(body.slice(aRe.lastIndex, aRe.lastIndex + 400));
    const key = u.origin + u.pathname.replace(/\/$/, '');
    const prev = found.get(key);
    const item = prev || { link: key, title: '', date: 0, summary: '', videoId: null, image: null, order: found.size };
    if (!item.image) {
      const zone = m[2] + (anchorPos < m.index ? body.slice(anchorPos, m.index) : '');
      const im = zone.match(/<img\b[^>]*>/i);
      if (im) item.image = cleanImage(attr(im[0], 'src') || attr(im[0], 'data-src'), pageUrl);
    }
    if (title.length > item.title.length && !/^(read|learn|view|see|more)\b.{0,12}$/i.test(title)) item.title = title;
    if (summary && !item.summary) item.summary = summary;
    if (!item.before && !item.after) {
      const b = [...before.matchAll(DATE_RE)].pop();
      const a = after.match(DATE_RE);
      if (b && before.length - b.index <= 200) item.before = toTime(b[0]);
      if (a && after.indexOf(a[0]) <= 200) item.after = toTime(a[0]);
    }
    found.set(key, item);
  }
  // Sites print a date either above or below each title. The first story on the page
  // has no story before it, so a date just above it means dates come first.
  const list = [...found.values()];
  const datesFirst = list.length ? Boolean(list[0].before) || !list.some((i) => i.after) : true;
  for (const i of list) i.date = (datesFirst ? i.before : i.after) || 0;
  // Strip a date that was part of the link text itself
  return list
    .map((i) => ({ ...i, title: i.title.replace(DATE_RE, '').replace(/\s{2,}/g, ' ').replace(/^[\s|·•–-]+|[\s|·•–-]+$/g, '') }))
    .filter((i) => i.title.length >= 12).slice(0, 40);
}

// The picture an article page shares for social previews (og:image / twitter:image)
export function pageImage(html, base) {
  const head = html.slice(0, 200000);
  for (const t of head.match(/<meta\b[^>]*>/gi) || []) {
    const key = (attr(t, 'property') || attr(t, 'name')).toLowerCase();
    if (key === 'og:image' || key === 'og:image:url' || key === 'og:image:secure_url' || key === 'twitter:image' || key === 'twitter:image:src') {
      const u = cleanImage(attr(t, 'content'), base);
      if (u) return u;
    }
  }
  return contentImage(head, base);
}

// No share picture: use the first real photo inside the article (not logos, icons or badges)
const SKIP_IMG = /(logo|icon|avatar|badge|banner-ad|sprite|placeholder|flag|social|share|button|arrow|footer|header|wordmark|seal|signature|qr)/i;
export function contentImage(html, base) {
  const start = html.search(/<(main|article)\b|<div[^>]+(id|class)="[^"]*(content|article|post|entry|body-copy|news)[^"]*"/i);
  const body = html.slice(start >= 0 ? start : 0).replace(/<(nav|footer|aside|header)\b[\s\S]*?<\/\1>/gi, ' ');
  for (const im of (body.match(/<img\b[^>]*>/gi) || []).slice(0, 25)) {
    const src = attr(im, 'data-src') || attr(im, 'data-lazy-src') || attr(im, 'src') ||
      (attr(im, 'srcset') || attr(im, 'data-srcset')).split(',').pop().trim().split(/\s+/)[0];
    if (!src || /^data:/i.test(src)) continue;
    const w = parseInt(attr(im, 'width') || '0', 10), h = parseInt(attr(im, 'height') || '0', 10);
    if ((w && w < 300) || (h && h < 150)) continue;
    if (SKIP_IMG.test(src) || SKIP_IMG.test(attr(im, 'class')) || SKIP_IMG.test(attr(im, 'alt'))) continue;
    const u = cleanImage(src, base);
    if (u && /\.(jpe?g|png|webp|avif)(\?|$)/i.test(u)) return u;
  }
  return null;
}
