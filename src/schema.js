// Generated from schema.sql: tables are created automatically on first run.
export const SCHEMA = [
 "CREATE TABLE IF NOT EXISTS sources ( id TEXT PRIMARY KEY, name TEXT NOT NULL, homepage TEXT NOT NULL, category TEXT NOT NULL, filter TEXT NOT NULL DEFAULT 'condo', corporate INTEGER NOT NULL DEFAULT 0, feed_url TEXT, feed_type TEXT, status TEXT NOT NULL DEFAULT 'new', note TEXT, last_checked INTEGER NOT NULL DEFAULT 0, last_ok INTEGER NOT NULL DEFAULT 0, error TEXT, fail_count INTEGER NOT NULL DEFAULT 0 )",
 "CREATE TABLE IF NOT EXISTS stories ( id INTEGER PRIMARY KEY AUTOINCREMENT, url TEXT NOT NULL UNIQUE, title TEXT NOT NULL, title_key TEXT NOT NULL, summary TEXT NOT NULL DEFAULT '', source_id TEXT NOT NULL, category TEXT NOT NULL, published INTEGER NOT NULL, collected INTEGER NOT NULL, score REAL NOT NULL DEFAULT 0, corporate INTEGER NOT NULL DEFAULT 0, video_id TEXT, image TEXT )",
 "CREATE INDEX IF NOT EXISTS idx_stories_pub ON stories(published DESC)",
 "CREATE INDEX IF NOT EXISTS idx_stories_cat_pub ON stories(category, published DESC)",
 "CREATE INDEX IF NOT EXISTS idx_stories_src_pub ON stories(source_id, published DESC)",
 "CREATE INDEX IF NOT EXISTS idx_stories_titlekey ON stories(title_key)",
 "CREATE VIRTUAL TABLE IF NOT EXISTS stories_fts USING fts5( title, summary, content='stories', content_rowid='id', tokenize='porter unicode61' )",
 "CREATE TRIGGER IF NOT EXISTS stories_ai AFTER INSERT ON stories BEGIN INSERT INTO stories_fts(rowid, title, summary) VALUES (new.id, new.title, new.summary); END",
 "CREATE TRIGGER IF NOT EXISTS stories_ad AFTER DELETE ON stories BEGIN INSERT INTO stories_fts(stories_fts, rowid, title, summary) VALUES ('delete', old.id, old.title, old.summary); END",
 "CREATE TRIGGER IF NOT EXISTS stories_au AFTER UPDATE ON stories BEGIN INSERT INTO stories_fts(stories_fts, rowid, title, summary) VALUES ('delete', old.id, old.title, old.summary); INSERT INTO stories_fts(rowid, title, summary) VALUES (new.id, new.title, new.summary); END",
 "CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)",
 "CREATE TABLE IF NOT EXISTS keydates ( id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT NOT NULL, title TEXT NOT NULL, detail TEXT NOT NULL DEFAULT '', url TEXT NOT NULL DEFAULT '' )",
 "INSERT INTO keydates (date, title, detail, url) SELECT '2026-12-31', 'New rules for owners'' meetings take effect', 'Changes under the Condominium Act, 1998, including owner-requisitioned meetings.', 'https://www.lashcondolaw.com/new-owners-meeting-rules-non-leased-voting-units-and-expanded-tribunal-jurisdiction/' WHERE NOT EXISTS (SELECT 1 FROM keydates WHERE date = '2026-12-31')",
 "INSERT INTO keydates (date, title, detail, url) SELECT '2027-07-01', 'Condominium Authority Tribunal jurisdiction expands', 'The Tribunal gains authority over additional types of disputes.', 'https://www.lashcondolaw.com/new-owners-meeting-rules-non-leased-voting-units-and-expanded-tribunal-jurisdiction/' WHERE NOT EXISTS (SELECT 1 FROM keydates WHERE date = '2027-07-01')"
];
