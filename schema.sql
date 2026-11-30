-- Inboks database. Apply with:
--   npx wrangler d1 execute inboks --remote --file=schema.sql

CREATE TABLE IF NOT EXISTS sources (
  id            TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  homepage      TEXT NOT NULL,
  category      TEXT NOT NULL,
  filter        TEXT NOT NULL DEFAULT 'condo',  -- all | topic | condo
  corporate     INTEGER NOT NULL DEFAULT 0,     -- 1 = company announcements
  feed_url      TEXT,                           -- discovered or set by hand
  feed_type     TEXT,                           -- rss | wp | youtube
  status        TEXT NOT NULL DEFAULT 'new',    -- new | ok | nofeed | error | disabled | needs_id
  note          TEXT,
  last_checked  INTEGER NOT NULL DEFAULT 0,
  last_ok       INTEGER NOT NULL DEFAULT 0,
  error         TEXT,
  fail_count    INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS stories (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  url        TEXT NOT NULL UNIQUE,
  title      TEXT NOT NULL,
  title_key  TEXT NOT NULL,
  summary    TEXT NOT NULL DEFAULT '',
  source_id  TEXT NOT NULL,
  category   TEXT NOT NULL,
  published  INTEGER NOT NULL,
  collected  INTEGER NOT NULL,
  score      REAL NOT NULL DEFAULT 0,
  corporate  INTEGER NOT NULL DEFAULT 0,
  video_id   TEXT,
  image      TEXT        -- picture URL; NULL = not checked yet, '' = none found
);
CREATE INDEX IF NOT EXISTS idx_stories_pub      ON stories(published DESC);
CREATE INDEX IF NOT EXISTS idx_stories_cat_pub  ON stories(category, published DESC);
CREATE INDEX IF NOT EXISTS idx_stories_src_pub  ON stories(source_id, published DESC);
CREATE INDEX IF NOT EXISTS idx_stories_titlekey ON stories(title_key);

-- Full-text search over titles and summaries
CREATE VIRTUAL TABLE IF NOT EXISTS stories_fts USING fts5(
  title, summary, content='stories', content_rowid='id', tokenize='porter unicode61'
);
CREATE TRIGGER IF NOT EXISTS stories_ai AFTER INSERT ON stories BEGIN
  INSERT INTO stories_fts(rowid, title, summary) VALUES (new.id, new.title, new.summary);
END;
CREATE TRIGGER IF NOT EXISTS stories_ad AFTER DELETE ON stories BEGIN
  INSERT INTO stories_fts(stories_fts, rowid, title, summary) VALUES ('delete', old.id, old.title, old.summary);
END;
CREATE TRIGGER IF NOT EXISTS stories_au AFTER UPDATE ON stories BEGIN
  INSERT INTO stories_fts(stories_fts, rowid, title, summary) VALUES ('delete', old.id, old.title, old.summary);
  INSERT INTO stories_fts(rowid, title, summary) VALUES (new.id, new.title, new.summary);
END;

-- Small key/value store (collector status)
CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);

-- "Coming into force" dates shown on the homepage. Edit freely.
CREATE TABLE IF NOT EXISTS keydates (
  id      INTEGER PRIMARY KEY AUTOINCREMENT,
  date    TEXT NOT NULL,     -- YYYY-MM-DD
  title   TEXT NOT NULL,
  detail  TEXT NOT NULL DEFAULT '',
  url     TEXT NOT NULL DEFAULT ''
);

-- Starting entries (verify against the official sources before launch)
INSERT INTO keydates (date, title, detail, url)
SELECT '2026-12-31', 'New rules for owners'' meetings take effect',
       'Changes under the Condominium Act, 1998, including owner-requisitioned meetings.',
       'https://www.lashcondolaw.com/new-owners-meeting-rules-non-leased-voting-units-and-expanded-tribunal-jurisdiction/'
WHERE NOT EXISTS (SELECT 1 FROM keydates WHERE date = '2026-12-31');
INSERT INTO keydates (date, title, detail, url)
SELECT '2027-07-01', 'Condominium Authority Tribunal jurisdiction expands',
       'The Tribunal gains authority over additional types of disputes.',
       'https://www.lashcondolaw.com/new-owners-meeting-rules-non-leased-voting-units-and-expanded-tribunal-jurisdiction/'
WHERE NOT EXISTS (SELECT 1 FROM keydates WHERE date = '2027-07-01');
