-- اسم مستخدم فريد لكل طالب (@الاسم، بطلب محمد 2026-12-22). ليس اسم الدخول.
-- released_at فارغ = الاسم الحالي؛ وإلا فهو اسم سابق محجوز لصاحبه مدة ثم يتاح لغيره.
CREATE TABLE IF NOT EXISTS usernames (
  name TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  released_at INTEGER
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_usernames_current ON usernames(user_id) WHERE released_at IS NULL;
