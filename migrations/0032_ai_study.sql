-- المرحلة السادسة (2026-12-22): أسئلة أخطأ فيها الطالب لتعود في المراجعة، وتقييم الجواب 👍/👎.
-- كل طالب يرى بياناته فقط، وتُحذف مع حسابه (auth.js). الخطأ "duplicate column" عند الإعادة يتجاهله migrate.js.
CREATE TABLE IF NOT EXISTS ai_mistakes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  qkey TEXT NOT NULL,
  item TEXT NOT NULL,
  file TEXT,
  course TEXT,
  misses INTEGER NOT NULL DEFAULT 1,
  rights INTEGER NOT NULL DEFAULT 0,
  resolved INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_ai_mistakes_key ON ai_mistakes(user_id, qkey);
CREATE INDEX IF NOT EXISTS idx_ai_mistakes_user ON ai_mistakes(user_id, resolved, updated_at);
ALTER TABLE ai_messages ADD COLUMN rating INTEGER;
