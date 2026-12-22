-- «ذاكرة» المساعد الذكي: فهرس بحث لنصوص المحاضرات المرفوعة ودليل الموقع. يُبنى ويتحدّث تلقائياً (functions/_lib/kb.js).
-- كل الجمل بـ IF NOT EXISTS فتُعاد بأمان.
CREATE TABLE IF NOT EXISTS kb_docs (
  doc_id TEXT PRIMARY KEY,
  course_id TEXT NOT NULL,
  number INTEGER,
  title TEXT NOT NULL DEFAULT '',
  kind TEXT NOT NULL DEFAULT 'lecture',
  sig TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending',
  pages INTEGER NOT NULL DEFAULT 0,
  tries INTEGER NOT NULL DEFAULT 0,
  error TEXT,
  next_try_at INTEGER NOT NULL DEFAULT 0,
  indexed_at INTEGER
);
CREATE INDEX IF NOT EXISTS idx_kb_docs_status ON kb_docs(status, next_try_at);
CREATE VIRTUAL TABLE IF NOT EXISTS kb_fts USING fts5(
  body, title,
  doc_id UNINDEXED, course_id UNINDEXED, page UNINDEXED,
  tokenize = 'unicode61 remove_diacritics 2'
);
CREATE TABLE IF NOT EXISTS kb_state (
  k TEXT PRIMARY KEY,
  v INTEGER NOT NULL DEFAULT 0
);
INSERT OR IGNORE INTO kb_state (k, v) VALUES ('sync_at', 0);
