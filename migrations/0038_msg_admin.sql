-- معالجة بلاغات الرسائل، وتثبيت المحادثة الخاصة وحذفها من عندي (2026-12-22). كل الجمل بـ IF NOT EXISTS فتُعاد بأمان.
CREATE TABLE IF NOT EXISTS msg_report_done (
  kind TEXT NOT NULL,
  message_id INTEGER NOT NULL,
  action TEXT NOT NULL,
  by_id INTEGER NOT NULL,
  at INTEGER NOT NULL,
  PRIMARY KEY (kind, message_id)
);
-- pin: وقت التثبيت أو 0. cleared: آخر رسالة حذفها المستخدم من عنده (لا تُحذف عند الطرف الآخر)
CREATE TABLE IF NOT EXISTS dm_prefs (
  user_id INTEGER NOT NULL,
  peer_id INTEGER NOT NULL,
  pin INTEGER NOT NULL DEFAULT 0,
  cleared INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, peer_id)
);
