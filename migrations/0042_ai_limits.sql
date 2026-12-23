-- حد أسئلة المساعد اليومي لطالب بعينه، يضبطه المشرف (بطلب محمد 2026-12-23). من ليس هنا يبقى على الحد العام (30).
-- open = 1: بلا حد شخصي، وتبقى حدود المزوّدين المجانية اليومية للموقع كله كما هي. إعادة التطبيق آمنة.
CREATE TABLE IF NOT EXISTS ai_limits (
  user_id INTEGER PRIMARY KEY,
  daily INTEGER,
  open INTEGER NOT NULL DEFAULT 0,
  set_by INTEGER,
  updated_at INTEGER NOT NULL DEFAULT 0
);
