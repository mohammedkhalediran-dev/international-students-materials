-- 0018: مرة واحدة عند النشر (2026-12-07): الممثلون الموجودون قبل عزل الكورسات يأخذون كورسهم الحالي (ms.sem)
-- حتى لا يفقدوا صلاحية التبليغات فجأة. بعد ذلك يحدّد المشرف كورس كل ممثل من admin.html فقط.
INSERT OR IGNORE INTO rep_scopes (user_id, semester, set_by, set_at)
SELECT u.id, CAST(d.v AS INTEGER), NULL, CAST(strftime('%s','now') AS INTEGER) * 1000
FROM users u JOIN user_data d ON d.user_id = u.id AND d.k = 'ms.sem'
WHERE u.role = 'rep' AND d.v IN ('1', '2', '3');
