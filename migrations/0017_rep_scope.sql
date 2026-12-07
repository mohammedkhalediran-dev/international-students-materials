-- ممثل الكورس (2026-12-07، بطلب محمد): كل ممثل مسؤول عن كورس واحد، والخادم يحصر صلاحياته به.
-- جدول مستقل بدل ALTER TABLE حتى يُعاد الترحيل بأمان.
CREATE TABLE IF NOT EXISTS rep_scopes (
  user_id INTEGER PRIMARY KEY,
  semester INTEGER NOT NULL,
  set_by INTEGER,
  set_at INTEGER NOT NULL
);
-- كورس التبليغ: بلا صف = للجميع (كل التبليغات القديمة)، ومع صف = لطلاب ذلك الكورس فقط.
CREATE TABLE IF NOT EXISTS announcement_scope (
  announcement_id INTEGER PRIMARY KEY,
  semester INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS announcement_scope_sem ON announcement_scope (semester);
