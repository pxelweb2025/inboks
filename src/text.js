// Text helpers: entity decoding, tag stripping, cleanup, escaping.

const NAMED = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', hellip: '…',
  lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', laquo: '«', raquo: '»', copy: '©', reg: '®',
  trade: '™', eacute: 'é', egrave: 'è', ecirc: 'ê', agrave: 'à', acirc: 'â', ccedil: 'ç', ocirc: 'ô',
  icirc: 'î', uuml: 'ü', ouml: 'ö', auml: 'ä', Eacute: 'É', sect: '§', middot: '·', bull: '•', deg: '°',
};

export function decodeEntities(s) {
  if (!s) return '';
  // Twice, because some feeds double-encode (&amp;nbsp;)
  for (let i = 0; i < 2; i++) {
    s = s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
      if (e[0] === '#') {
        const code = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
        return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : '';
      }
      return NAMED[e] ?? NAMED[e.toLowerCase()] ?? m;
    });
  }
  return s;
}

export function stripCdata(s) {
  return (s || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1');
}

export function stripTags(s) {
  return (s || '')
    .replace(/<(script|style|figure|figcaption|iframe)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<\/(p|div|li|h\d)>/gi, ' ')
    .replace(/<[^>]+>/g, ' ');
}

export function squash(s) {
  return (s || '').replace(/[ \s]+/g, ' ').trim();
}

// Plain text from a feed field (CDATA, HTML, entities).
export function plain(s) {
  return squash(decodeEntities(stripTags(decodeEntities(stripCdata(s)))));
}

// Remove boilerplate feeds append, and the headline if repeated at the start.
export function cleanSummary(summary, title) {
  let s = summary || '';
  s = s.replace(/The post .{3,300}? appeared first on .{2,120}?\.?\s*$/i, '');
  s = s.replace(/\s*(Continue reading|Read more|Read the full (article|story)|Learn more)\b.*$/i, '');
  s = s.replace(/\s*\[(…|\.\.\.|&hellip;)\]\s*$/, '…');
  s = squash(s);
  if (title) {
    const t = squash(title);
    if (t && s.toLowerCase().startsWith(t.toLowerCase())) s = squash(s.slice(t.length)).replace(/^[-–—:|.\s]+/, '');
  }
  return truncate(s, 240);
}

export function truncate(s, max) {
  if (!s || s.length <= max) return s || '';
  const cut = s.slice(0, max);
  const at = cut.lastIndexOf(' ');
  return (at > max * 0.6 ? cut.slice(0, at) : cut).replace(/[,;:.\-–—\s]+$/, '') + '…';
}

export function titleKey(title) {
  return squash((title || '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ')).slice(0, 90);
}

// Normalise a link so the same story from different paths is stored once.
export function normalizeUrl(href, base) {
  try {
    const u = new URL(href, base);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
    u.hash = '';
    u.hostname = u.hostname.toLowerCase();
    for (const k of [...u.searchParams.keys()]) {
      if (/^(utm_|fbclid|gclid|mc_|ref$|source$)/i.test(k)) u.searchParams.delete(k);
    }
    let out = u.toString();
    if (out.endsWith('/') && u.pathname !== '/') out = out.slice(0, -1);
    return out;
  } catch {
    return null;
  }
}

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function slugify(s) {
  return (s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
