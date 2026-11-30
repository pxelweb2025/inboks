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
    if (title && link) items.push({ title, link: stripCdata(link).trim(), date, summary: plain(raw), videoId });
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
export const WP_API_PATH = 'wp-json/wp/v2/posts?per_page=20&_fields=title,link,date_gmt,excerpt';
