-- تعديل المواد وإخفاؤها من لوحة الإدارة (المشرف لكل الكورسات، وممثل الكورس لكورسه فقط).
-- بيانات المواد الأصلية في courses.js لا تتغير؛ هذا الجدول يُطبَّق فوقها عند التحميل. إضافة فقط.
CREATE TABLE IF NOT EXISTS subject_edits (
  course_id TEXT PRIMARY KEY,
  semester INTEGER NOT NULL,
  name_ar TEXT NOT NULL DEFAULT '',
  name_en TEXT NOT NULL DEFAULT '',
  field TEXT NOT NULL DEFAULT '',
  hidden INTEGER NOT NULL DEFAULT 0,
  updated_by INTEGER,
  updated_at INTEGER NOT NULL
);
