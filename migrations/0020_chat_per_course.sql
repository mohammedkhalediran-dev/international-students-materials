-- دردشة منفصلة لكل كورس (2026-12-09): الغرفة العامة لم تعد تُعرض. رسائلها القديمة تُنقل إلى غرفة الكورس الثالث
-- (الكورس الذي كانت الدردشة تُستعمل فيه فعلياً) حتى لا يضيع شيء، ثم لا يراها إلا طلاب ذلك الكورس.
UPDATE chat_messages
SET room_id = (SELECT id FROM chat_rooms WHERE slug = 's3')
WHERE room_id = (SELECT id FROM chat_rooms WHERE slug = 'general')
  AND EXISTS (SELECT 1 FROM chat_rooms WHERE slug = 's3');
