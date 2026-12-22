-- ميزات المراسلة (2026-12-21): وسائط (صور وملفات ورسائل صوتية)، تفاعلات، تثبيت، وسم التعديل.
-- الوسائط: صف وصفي + أجزاء base64 (كل جزء حتى 700 ألف حرف حتى لا يتجاوز حد الصف في D1).
-- scope_kind فارغ = مرفوعة ولم تُرسل بعد (تُحذف تلقائياً بعد ساعة)؛ بعد الإرسال: room (scope_ref = رقم الغرفة) أو dm (scope_ref = a-b).
CREATE TABLE IF NOT EXISTS msg_media (
  id TEXT PRIMARY KEY,
  owner_id INTEGER NOT NULL,
  kind TEXT NOT NULL,
  name TEXT NOT NULL,
  mime TEXT NOT NULL,
  size INTEGER NOT NULL,
  w INTEGER,
  h INTEGER,
  dur INTEGER,
  created_at INTEGER NOT NULL,
  scope_kind TEXT,
  scope_ref TEXT
);
CREATE INDEX IF NOT EXISTS idx_msg_media_owner ON msg_media(owner_id, created_at);
CREATE INDEX IF NOT EXISTS idx_msg_media_free ON msg_media(scope_kind, created_at);
CREATE TABLE IF NOT EXISTS msg_media_chunks (
  media_id TEXT NOT NULL,
  seq INTEGER NOT NULL,
  owner_id INTEGER NOT NULL,
  data TEXT NOT NULL,
  PRIMARY KEY (media_id, seq)
);
CREATE INDEX IF NOT EXISTS idx_msg_media_chunks_owner ON msg_media_chunks(owner_id);
-- تفاعل واحد لكل مستخدم على كل رسالة. scope_kind: room | dm
CREATE TABLE IF NOT EXISTS msg_reactions (
  scope_kind TEXT NOT NULL,
  msg_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  emoji TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (scope_kind, msg_id, user_id)
);
CREATE INDEX IF NOT EXISTS idx_msg_reactions_user ON msg_reactions(user_id, created_at);
-- التثبيت: scope مثل room:s3 أو dm:12-40
CREATE TABLE IF NOT EXISTS msg_pins (
  scope TEXT NOT NULL,
  msg_id INTEGER NOT NULL,
  pinned_by INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (scope, msg_id)
);
CREATE INDEX IF NOT EXISTS idx_msg_pins_by ON msg_pins(pinned_by);
-- وسم «تم التعديل» (جدول جانبي بدل ALTER على جداول الرسائل)
CREATE TABLE IF NOT EXISTS msg_edits (
  scope_kind TEXT NOT NULL,
  msg_id INTEGER NOT NULL,
  edited_at INTEGER NOT NULL,
  PRIMARY KEY (scope_kind, msg_id)
);
