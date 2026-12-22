-- نوع كل ملف مفهرس في ذاكرة المساعد (lecture محاضرة، exam أسئلة السنوات السابقة، quiz اختبار) ليبحث المساعد في أسئلة الأساتذة وحدها.
CREATE TABLE IF NOT EXISTS kb_meta (
  doc_id TEXT PRIMARY KEY,
  utype TEXT NOT NULL DEFAULT 'lecture'
);
CREATE INDEX IF NOT EXISTS idx_kb_meta_utype ON kb_meta(utype);
