-- ملفات الطالب الخاصة ودفاتره (بطلب محمد 2026-12-22): منفصلة تماماً عن محاضرات الجامعة، ولا يقرؤها إلا صاحبها.
-- محتوى الملف في KV تحت mine/<user_id>/<id>/<رقم القطعة>، وهنا بياناته فقط. ready = 0 رفع لم يكتمل.
CREATE TABLE IF NOT EXISTS my_files (
  id TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  size INTEGER NOT NULL,
  chunks INTEGER NOT NULL,
  got INTEGER NOT NULL DEFAULT 0,
  ready INTEGER NOT NULL DEFAULT 0,
  created INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS my_files_user ON my_files (user_id, created);
CREATE TABLE IF NOT EXISTS my_notebooks (
  user_id INTEGER NOT NULL,
  id TEXT NOT NULL,
  title TEXT NOT NULL,
  created INTEGER NOT NULL,
  PRIMARY KEY (user_id, id)
);
CREATE TABLE IF NOT EXISTS my_file_writes (
  user_id INTEGER NOT NULL,
  day TEXT NOT NULL,
  n INTEGER NOT NULL,
  PRIMARY KEY (user_id, day)
);
