// functions/_lib/msgreports.js — بلاغات الرسائل للمشرف وحده (تستدعيه msg.js بعد التحقق من الجلسة والأصل):
//   GET  /api/msg/reports?done=0|1        المُبلَّغ عنها في دردشة الكورسات والخاص، رسالة واحدة لكل صف
//   POST /api/msg/reports {kind, id, act}  act: done (لا مخالفة أو انتهى) · open · delete (تُحذف للجميع)
// المشرف يرى الرسالة المُبلَّغ عنها وحدها، لا بقية المحادثة الخاصة.
import { split, plain, mediaIdOf } from "./msgcore.js";
import { notifyUser } from "./push.js";
import { removeRoomMessage } from "./chat.js";
import { removeDm } from "./dm.js";

const rowsOf = (r) => r.results || [];
const NAME = "COALESCE(NULLIF(a.display_name,''), u.name)";

/* بعد بلاغ جديد: يعود مفتوحاً إن كان مغلقاً، ويصل إشعار للمشرفين عن أول بلاغ فقط */
export async function onReport(env, kind, id, opts = {}) {
  try { await env.DB.prepare("DELETE FROM msg_report_done WHERE kind=? AND message_id=?").bind(kind, id).run(); } catch { /* الجدول غير مطبَّق */ }
  try {
    const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM " + (kind === "dm" ? "dm_reports" : "chat_reports") + " WHERE message_id=?").bind(id).first();
    if (n.n !== 1) return;
    const admins = rowsOf(await env.DB.prepare("SELECT id FROM users WHERE role='admin' AND active=1 LIMIT 5").all());
    const task = Promise.all(admins.map((u) => notifyUser(env, u.id, { title: "بلاغ عن رسالة", body: kind === "dm" ? "أبلغ طالب عن رسالة خاصة." : "أبلغ طالب عن رسالة في دردشة الكورس.", url: "reports-admin.html#messages", tag: "msg-report" }).catch(() => null)));
    if (opts.waitUntil) opts.waitUntil(task); else await task;
  } catch { /* البلاغ محفوظ على كل حال */ }
}

async function doneMap(env) {
  try { return new Map(rowsOf(await env.DB.prepare("SELECT kind, message_id, action, at FROM msg_report_done").all()).map((r) => [r.kind + r.message_id, r])); } catch { return new Map(); }
}

