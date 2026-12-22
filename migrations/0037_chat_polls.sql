-- التصويت في دردشة الكورس وكتم إشعارات محادثة (2026-12-22). كل الجمل بـ IF NOT EXISTS فتُعاد بأمان.
-- نص السؤال والخيارات في رسالة الغرفة نفسها ([[poll]])، وهنا الأصوات فقط. لا تُعرض هوية المصوّت لأحد؛ يُحفظ رقمه ليصوّت مرة واحدة.
CREATE TABLE IF NOT EXISTS chat_poll_votes (
  msg_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  opt INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (msg_id, user_id, opt)
);
CREATE INDEX IF NOT EXISTS idx_chat_poll_votes_user ON chat_poll_votes(user_id, created_at);
CREATE TABLE IF NOT EXISTS chat_poll_closed (
  msg_id INTEGER PRIMARY KEY,
  closed_at INTEGER NOT NULL
);
-- scope مثل msg_ver: dm:12-40. وجود صف = لا إشعارات لهذا المستخدم من هذه المحادثة
CREATE TABLE IF NOT EXISTS msg_quiet (
  user_id INTEGER NOT NULL,
  scope TEXT NOT NULL,
  PRIMARY KEY (user_id, scope)
);
