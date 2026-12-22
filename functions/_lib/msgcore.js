// functions/_lib/msgcore.js — أدوات مشتركة للدردشة والرسائل الخاصة: عدّاد التغيير، الصور، التفاعلات، التثبيت.
// kind: 'room' | 'dm'. ref للغرفة = رقمها، وللخاص = "<أصغر>-<أكبر>". كل قراءة هنا تتحمّل غياب الجدول (تعيد فراغاً).
export const roomScope = (roomId) => "room:" + roomId;
export const pairRef = (a, b) => { const x = Number(a), y = Number(b); return x < y ? x + "-" + y : y + "-" + x; };
export const dmScope = (a, b) => "dm:" + pairRef(a, b);
export const userScope = (id) => "u:" + id;
export const IMG = "[[img]]";

/* يزيد إصدار النطاقات بعد أي تغيير (إرسال/تعديل/حذف/قراءة خاصة/تفاعل/تثبيت) فتستيقظ الأجهزة المنتظرة في /api/msg/wait. لا يرمي */
export async function bump(env, ...scopes) {
  for (const s of scopes) {
    try { await env.DB.prepare("INSERT INTO msg_ver(scope, v) VALUES(?, 1) ON CONFLICT(scope) DO UPDATE SET v = v + 1").bind(s).run(); } catch { /* الجدول غير مطبَّق */ }
  }
}
/* بعد الإرسال: يختفي «يكتب الآن» فوراً */
export async function stopTyping(env, scope, userId) {
  try { await env.DB.prepare("DELETE FROM msg_typing WHERE scope=? AND user_id=?").bind(scope, userId).run(); } catch { /* لا شيء */ }
}

/* ربط صورة رفعها المرسل ولم تُرسل بعد بهذه المحادثة. يعيد سطر [[img]] أو null */
export async function claimPhoto(env, id, ownerId, kind, ref) {
  if (!/^[0-9a-f]{32}$/.test(String(id || ""))) return null;
  try {
    const r = await env.DB.prepare("UPDATE msg_media SET scope_kind=?, scope_ref=? WHERE id=? AND owner_id=? AND scope_kind IS NULL").bind(kind, String(ref), id, ownerId).run();
    if (!r.meta || r.meta.changes !== 1) return null;
    const m = await env.DB.prepare("SELECT id, w, h FROM msg_media WHERE id=?").bind(id).first();
    return IMG + JSON.stringify({ id: m.id, w: m.w, h: m.h });
  } catch { return null; }
}
export const photoIdOf = (body) => { const m = /(?:^|\n)\[\[img\]\]\{"id":"([0-9a-f]{32})"/.exec(String(body || "")); return m ? m[1] : null; };
export async function dropPhoto(env, id) {
  if (!id) return;
  try {
    await env.DB.prepare("DELETE FROM msg_media_chunks WHERE media_id=?").bind(id).run();
    await env.DB.prepare("DELETE FROM msg_media WHERE id=?").bind(id).run();
  } catch { /* لا شيء */ }
}
/* بعد حذف رسالة: تفاعلاتها وتثبيتها وصورتها. keepPhoto = أُبلغ عنها فيبقى الدليل للمشرف */
export async function purgeMessage(env, kind, msgId, scope, body, keepPhoto) {
  try {
    await env.DB.prepare("DELETE FROM msg_reactions WHERE scope_kind=? AND msg_id=?").bind(kind, msgId).run();
    await env.DB.prepare("DELETE FROM msg_pins WHERE scope=? AND msg_id=?").bind(scope, msgId).run();
  } catch { /* لا شيء */ }
  if (!keepPhoto) await dropPhoto(env, photoIdOf(body));
}

/* تفاعلات الرسائل ذات الأرقام [from..to] في محادثة: { رقم: [[إيموجي، العدد، هل أنا منهم]] } */
export async function reactionsFor(env, kind, where, args, me, from, to) {
  const out = {};
  const tbl = kind === "room" ? "chat_messages" : "dm_messages";
  try {
    const rows = (await env.DB.prepare(
      "SELECT x.msg_id AS id, x.emoji AS e, COUNT(*) AS n, MAX(CASE WHEN x.user_id=? THEN 1 ELSE 0 END) AS me FROM " + tbl + " m CROSS JOIN msg_reactions x ON x.scope_kind=? AND x.msg_id=m.id " +
      "WHERE " + where + " AND m.id>=? AND m.id<=? AND m.deleted_at IS NULL GROUP BY x.msg_id, x.emoji ORDER BY x.msg_id, MIN(x.created_at)"
    ).bind(me, kind, ...args, from, to).all()).results || [];
    for (const r of rows) (out[r.id] = out[r.id] || []).push([r.e, r.n, r.me]);
  } catch { /* الجدول غير مطبَّق */ }
  return out;
}
/* آخر رسالة مثبَّتة في النطاق: {id, body} أو null */
export async function pinFor(env, kind, scope) {
  const tbl = kind === "room" ? "chat_messages" : "dm_messages";
  try {
    return (await env.DB.prepare("SELECT m.id AS id, m.body AS body FROM msg_pins p JOIN " + tbl + " m ON m.id=p.msg_id AND m.deleted_at IS NULL WHERE p.scope=? ORDER BY p.created_at DESC, p.msg_id DESC LIMIT 1").bind(scope).first()) || null;
  } catch { return null; }
}
