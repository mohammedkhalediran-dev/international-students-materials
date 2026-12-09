-- مواد جديدة تضيفها لوحة الإدارة (المشرف لأي كورس، وممثل الكورس لكورسه فقط). تُضاف فوق مواد courses.js. إضافة فقط.
CREATE TABLE IF NOT EXISTS custom_subjects (
  id TEXT PRIMARY KEY,
  semester INTEGER NOT NULL,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL DEFAULT '',
  field TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'basic',
  icon TEXT NOT NULL DEFAULT 'book',
  created_by INTEGER,
  created_at INTEGER NOT NULL
);
