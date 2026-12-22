// functions/_lib/chatpoll.js — التصويت والإشارة بـ«@» في دردشة الكورس (تستدعيه chat.js بعد التحقق من الغرفة).
// التصويت مجهول: لا يُرسل للعميل إلا الأعداد، ولا تظهر النتائج قبل أن يصوّت الطالب أو ينتهي التصويت.
import { POLL, AT, split } from "./msgcore.js";

const line = (s, n) => String(s == null ? "" : s).replace(/[\u0000-\u001f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, " ").replace(/\s+/g, " ").trim().slice(0, n);

/* {q, o:[2..10], m} نظيف أو null */
export function cleanPoll(p) {
  if (!p || typeof p !== "object" || !Array.isArray(p.o) || p.o.length > 10) return null;
  const q = line(p.q, 200), o = p.o.map((x) => line(x, 80)).filter(Boolean);
  if (!q || o.length < 2 || new Set(o).size !== o.length) return null;
  return { q, o, m: p.m ? 1 : 0 };
}
export const pollLine = (p) => POLL + JSON.stringify(p);

/* حالة التصويتات بين الرقمين: { رقم: {t: عدد المصوّتين، n?: [الأصوات]، me: [اختياراتي]، x: انتهى} } */
export async function pollsFor(env, room, me, from, to) {
  const out = {};
  try {
    const rows = (await env.DB.prepare("SELECT m.id, m.body, c.closed_at FROM chat_messages m LEFT JOIN chat_poll_closed c ON c.msg_id=m.id WHERE m.room_id=? AND m.id>=? AND m.id<=? AND m.deleted_at IS NULL AND substr(m.body,1,8)='" + POLL + "' ORDER BY m.id DESC LIMIT 60").bind(room, from, to).all()).results || [];
    if (!rows.length) return out;
    const ids = rows.map((r) => r.id), marks = ids.map(() => "?").join(",");
    const votes = (await env.DB.prepare("SELECT msg_id, opt, COUNT(*) AS n, MAX(CASE WHEN user_id=? THEN 1 ELSE 0 END) AS me FROM chat_poll_votes WHERE msg_id IN (" + marks + ") GROUP BY msg_id, opt").bind(me, ...ids).all()).results || [];
    const total = (await env.DB.prepare("SELECT msg_id, COUNT(DISTINCT user_id) AS n FROM chat_poll_votes WHERE msg_id IN (" + marks + ") GROUP BY msg_id").bind(...ids).all()).results || [];
    for (const r of rows) {
      const p = split(r.body).poll; if (!p) continue;
      const mine = votes.filter((v) => v.msg_id === r.id), my = mine.filter((v) => v.me).map((v) => v.opt).sort((a, b) => a - b);
      const s = { t: (total.find((x) => x.msg_id === r.id) || { n: 0 }).n, me: my, x: r.closed_at ? 1 : 0 };
      if (my.length || s.x) s.n = p.o.map((_, i) => (mine.find((v) => v.opt === i) || { n: 0 }).n);
      out[r.id] = s;
    }
  } catch { /* الجدول غير مطبَّق */ }
  return out;
}

/* opts فارغة = سحب الصوت. يعيد رمز خطأ أو null */
export async function vote(env, msgId, body, me, opts, now) {
  const p = split(body).poll;
  if (!p || !Array.isArray(opts)) return "bad_request";
  const pick = [...new Set(opts)];
  if (pick.some((i) => !Number.isInteger(i) || i < 0 || i >= p.o.length) || (!p.m && pick.length > 1)) return "bad_request";
  if (await env.DB.prepare("SELECT 1 AS x FROM chat_poll_closed WHERE msg_id=?").bind(msgId).first()) return "poll_closed";
  const busy = await env.DB.prepare("SELECT COUNT(*) AS n FROM chat_poll_votes WHERE user_id=? AND created_at>?").bind(me, now - 10000).first();
  if (busy.n >= 20) return "slow_down";
  await env.DB.batch([
    env.DB.prepare("DELETE FROM chat_poll_votes WHERE msg_id=? AND user_id=?").bind(msgId, me),
    ...pick.map((i) => env.DB.prepare("INSERT INTO chat_poll_votes(msg_id,user_id,opt,created_at) VALUES(?,?,?,?)").bind(msgId, me, i, now))
  ]);
  return null;
}
export async function closePoll(env, msgId, now) { await env.DB.prepare("INSERT OR IGNORE INTO chat_poll_closed(msg_id,closed_at) VALUES(?,?)").bind(msgId, now).run(); }
export async function dropPoll(env, msgId) {
  try { for (const t of ["chat_poll_votes", "chat_poll_closed"]) await env.DB.prepare("DELETE FROM " + t + " WHERE msg_id=?").bind(msgId).run(); } catch { /* لا شيء */ }
}

/* ---------- الإشارة ---------- أعضاء الغرفة: طلاب الكورس، وممثله، والمشرف. الاسم الظاهر وعلامة الصورة فقط */
const NAME = "COALESCE(NULLIF(a.display_name,''), u.name)";
export async function membersOf(env, sem, short, ids) {
  const some = ids ? " AND u.id IN (" + ids.map((_, i) => "?" + (i + 2)).join(",") + ")" : "";
  const rows = (await env.DB.prepare(
    "SELECT u.id, " + NAME + " AS name, CASE WHEN a.avatar IS NULL THEN 0 ELSE a.updated_at END AS av FROM users u LEFT JOIN user_avatars a ON a.user_id=u.id " +
    "LEFT JOIN rep_scopes s ON s.user_id=u.id LEFT JOIN user_data d ON d.user_id=u.id AND d.k='ms.sem' " +
    "WHERE u.active=1 AND (u.role='admin' OR (u.role='rep' AND s.semester=?1) OR (u.role NOT IN ('admin','rep') AND CAST(TRIM(d.v, '\"') AS INTEGER)=?1))" + some + " ORDER BY name LIMIT 500"
  ).bind(sem, ...(ids || [])).all()).results || [];
  return rows.map((r) => ({ id: r.id, name: short(r.name), av: r.av }));
}
/* الأشخاص الذين أشار إليهم الطالب فعلاً في نصه: [[رقم، اسم]] */
export async function mentionsIn(env, sem, text, ids, me, short) {
  const want = Array.isArray(ids) ? [...new Set(ids.map(Number))].filter((n) => Number.isSafeInteger(n) && n > 0 && n !== me).slice(0, 5) : [];
  if (!want.length || !text.includes("@")) return [];
  try { return (await membersOf(env, sem, short, want)).filter((p) => text.includes("@" + p.name)).map((p) => [p.id, p.name]); } catch { return []; }
}
export const atLine = (list) => AT + JSON.stringify({ u: list });
