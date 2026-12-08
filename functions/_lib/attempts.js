// functions/_lib/attempts.js — عدّاد محاولات رمز الرفع على D1 (ذرّي)، يستعمله netlify/lib/core.mjs عبر deps.limiter.
// hit(key, now, windowMs): يزيد العدّاد بجملة واحدة ويعيد قيمته بعد الزيادة؛ تبدأ نافذة جديدة إن انتهت القديمة.
// clear(key): يصفّر العدّاد بعد رمز صحيح.
export function d1Limiter(db) {
  return {
    async hit(key, now, windowMs) {
      const r = await db.prepare(
        "INSERT INTO upload_attempts (k, count, first) VALUES (?1, 1, ?2) " +
        "ON CONFLICT(k) DO UPDATE SET " +
        "count = CASE WHEN ?2 - upload_attempts.first >= ?3 THEN 1 ELSE upload_attempts.count + 1 END, " +
        "first = CASE WHEN ?2 - upload_attempts.first >= ?3 THEN ?2 ELSE upload_attempts.first END " +
        "RETURNING count"
      ).bind(key, now, windowMs).first();
      return Number(r.count);
    },
    async clear(key) {
      await db.prepare("DELETE FROM upload_attempts WHERE k = ?").bind(key).run();
    }
  };
}
