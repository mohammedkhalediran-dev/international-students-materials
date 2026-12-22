-- مراسلة لحظية (2026-12-21): مؤشر الكتابة وإصدارات التغيير. كل الجمل بـ IF NOT EXISTS فتُعاد بأمان.
-- msg_typing: من يكتب الآن. scope = 'room:<room_id>' أو 'dm:<أصغر>-<أكبر>'؛ to_id = المستلم في الخاص (0 للغرفة). صف يُحدَّث ويُهمَل بعد until_at (6 ثوانٍ).
CREATE TABLE IF NOT EXISTS msg_typing (
  scope TEXT NOT NULL,
  user_id INTEGER NOT NULL,
  until_at INTEGER NOT NULL,
  to_id INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (scope, user_id)
);
CREATE INDEX IF NOT EXISTS idx_msg_typing_to ON msg_typing(to_id, until_at);
-- msg_ver: عدّاد يزيده الخادم عند تعديل/حذف/تفاعل/تثبيت رسالة، فيعرف العميل أن عليه إعادة الجلب.
CREATE TABLE IF NOT EXISTS msg_ver (
  scope TEXT PRIMARY KEY,
  v INTEGER NOT NULL DEFAULT 0
);
