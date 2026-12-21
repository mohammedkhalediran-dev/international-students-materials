-- دخول بالبريد وكلمة المرور (بطلب محمد 2026-12-21) بجانب Google. نخزّن تجزئة PBKDF2 فقط.
-- حساب كلمة المرور له google_sub اصطناعي "pw:<email>" ليبقى المخطط كما هو.
CREATE TABLE IF NOT EXISTS password_credentials (
  user_id INTEGER PRIMARY KEY,
  salt TEXT NOT NULL,
  hash TEXT NOT NULL,
  iterations INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS pw_attempts (
  k TEXT PRIMARY KEY,
  n INTEGER NOT NULL,
  reset_at INTEGER NOT NULL
);
