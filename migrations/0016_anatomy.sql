-- تقدّم الطالب في «التدريب على التشريح» (نسخة Speed Anatomy الخاصة بالمنصة). صف لكل حساب، والمراجعة revision تمنع الكتابة فوق جهاز آخر.
CREATE TABLE IF NOT EXISTS anatomy_progress (
  user_id INTEGER PRIMARY KEY,
  snapshot TEXT NOT NULL,
  revision INTEGER NOT NULL DEFAULT 1,
  updated_at INTEGER NOT NULL DEFAULT 0
);
