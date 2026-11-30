// Decides whether a story belongs on Inboks and how prominent it should be.
import { CONDO_TERMS, PRIORITY_TERMS, EXCLUDE_TERMS } from './config.js';

const esc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const whole = (terms) => new RegExp(`\\b(?:${terms.map(esc).join('|')})\\b`, 'gi');
const prefix = (terms) => new RegExp(`\\b(?:${terms.map(esc).join('|')})`, 'gi');

const CONDO_RE = whole(CONDO_TERMS);
const EXCLUDE_RE = prefix(EXCLUDE_TERMS);
const PRIORITY_RE = Object.fromEntries(
  Object.entries(PRIORITY_TERMS).map(([k, v]) => [k, v.length ? prefix(v) : null]),
);

const count = (re, text) => (re ? (text.match(re) || []).length : 0);

// Returns { keep, score } for an item from a given source.
export function assess(item, source) {
  const text = `${item.title} ${item.title} ${item.summary}`; // title counts double
  if (count(EXCLUDE_RE, text) > 0) return { keep: false, score: 0 };
  const condo = count(CONDO_RE, text);
  const topic = count(PRIORITY_RE[source.category], text);

  let keep;
  if (source.filter === 'all') keep = true;
  else if (source.filter === 'topic') keep = condo > 0 || topic >= 2;
  else keep = condo > 0;

  const score = Math.min(condo, 6) * 2 + Math.min(topic, 6) + (source.filter === 'all' ? 3 : 0) - (source.corporate ? 3 : 0);
  return { keep, score };
}
