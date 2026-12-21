-- تعديل الرسائل كتلغرام (2026-12-21): وقت آخر تعديل لرسالة الدردشة والرسالة الخاصة. NULL = لم تُعدَّل.
-- الخطأ "duplicate column" عند الإعادة يتجاهله migrate.js.
ALTER TABLE chat_messages ADD COLUMN edited_at INTEGER;
ALTER TABLE dm_messages ADD COLUMN edited_at INTEGER;
CREATE INDEX IF NOT EXISTS idx_chat_messages_edit ON chat_messages(room_id, edited_at);
CREATE INDEX IF NOT EXISTS idx_dm_edit ON dm_messages(a_id, b_id, edited_at);
