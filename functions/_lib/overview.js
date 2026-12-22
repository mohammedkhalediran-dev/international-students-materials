// functions/_lib/overview.js — ملخّص حساب الطالب لصفحة «الملف الشخصي» (بطلب محمد 2026-12-22).
//   GET /api/profile/overview   أرقام صاحب الحساب فقط، للقراءة، ولا يقبل رقم مستخدم من الطلب.
// كل قسم يُقرأ وحده: جدول ناقص أو خطأ فيه يعيد null لهذا القسم، فتخفيه الصفحة ولا تعرض صفراً غير صحيح.
// لا يعيد محتوى خاصاً (لا نص رسائل ولا ملاحظات ولا محادثات)، بل الأعداد والتواريخ.
import { LIMITS } from "./mine.js";

const DAY = 864e5;
const num = (v) => Number(v) || 0;
export const dayKey = (ms) => new Date(ms).toISOString().slice(0, 10); // مثل user_activity.day (UTC)

/* الأيام المتتالية حتى اليوم، أو حتى أمس إن لم يدخل اليوم بعد */
export function streakOf(days, now) {
  const set = new Set(days);
  let t = now, n = 0;
  if (!set.has(dayKey(t))) t -= DAY;
  while (set.has(dayKey(t))) { n++; t -= DAY; }
  return n;
}

function anatomyOf(row) {
  if (!row) return { parts: 0, regions: 0 };
  const regions = Object.values((JSON.parse(row.snapshot) || {}).regions || {});
  const counts = regions.map((r) => Object.keys((r && r.items) || {}).length);
  return { parts: counts.reduce((a, b) => a + b, 0), regions: counts.filter(Boolean).length };
}

export async function overview(env, user, now) {
  const one = (sql, ...a) => env.DB.prepare(sql).bind(...a).first();
  const all = async (sql, ...a) => (await env.DB.prepare(sql).bind(...a).all()).results || [];
  const part = async (fn) => { try { return await fn(); } catch { return null; } };
  const id = user.id;
  const [account, sessions, devices, activity, pdf, mine, ai, mistakes, anatomy] = await Promise.all([
    part(async () => { const r = await one("SELECT * FROM users WHERE id = ?", id); return { created: num(r.created_at) || null, lastLogin: num(r.last_login_at) || null }; }),
    part(async () => num((await one("SELECT COUNT(*) AS n FROM sessions WHERE user_id = ? AND expires_at > ?", id, now)).n)),
    part(async () => num((await one("SELECT COUNT(*) AS n FROM push_subs WHERE user_id = ?", id)).n)),
    part(async () => {
      const rows = await all("SELECT day, site_s, study_s FROM user_activity WHERE user_id = ? ORDER BY day", id);
      const by = new Map(rows.map((r) => [r.day, r]));
      const recent = [];
      for (let i = 13; i >= 0; i--) { const d = dayKey(now - i * DAY), r = by.get(d); recent.push({ day: d, site: num(r && r.site_s), study: num(r && r.study_s) }); }
      return { site: rows.reduce((s, r) => s + num(r.site_s), 0), study: rows.reduce((s, r) => s + num(r.study_s), 0), days: rows.length, since: rows.length ? rows[0].day : null, streak: streakOf(rows.map((r) => r.day), now), recent };
    }),
    part(async () => num((await one("SELECT COUNT(DISTINCT doc) AS n FROM pdf_notes WHERE user_id = ? AND k LIKE 'ink:%' AND LENGTH(d) > 2", id)).n)),
    part(async () => {
      const f = await one("SELECT COUNT(*) AS n, COALESCE(SUM(size), 0) AS s FROM my_files WHERE user_id = ? AND ready = 1", id);
      const b = await one("SELECT COUNT(*) AS n FROM my_notebooks WHERE user_id = ? AND gone = 0", id);
      return { files: num(f.n), bytes: num(f.s), limit: LIMITS.user, notebooks: num(b.n) };
    }),
    part(async () => {
      const c = await one("SELECT COUNT(*) AS n FROM ai_conversations WHERE user_id = ?", id);
      const q = await one("SELECT COUNT(*) AS n FROM ai_messages WHERE user_id = ? AND role = 'user'", id);
      return { conversations: num(c.n), questions: num(q.n) };
    }),
    part(async () => { const r = await one("SELECT COALESCE(SUM(resolved = 0), 0) AS o, COALESCE(SUM(resolved = 1), 0) AS d FROM ai_mistakes WHERE user_id = ?", id); return { open: num(r.o), solved: num(r.d) }; }),
    part(async () => anatomyOf(await one("SELECT snapshot FROM anatomy_progress WHERE user_id = ?", id)))
  ]);
  return { ok: true, account, sessions, devices, activity, pdf, mine, ai, mistakes, anatomy };
}
