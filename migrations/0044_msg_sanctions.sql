-- أرشيف كتم المرسلين وإشعار الطالب بالكتم: كل كتم سجل هنا (مؤقت بالساعات أو الأيام، أو دائم).
-- الإشعار يبقى عند الطالب حتى يشاهده (seen_at)، ولو انتهت مدة الكتم. إعادة التطبيق آمنة.
CREATE TABLE IF NOT EXISTS msg_sanctions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  kind TEXT NOT NULL DEFAULT 'mute',
  until_at INTEGER NOT NULL,
  set_by INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  lifted_at INTEGER,
  seen_at INTEGER
);
CREATE INDEX IF NOT EXISTS idx_msg_sanctions_user ON msg_sanctions(user_id, created_at);
