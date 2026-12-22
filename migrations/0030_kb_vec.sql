-- البحث بالمعنى في ذاكرة المساعد: بصمة ثنائية (1024 بت من bge-m3 متعدد اللغات) لكل مقطع في kb_fts.
-- rid هو rowid المقطع في kb_fts؛ تُحذف مع الملف وتُعاد عند إعادة فهرسته.
CREATE TABLE IF NOT EXISTS kb_vec (
  rid INTEGER PRIMARY KEY,
  doc_id TEXT NOT NULL,
  course_id TEXT NOT NULL,
  bits TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_kb_vec_course ON kb_vec(course_id);
CREATE INDEX IF NOT EXISTS idx_kb_vec_doc ON kb_vec(doc_id);