export async function listReports(env, wantDone, now) {
  const done = await doneMap(env), byMsg = new Map();
  const add = (kind, r) => {
    const k = kind + r.message_id;
    let x = byMsg.get(k);
    if (!x) byMsg.set(k, x = { kind, id: r.message_id, room: r.slug || null, sender_id: r.sender_id, body: r.body || "", at: r.sent_at || null, deleted: !!r.gone, reports: [], last: 0 });
    x.reports.push({ by: r.reporter_id, reason: r.reason, at: r.created_at });
    x.last = Math.max(x.last, r.created_at);
  };
  for (const r of rowsOf(await env.DB.prepare("SELECT r.message_id, r.reporter_id, r.reason, r.created_at, m.user_id AS sender_id, m.body, m.created_at AS sent_at, m.deleted_at AS gone, c.slug FROM chat_reports r JOIN chat_messages m ON m.id=r.message_id JOIN chat_rooms c ON c.id=m.room_id ORDER BY r.created_at DESC LIMIT 300").all())) add("room", r);
  // نص الخاص من لقطة البلاغ: يبقى ولو حذفها المرسل
  for (const r of rowsOf(await env.DB.prepare("SELECT r.message_id, r.reporter_id, r.reason, r.created_at, r.sender_id, r.body, m.created_at AS sent_at, CASE WHEN m.id IS NULL THEN 1 ELSE m.deleted_at END AS gone FROM dm_reports r LEFT JOIN dm_messages m ON m.id=r.message_id ORDER BY r.created_at DESC LIMIT 300").all())) add("dm", r);
  const all = [...byMsg.values()].sort((a, b) => b.last - a.last);
  const open = all.filter((x) => !done.has(x.kind + x.id)), closed = all.filter((x) => done.has(x.kind + x.id));
  const items = (wantDone ? closed : open).slice(0, 60);
  const ids = [...new Set(items.flatMap((x) => [x.sender_id, ...x.reports.map((r) => r.by)]))].filter(Number.isSafeInteger);
  const people = new Map(ids.length ? rowsOf(await env.DB.prepare("SELECT u.id, u.role, " + NAME + " AS name, m.until_at FROM users u LEFT JOIN user_avatars a ON a.user_id=u.id LEFT JOIN chat_mutes m ON m.user_id=u.id WHERE u.id IN (" + ids.join(",") + ")").all()).map((u) => [u.id, u]) : []);
  const nameOf = (id) => (people.get(id) || {}).name || "حساب محذوف";
  return {
    counts: { open: open.length, done: closed.length },
    items: items.map((x) => {
      const p = split(x.body), u = people.get(x.sender_id) || {}, d = done.get(x.kind + x.id);
      return { kind: x.kind, id: x.id, room: x.room, at: x.at, deleted: x.deleted, text: plain(x.body), media: mediaIdOf(x.body), voice: !!p.voice, video: !!p.video, file: !!p.file, done: d ? d.action : null,
        sender: { id: x.sender_id, name: nameOf(x.sender_id), role: u.role || null, muted: u.until_at > now ? u.until_at : 0 },
        reports: x.reports.map((r) => ({ name: nameOf(r.by), reason: r.reason, at: r.at })) };
    })
  };
}

/* يعيد [رمز خطأ، الحالة] أو null */
export async function actOnReport(env, me, b, now) {
  const kind = b.kind, id = Number(b.id), act = b.act;
  if (!["room", "dm"].includes(kind) || !Number.isSafeInteger(id) || id < 1 || !["done", "open", "delete"].includes(act)) return ["bad_request", 400];
  const rep = await env.DB.prepare("SELECT 1 AS x FROM " + (kind === "dm" ? "dm_reports" : "chat_reports") + " WHERE message_id=? LIMIT 1").bind(id).first();
  if (!rep) return ["not_found", 404]; // رسالة لم يُبلَّغ عنها لا تُمسّ من هنا
  if (act === "open") { await env.DB.prepare("DELETE FROM msg_report_done WHERE kind=? AND message_id=?").bind(kind, id).run(); return null; }
  if (act === "delete") {
    const msg = await env.DB.prepare(kind === "dm" ? "SELECT a_id, b_id, sender_id, body, deleted_at FROM dm_messages WHERE id=?" : "SELECT user_id AS sender_id, room_id, body, deleted_at FROM chat_messages WHERE id=?").bind(id).first();
    if (msg && !msg.deleted_at) {
      const s = await env.DB.prepare("SELECT name, role FROM users WHERE id=?").bind(msg.sender_id).first();
      if (s && s.role === "admin" && msg.sender_id !== me.id) return ["forbidden", 403];
      if (kind === "dm") await removeDm(env, id, msg, now); else await removeRoomMessage(env, id, msg, now);
      try {
        await env.DB.prepare("INSERT INTO audit_log (at, actor_id, actor_name, target_id, target_name, action, detail, result) VALUES (?, ?, ?, ?, ?, 'message_delete', ?, 'ok')")
          .bind(now, me.id, String(me.name || "").slice(0, 80), msg.sender_id, String((s && s.name) || "").slice(0, 80), kind === "dm" ? "رسالة خاصة مُبلَّغ عنها" : "رسالة مُبلَّغ عنها في دردشة الكورس").run();
      } catch { /* لا شيء */ }
    }
  }
  await env.DB.prepare("INSERT OR REPLACE INTO msg_report_done(kind,message_id,action,by_id,at) VALUES(?,?,?,?,?)").bind(kind, id, act, me.id, now).run();
  return null;
}
