-- إيصالات القراءة في دردشة الكورس (2026-12-21): آخر رسالة قرأها كل عضو في كل غرفة.
-- ✓ = أُرسلت، ✓✓ = قرأها عضو آخر واحد على الأقل (last_read >= رقم الرسالة). تتحرك للأمام فقط.
CREATE TABLE IF NOT EXISTS chat_reads (
  room_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  last_read INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER,
  PRIMARY KEY (room_id, user_id)
);
CREATE INDEX IF NOT EXISTS idx_chat_reads_user ON chat_reads(user_id);
