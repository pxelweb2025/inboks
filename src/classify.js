// Decides whether a story belongs on Inboks and how prominent it should be.
import { CONDO_TERMS, PRIORITY_TERMS, EXCLUDE_TERMS, OTHER_REGIONS, ONTARIO_TERMS } from './config.js';

const esc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Lookarounds instead of \b so terms ending in punctuation ("u.s.") still match
const whole = (terms) => new RegExp(`(?<![\\p{L}\\p{N}])(?:${terms.map(esc).join('|')})(?![\\p{L}\\p{N}])`, 'giu');
const prefix = (terms) => new RegExp(`(?<![\\p{L}\\p{N}])(?:${terms.map(esc).join('|')})`, 'giu');

const CONDO_RE = whole(CONDO_TERMS);
const EXCLUDE_RE = prefix(EXCLUDE_TERMS);
const OTHER_RE = whole(OTHER_REGIONS);
const ONTARIO_RE = whole(ONTARIO_TERMS);
const PRIORITY_RE = Object.fromEntries(
  Object.entries(PRIORITY_TERMS).map(([k, v]) => [k, v.length ? prefix(v) : null]),
);

const REQUIRE_CACHE = new Map();
const count = (re, text) => (re ? (text.match(re) || []).length : 0);

// The topic whose keywords appear most in a story (title counts double); null if none is clear
export function bestTopic(item, topics) {
  const text = `${item.title} ${item.title} ${item.summary || ''}`;
  let best = null, top = 0;
  for (const t of topics) {
    const n = count(PRIORITY_RE[t], text) + (t === 'governance' ? count(CONDO_GOV_RE, text) : 0);
    if (n > top) { top = n; best = t; }
  }
  return top >= 2 ? best : null;
}
const CONDO_GOV_RE = new RegExp('(?<![\\p{L}\\p{N}])(?:board|boards|directors|owners|declaration|condominium act|rules|meeting|meetings|reserve fund|budget|levy|special assessment)(?![\\p{L}\\p{N}])', 'giu');

const reqRe = (words) => { const re = REQUIRE_CACHE.get(words) || whole(words); REQUIRE_CACHE.set(words, re); re.lastIndex = 0; return re; };

// The first sentence of a longer text that mentions one of the given words (for sources whose
// summary is generic but whose article has the condo figures further down), or ''.
export function sentenceWith(text, words) {
  if (!text || !words?.length) return '';
  const sentences = text.replace(/\s+/g, ' ').split(/(?<=[.!?])\s+(?=[A-Z0-9“"(])/);
  for (const s of sentences) {
    if (s.length < 30) continue;
    if (s.match(reqRe(words))) return s.trim();
  }
  return '';
}

// Returns { keep, score } for an item from a given source.
export function assess(item, source) {
  const text = `${item.title} ${item.title} ${item.summary}`; // title counts double
  if (count(EXCLUDE_RE, text) > 0) return { keep: false, score: 0 };
  if (count(OTHER_RE, text) > 0 && count(ONTARIO_RE, text) === 0) return { keep: false, score: 0 };
  if (source.require?.length) {
    // Sources like the City of Toronto feed: keep only stories on this source's subject
    // requireTitle: the subject word must be in the headline (for sites that mention condos in passing)
    if (count(reqRe(source.require), source.requireTitle ? item.title : text) === 0) return { keep: false, score: 0 };
  }
  const condo = count(CONDO_RE, text);
  const topic = count(PRIORITY_RE[source.category], text);

  let keep;
  if (source.filter === 'all') keep = true;
  else if (source.filter === 'topic') keep = condo > 0 || topic >= 2;
  else keep = condo > 0;

  const score = Math.min(condo, 6) * 2 + Math.min(topic, 6) + (source.filter === 'all' ? 3 : 0) - (source.corporate ? 3 : 0);
  return { keep, score };
}
