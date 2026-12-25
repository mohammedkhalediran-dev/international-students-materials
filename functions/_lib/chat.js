// functions/_lib/chat.js — الدردشة: غرفة منفصلة لكل كورس (s1/s2/s3) بعزل كامل في الخادم (2026-12-09).
// الطالب يرى غرفة كورسه فقط (ms.sem)، وممثل الكورس غرفة كورسه، والمشرف الغرف كلها. أي غرفة أخرى ← 403.
// المسارات (/api/chat/...): rooms (GET) · messages?room=ID&after=ID | &before=ID (GET) · seenby?message_id=ID · search?room=ID&q= (GET) · send · report · delete · mute · read (POST).
// السجل (2026-12-21): before=ID يعيد 50 رسالة أقدم (older=true إن بقي أقدم)، وafter=ID يعيد الجديد بالترتيب حتى 100 (more=true إن بقي جديد) فلا تضيع رسائل بين استعلامين.
// التعديل (0026): edit {message_id, body} لصاحب الرسالة خلال 48 ساعة؛ يبقى سطر الرد/المرفق كما هو، وedited_at يظهر «مُعدَّلة». messages تعيد edited (ما عُدِّل منذ since).
// الهرمية: المشرف/الممثل يحذف أو يكتم من دوره أدنى فقط (student/uploader < rep < admin)؛ can_mod في كل رسالة للمشرف يخبر الواجهة بما يسمح به الخادم.
// إيصالات القراءة (0024): read {room, upTo} يحرّك آخر رسالة قرأها العضو للأمام فقط؛ كل رسالة لصاحبها فيها seen = عدد الأعضاء الآخرين الذين قرؤوها (0 ✓ · 1+ ✓✓).
// التصويت والإشارة (0037، functions/_lib/chatpoll.js): send {poll:{q,o,m}} · vote {message_id, opts} · closepoll {message_id} · members?room=ID (GET) · send {mentions:[أرقام]}.
// الإشراف: rep وadmin يحذفان ويكتمان. الدردشة مفعّلة افتراضياً؛ CHAT_ENABLED=0 يغلقها (404).
import { currentUser } from "./auth.js";
import { notifyUser } from "./push.js";
import { onReport } from "./msgreports.js";
import { cleanPoll, pollLine, pollsFor, vote, closePoll, dropPoll, membersOf, mentionsIn, atLine } from "./chatpoll.js";
import { bump, stopTyping, roomScope, claimMedia, purgeMessage, reactionsFor, pinFor, plain, headOf, forwardBody, norm, searchRows, split, MARK, FW, ATT, RE } from "./msgcore.js";

const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" }
});
const fail = (error, status) => json({ ok: false, error }, status);
const MOD = ["rep", "admin"];
const PERM_UNTIL = 253402300799000; // 31 كانون الأول 9999: الكتم الدائم (يبقى مكتوماً حتى يُرفع)
const RANK = { student: 0, uploader: 1, rep: 2, admin: 3 };
const rankOf = (role) => RANK[role] ?? 0;
const roleOf = async (env, id) => { const r = await env.DB.prepare("SELECT role FROM users WHERE id=?").bind(id).first(); return r ? r.role : null; };
const PAGE = 60, OLDER = 50, NEWER = 100;
const MAX_BODY = 1000;
const clean = (s, n) => String(s == null ? "" : s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f‎‏‪-‮]/g, "").trim().slice(0, n);
const ATT_TYPES = ["lecture", "announcement", "tomorrow", "week"];
/* مرفق منظّم (ملف محاضرة، تبليغ، جدول): نوع من قائمة ثابتة ورابط داخلي فقط */
function cleanAttach(a) {
  if (!a || typeof a !== "object" || !ATT_TYPES.includes(a.type)) return null;
  const href = clean(a.href, 200), title = clean(a.title, 120);
  if (!title || !/^(?!\/\/)[\w\-./?=&#%]+$/.test(href)) return null;
  return { type: a.type, title, sub: clean(a.sub, 300), href };
}
const plainOf = (body) => clean(plain(body), 80);
/* الكورس المسجَّل في حساب الطالب (ms.sem) أو null */
async function semesterOf(env, userId) {
  try {
    const r = await env.DB.prepare("SELECT v FROM user_data WHERE user_id = ? AND k = 'ms.sem'").bind(userId).first();
    const v = r ? JSON.parse(r.v) : null;
    return [1, 2, 3].includes(v) ? v : null;
  } catch { return null; }
}
/* الغرف المسموحة لهذا المستخدم: slugs مثل "s3" */
export async function allowedSlugs(env, user) {
  if (user.role === "admin") return ["s1", "s2", "s3"];
  if (user.role === "rep") { const sc = Number(user.scope); return [1, 2, 3].includes(sc) ? ["s" + sc] : []; }
  const sem = await semesterOf(env, user.id);
  return sem ? ["s" + sem] : [];
}
export const roomOk = async (env, user, roomId) => {
  const slugs = await allowedSlugs(env, user);
  if (!slugs.length) return false;
  const q = "SELECT 1 AS x FROM chat_rooms WHERE id=? AND slug IN (" + slugs.map(() => "?").join(",") + ")";
  return !!(await env.DB.prepare(q).bind(roomId, ...slugs).first());
};
const semOfRoom = async (env, roomId) => { const r = await env.DB.prepare("SELECT slug FROM chat_rooms WHERE id=?").bind(roomId).first(); return r ? Number(String(r.slug).slice(1)) : 0; };
/* حذف رسالة غرفة للجميع (من chat/delete ومن بلاغات الرسائل). msg: {room_id, body} */
export async function removeRoomMessage(env, id, msg, now) {
  await env.DB.prepare("INSERT INTO chat_message_archive(message_id,body,reason,created_at) SELECT id,body,'delete',? FROM chat_messages WHERE id=?").bind(now, id).run();
  await env.DB.prepare("UPDATE chat_messages SET deleted_at=? WHERE id=?").bind(now, id).run();
  const reported = await env.DB.prepare("SELECT 1 AS x FROM chat_reports WHERE message_id=? LIMIT 1").bind(id).first();
  if (split(msg.body).poll) await dropPoll(env, id);
  await purgeMessage(env, "room", id, roomScope(msg.room_id), msg.body, !!reported);
  await bump(env, roomScope(msg.room_id));
}
/* عدد الأعضاء الآخرين (النشطين) الذين قرؤوا الرسالة m: 0 = ✓ ، 1+ = ✓✓ */
const SEEN_SQL = "(SELECT COUNT(*) FROM chat_reads r JOIN users u ON u.id=r.user_id AND u.active=1 WHERE r.room_id=m.room_id AND r.user_id<>m.user_id AND r.last_read>=m.id)";
const idOf = (v) => (Number.isSafeInteger(Number(v)) && Number(v) > 0 ? Number(v) : null);
const shortName = (n) => String(n || "طالب").trim().split(/\s+/).slice(0, 2).join(" ");

export async function handleChat(req, env, opts = {}) {
  const url = new URL(req.url);
  const m = /^\/api\/chat\/(rooms|messages|send|report|delete|mute|read|seenby|edit|search|vote|closepoll|members|notices|notice-seen|sanctions)$/.exec(url.pathname.replace(/\/+$/, ""));
  if (!m) return null;
  if (env.CHAT_ENABLED === "0") return fail("not_found", 404);
  if (!env.DB) return fail("not_configured", 503);
  const op = m[1];
  const now = (opts.now || Date.now)();
  const user = await (opts.currentUser || currentUser)(req, env, now);
  if (!user) return fail("unauthorized", 401);
  const isMod = MOD.includes(user.role);

  if (op === "notices" && req.method === "GET") {
    // إشعارات الكتم التي لم يشاهدها الطالب بعد: تبقى حتى بعد انتهاء المدة
    const rows = (await env.DB.prepare("SELECT id, until_at, lifted_at, created_at FROM msg_sanctions WHERE user_id=? AND seen_at IS NULL ORDER BY id LIMIT 20").bind(user.id).all()).results || [];
    return json({ ok: true, items: rows.map((r) => ({ id: r.id, until: r.until_at, perm: r.until_at >= PERM_UNTIL, lifted: !!r.lifted_at, at: r.created_at })) });
  }
  if (op === "sanctions" && req.method === "GET") {
    // أرشيف كتم طالب (للمشرف وحده)
    if (!isMod) return fail("forbidden", 403);
    const target = idOf(url.searchParams.get("user_id"));
    if (!target) return fail("bad_request", 400);
    const rows = (await env.DB.prepare("SELECT s.id, s.until_at, s.lifted_at, s.seen_at, s.created_at, (SELECT name FROM users WHERE id=s.set_by) AS by_name FROM msg_sanctions s WHERE s.user_id=? ORDER BY s.id DESC LIMIT 30").bind(target).all()).results || [];
    return json({ ok: true, items: rows.map((r) => ({ id: r.id, until: r.until_at, perm: r.until_at >= PERM_UNTIL, lifted: !!r.lifted_at, seen: !!r.seen_at, at: r.created_at, by: r.by_name || "" })) });
  }
  if (op === "rooms" && req.method === "GET") {
    const slugs = await allowedSlugs(env, user);
    const rows = slugs.length ? (await env.DB.prepare("SELECT id, slug, name FROM chat_rooms WHERE slug IN (" + slugs.map(() => "?").join(",") + ") ORDER BY sort, id").bind(...slugs).all()).results || [] : [];
    /* عدد الأعضاء تحت اسم الغرفة (كتلغرام): الطلاب النشطون الذين اختاروا هذا الكورس. عدد فقط، بلا أسماء */
    for (const r of rows) {
      const sem = Number(String(r.slug).slice(1));
      try {
        const c = await env.DB.prepare("SELECT COUNT(*) AS n FROM user_data d JOIN users u ON u.id=d.user_id AND u.active=1 WHERE d.k='ms.sem' AND CAST(TRIM(d.v, '\"') AS INTEGER)=?").bind(sem).first();
        r.members = c ? c.n : 0;
      } catch { r.members = null; }
    }
    return json({ ok: true, items: rows, me: { id: user.id, mod: isMod }, needCourse: !slugs.length });
  }
  if (op === "messages" && req.method === "GET") {
    const room = idOf(url.searchParams.get("room"));
    if (!room) return fail("bad_request", 400);
    if (!(await roomOk(env, user, room))) return fail("forbidden", 403);
    const after = Number(url.searchParams.get("after")) || 0;
    const since = Number(url.searchParams.get("since")) || 0;
    const before = idOf(url.searchParams.get("before"));
    const COLS = "SELECT m.id, m.user_id, COALESCE(NULLIF(a.display_name, ''), m.user_name) AS user_name, m.body, m.created_at, CASE WHEN a.avatar IS NULL THEN 0 ELSE a.updated_at END AS av, " +
      "CASE WHEN m.user_id=? THEN " + SEEN_SQL + " ELSE NULL END AS seen, m.edited_at, u.role AS author_role " +
      "FROM chat_messages m LEFT JOIN user_avatars a ON a.user_id=m.user_id LEFT JOIN users u ON u.id=m.user_id WHERE m.room_id=? AND m.deleted_at IS NULL ";
    const shape = (rows) => rows.map((x) => {
      if (x.seen == null) delete x.seen;
      if (x.edited_at == null) delete x.edited_at;
      if (isMod && x.user_id !== user.id) x.can_mod = rankOf(x.author_role) < rankOf(user.role);
      delete x.author_role;
      return x;
    });
    if (before) { // رسائل أقدم عند التمرير للأعلى
      const upto = idOf(url.searchParams.get("upto")), max = upto ? 600 : OLDER; // upto: القفز إلى رسالة بعيدة دفعة واحدة
      const old = (await env.DB.prepare(COLS + "AND m.id<? AND m.id>=? ORDER BY m.id DESC LIMIT ?").bind(user.id, room, before, upto ? Math.max(upto - 15, 1) : 0, max + 1).all()).results || [];
      const items = shape(old.slice(0, max).reverse());
      const older = old.length > max || !!(upto && await env.DB.prepare("SELECT 1 AS x FROM chat_messages WHERE room_id=? AND id<? AND deleted_at IS NULL LIMIT 1").bind(room, items[0] ? items[0].id : before).first());
      const rx = items.length ? await reactionsFor(env, "room", "m.room_id=?", [room], user.id, items[0].id, before - 1) : {};
      const polls = items.length ? await pollsFor(env, room, user.id, items[0].id, before - 1) : {};
      return json({ ok: true, items, older, rx, polls });
    }
    let rows, older = false, more = false;
    if (after > 0) { // الجديد بالترتيب: لا قفز فوق رسائل إن وصل أكثر من صفحة بين استعلامين
      rows = (await env.DB.prepare(COLS + "AND m.id>? ORDER BY m.id ASC LIMIT ?").bind(user.id, room, after, NEWER + 1).all()).results || [];
      more = rows.length > NEWER; rows = rows.slice(0, NEWER);
    } else {
      rows = (await env.DB.prepare(COLS + "ORDER BY m.id DESC LIMIT ?").bind(user.id, room, PAGE + 1).all()).results || [];
      older = rows.length > PAGE; rows = rows.slice(0, PAGE).reverse();
    }
    shape(rows);
    /* المحذوفة منذ آخر استعلام: يزيلها العميل من الشاشة كأنها لم تكن */
    const gone = since ? ((await env.DB.prepare("SELECT id FROM chat_messages WHERE room_id=? AND id>? AND deleted_at>?  LIMIT 100")
      .bind(room, Math.max(after - 1000, 0), since).all()).results || []).map((x) => x.id) : [];
    /* المعدَّلة منذ آخر استعلام: يحدّث العميل نصها في مكانها */
    const edited = since ? ((await env.DB.prepare("SELECT id, body, edited_at FROM chat_messages WHERE room_id=? AND edited_at>? AND deleted_at IS NULL ORDER BY edited_at LIMIT 100")
      .bind(room, since).all()).results || []) : [];
    /* تحديث العلامات: رسائلي القديمة قد تصير ✓✓ بعد أن قرأها غيري (آخر 40 رسالة لي فقط) */
    const ticks = {};
    if (after > 0) {
      const mine = (await env.DB.prepare("SELECT m.id, " + SEEN_SQL + " AS seen FROM chat_messages m WHERE m.room_id=? AND m.user_id=? AND m.id<=? AND m.deleted_at IS NULL ORDER BY m.id DESC LIMIT 40")
        .bind(room, user.id, after).all()).results || [];
      mine.forEach((x) => { ticks[x.id] = x.seen; });
    }
    const rd = await env.DB.prepare("SELECT last_read FROM chat_reads WHERE room_id=? AND user_id=?").bind(room, user.id).first();
    const lastRead = rd ? rd.last_read : null;
    const unread = rd ? ((await env.DB.prepare("SELECT COUNT(*) AS n FROM chat_messages WHERE room_id=? AND id>? AND user_id<>? AND deleted_at IS NULL").bind(room, rd.last_read, user.id).first()) || {}).n || 0 : 0;
    /* التفاعلات لكل ما على شاشة العميل (from = أقدم رسالة عنده) والرسالة المثبتة */
    const rxFrom = Math.max(idOf(url.searchParams.get("from")) || (rows[0] ? rows[0].id : after), after - 2000, 1);
    const rx = await reactionsFor(env, "room", "m.room_id=?", [room], user.id, rxFrom, 9e15);
    const polls = await pollsFor(env, room, user.id, rxFrom, 9e15);
    const pin = await pinFor(env, "room", roomScope(room));
    return json({ ok: true, items: rows, older, more, gone, edited, ticks, lastRead, unread, rx, rxFrom, polls, pin: pin && { id: pin.id, t: plainOf(pin.body) }, now: Date.now() });
  }
  if (op === "search" && req.method === "GET") { // في آخر 2000 رسالة من الغرفة، الأحدث أولاً
    const room = idOf(url.searchParams.get("room")), q = norm(clean(url.searchParams.get("q"), 60));
    if (!room || q.length < 2) return fail("bad_request", 400);
    if (!(await roomOk(env, user, room))) return fail("forbidden", 403);
    const rows = (await env.DB.prepare("SELECT id, user_id AS by, user_name AS n, body, created_at FROM chat_messages WHERE room_id=? AND deleted_at IS NULL ORDER BY id DESC LIMIT 2000").bind(room).all()).results || [];
    return json({ ok: true, items: searchRows(rows, q) });
  }
  if (op === "members" && req.method === "GET") { // لقائمة «@»: أسماء ظاهرة وصور فقط
    const room = idOf(url.searchParams.get("room"));
    if (!room) return fail("bad_request", 400);
    if (!(await roomOk(env, user, room))) return fail("forbidden", 403);
    return json({ ok: true, items: (await membersOf(env, await semOfRoom(env, room), shortName)).filter((x) => x.id !== user.id) });
  }
  if (op === "seenby" && req.method === "GET") {
    /* من قرأ رسالتي: لصاحب الرسالة وللمشرف فقط؛ الاسم الظاهر وعلامة الصورة، بلا بريد ولا أرقام */
    const id = idOf(url.searchParams.get("message_id"));
    if (!id) return fail("bad_request", 400);
    const msg = await env.DB.prepare("SELECT user_id, room_id, deleted_at FROM chat_messages WHERE id=?").bind(id).first();
    if (!msg || msg.deleted_at) return fail("not_found", 404);
    if (!(await roomOk(env, user, msg.room_id))) return fail("forbidden", 403);
    if (msg.user_id !== user.id && user.role !== "admin") return fail("forbidden", 403);
    const rows = (await env.DB.prepare(
      "SELECT u.id, COALESCE(NULLIF(a.display_name, ''), u.name) AS name, CASE WHEN a.avatar IS NULL THEN 0 ELSE a.updated_at END AS av " +
      "FROM chat_reads r JOIN users u ON u.id=r.user_id AND u.active=1 LEFT JOIN user_avatars a ON a.user_id=u.id " +
      "WHERE r.room_id=? AND r.user_id<>? AND r.last_read>=? ORDER BY r.updated_at DESC LIMIT 100"
    ).bind(msg.room_id, msg.user_id, id).all()).results || [];
    return json({ ok: true, items: rows.map((x) => ({ id: x.id, name: shortName(x.name), av: x.av })), total: rows.length });
  }
  if (req.method !== "POST") return fail("not_found", 404);
  const origin = req.headers.get("origin");
  if (origin && origin !== url.origin) return fail("forbidden", 403);
  let b = null;
  try { b = await req.json(); } catch { /* فارغ */ }
  if (!b) return fail("bad_request", 400);

  try {
    if (op === "send") {
      const room = idOf(b.room);
      const media = b.media || b.photo, fwd = b.forward;
      let body = clean(b.body, MAX_BODY);
      if (MARK.test(body) || (fwd && (body || media || b.attach || b.reply_to))) return fail("bad_request", 400);
      const poll = b.poll ? cleanPoll(b.poll) : null;
      if (b.poll && (!poll || body || media || fwd || b.attach || b.reply_to)) return fail("bad_request", 400);
      if (poll) body = pollLine(poll);
      const att = b.attach ? cleanAttach(b.attach) : null;
      if ((b.attach && !att) || (att && media)) return fail("bad_request", 400);
      if ((media || fwd) && body === "") body = "\u200b"; // بلا نص: يُستبدل أدناه بسطر الملف
      if (att) body = ATT + JSON.stringify(att) + (body ? "\n" + body : "");
      let replyTo = null;
      if (b.reply_to) {
        const rid = idOf(b.reply_to);
        const src = rid && await env.DB.prepare("SELECT id, user_id, user_name, body FROM chat_messages WHERE id=? AND room_id=? AND deleted_at IS NULL").bind(rid, room).first();
        if (!src) return fail("bad_request", 400);
        replyTo = src.user_id;
        body = RE + JSON.stringify({ id: src.id, n: src.user_name, t: plainOf(src.body) }) + "\n" + body;
      }
      if (!room || !body || (b.reply_to && !clean(b.body, 1) && !att && !media)) return fail("bad_request", 400);
      if (!(await roomOk(env, user, room))) return fail("forbidden", 403);
      const mute = await env.DB.prepare("SELECT until_at FROM chat_mutes WHERE user_id=?").bind(user.id).first();
      if (mute && mute.until_at > now) return fail("muted", 403);
      const recent = await env.DB.prepare("SELECT created_at FROM chat_messages WHERE user_id=? ORDER BY id DESC LIMIT 1").bind(user.id).first();
      if (recent && now - recent.created_at < 1200) return fail("slow_down", 429);
      const hourly = await env.DB.prepare("SELECT COUNT(*) AS n FROM chat_messages WHERE user_id=? AND created_at>?").bind(user.id, now - 3600000).first();
      if (hourly && hourly.n >= 120) return fail("slow_down", 429);
      if (poll) {
        const day = await env.DB.prepare("SELECT COUNT(*) AS n FROM chat_messages WHERE user_id=? AND created_at>? AND substr(body,1,8)='[[poll]]'").bind(user.id, now - 86400000).first();
        if (day.n >= 10) return fail("poll_limit", 429);
      }
      if (fwd) {
        const f = await forwardBody(env, user, fwd, { kind: "room", ref: room }, roomOk, url.origin, now);
        if (f.error) return fail(f.error, f.status);
        body = f.body;
      }
      if (media) { // الصورة أو الصوت يُربط بالغرفة بعد كل الفحوص؛ سطرها بعد سطر الرد وقبل النص
        const line = await claimMedia(env, media, user.id, "room", room);
        if (!line) return fail("bad_request", 400);
        const cut = body.startsWith(RE) ? body.indexOf("\n") + 1 : 0, text = body.slice(cut);
        body = body.slice(0, cut) + line + (text === "\u200b" ? "" : "\n" + text);
      }
      const at = poll || fwd ? [] : await mentionsIn(env, await semOfRoom(env, room), clean(b.body, MAX_BODY), b.mentions, user.id, shortName);
      if (at.length) body = atLine(at) + "\n" + body;
      const r = await env.DB.prepare("INSERT INTO chat_messages(room_id,user_id,user_name,body,created_at) VALUES(?,?,?,?,?)")
        .bind(room, user.id, shortName(user.name), body, now).run();
      await stopTyping(env, roomScope(room), user.id);
      await bump(env, roomScope(room));
      if (replyTo && replyTo !== user.id) { // إشعار لصاحب الرسالة المردود عليها فقط
        const task = notifyUser(env, replyTo, { title: "رد على رسالتك · " + shortName(user.name), body: plainOf(body).slice(0, 120), url: "chat.html", tag: "chat-reply" }).catch(() => null);
        if (opts.waitUntil) opts.waitUntil(task); else await task;
      }
      for (const [uid] of at) { // المشار إليهم: إشعار لكل واحد، إلا صاحب الرد (وصله إشعاره) ومن حظر المرسل
        if (uid === replyTo) continue;
        const no = await env.DB.prepare("SELECT 1 AS x FROM dm_blocks WHERE blocker_id=? AND blocked_id=?").bind(uid, user.id).first().catch(() => null);
        if (no) continue;
        const task = notifyUser(env, uid, { title: "أشار إليك " + shortName(user.name) + " في دردشة الكورس", body: plainOf(body).slice(0, 120), url: "chat.html", tag: "chat-mention" }).catch(() => null);
        if (opts.waitUntil) opts.waitUntil(task); else await task;
      }
      return json({ ok: true, item: { id: Number(r.meta.last_row_id), user_id: user.id, user_name: shortName(user.name), body, created_at: now, deleted_at: null, seen: 0 } }, 201);
    }
    if (op === "edit") {
      /* صاحب الرسالة فقط، خلال 48 ساعة، والنص الجديد غير فارغ. سطور الرد والمرفق تبقى كما هي */
      const id = idOf(b.message_id), text = clean(b.body, MAX_BODY);
      if (!id || !text || MARK.test(text)) return fail("bad_request", 400);
      const msg = await env.DB.prepare("SELECT user_id, room_id, body, created_at, deleted_at FROM chat_messages WHERE id=?").bind(id).first();
      if (!msg || msg.deleted_at) return fail("not_found", 404);
      if (!(await roomOk(env, user, msg.room_id))) return fail("forbidden", 403);
      if (msg.user_id !== user.id || now - msg.created_at > 48 * 3600000 || headOf(msg.body).includes(FW) || split(msg.body).poll) return fail("forbidden", 403);
      const mute = await env.DB.prepare("SELECT until_at FROM chat_mutes WHERE user_id=?").bind(user.id).first();
      if (mute && mute.until_at > now) return fail("muted", 403);
      const body = headOf(msg.body) + text;
      if (body === msg.body) return json({ ok: true, item: { id, body, edited_at: null } });
      await env.DB.prepare("UPDATE chat_messages SET body=?, edited_at=? WHERE id=?").bind(body, now, id).run();
      await bump(env, roomScope(msg.room_id));
      return json({ ok: true, item: { id, body, edited_at: now } });
    }
    if (op === "vote" || op === "closepoll") {
      const id = idOf(b.message_id);
      if (!id) return fail("bad_request", 400);
      const msg = await env.DB.prepare("SELECT user_id, room_id, body, deleted_at FROM chat_messages WHERE id=?").bind(id).first();
      if (!msg || msg.deleted_at || !split(msg.body).poll || !(await roomOk(env, user, msg.room_id))) return fail("not_found", 404);
      if (op === "vote") {
        const bad = await vote(env, id, msg.body, user.id, b.opts, now);
        if (bad) return fail(bad, bad === "bad_request" ? 400 : bad === "slow_down" ? 429 : 409);
      } else { // ينهيه صاحبه، أو مشرف الغرفة لمن دوره أدنى
        if (msg.user_id !== user.id && (!isMod || rankOf(await roleOf(env, msg.user_id)) >= rankOf(user.role))) return fail("forbidden", 403);
        await closePoll(env, id, now);
      }
      await bump(env, roomScope(msg.room_id));
      return json({ ok: true, poll: (await pollsFor(env, msg.room_id, user.id, id, id))[id] || null });
    }
    if (op === "read") {
      /* آخر رسالة ظهرت فعلاً على شاشة العضو: تتحرك للأمام فقط ولا تتجاوز آخر رقم في الغرفة */
      const room = idOf(b.room), upTo = idOf(b.upTo);
      if (!room || !upTo) return fail("bad_request", 400);
      if (!(await roomOk(env, user, room))) return fail("forbidden", 403);
      const cur = await env.DB.prepare("SELECT last_read, updated_at FROM chat_reads WHERE room_id=? AND user_id=?").bind(room, user.id).first();
      const top = await env.DB.prepare("SELECT MAX(id) AS n FROM chat_messages WHERE room_id=?").bind(room).first();
      const up = Math.min(upTo, (top && top.n) || 0);
      if (up <= (cur ? cur.last_read : 0)) return json({ ok: true, lastRead: cur ? cur.last_read : 0, moved: false });
      if (cur && cur.updated_at && now - cur.updated_at < 400) return fail("slow_down", 429);
      await env.DB.prepare("INSERT INTO chat_reads(room_id,user_id,last_read,updated_at) VALUES(?,?,?,?) ON CONFLICT(room_id,user_id) DO UPDATE SET last_read=MAX(last_read, excluded.last_read), updated_at=excluded.updated_at")
        .bind(room, user.id, up, now).run();
      return json({ ok: true, lastRead: up, moved: true });
    }
    if (op === "report") {
      const id = idOf(b.message_id), reason = clean(b.reason, 300);
      if (!id || !reason) return fail("bad_request", 400);
      const rm = await env.DB.prepare("SELECT room_id, deleted_at FROM chat_messages WHERE id=?").bind(id).first();
      if (rm && rm.deleted_at) return fail("not_found", 404);
      if (!rm || !(await roomOk(env, user, rm.room_id))) return fail("forbidden", 403);
      const rc = await env.DB.prepare("SELECT COUNT(*) AS n FROM chat_reports WHERE reporter_id=? AND created_at>?").bind(user.id, now - 86400000).first();
      if (rc && rc.n >= 20) return fail("slow_down", 429);
      const had = await env.DB.prepare("SELECT 1 AS x FROM chat_reports WHERE message_id=? AND reporter_id=?").bind(id, user.id).first();
      await env.DB.prepare("INSERT OR IGNORE INTO chat_reports(message_id,reporter_id,reason,created_at) VALUES(?,?,?,?)").bind(id, user.id, reason, now).run();
      if (!had) await onReport(env, "room", id, opts);
      return json({ ok: true });
    }
    const id = idOf(b.message_id);
    if (op === "delete") {
      if (!id) return fail("bad_request", 400);
      const msg = await env.DB.prepare("SELECT user_id, created_at, deleted_at, room_id, body FROM chat_messages WHERE id=?").bind(id).first();
      if (!msg || msg.deleted_at) return fail("not_found", 404);
      if (!(await roomOk(env, user, msg.room_id))) return fail("forbidden", 403);
      if (msg.user_id === user.id) { if (!isMod && now - msg.created_at > 15 * 60 * 1000) return fail("forbidden", 403); }
      else if (!isMod || rankOf(await roleOf(env, msg.user_id)) >= rankOf(user.role)) return fail("forbidden", 403); // لا يحذف الممثل رسالة المشرف
      await removeRoomMessage(env, id, msg, now);
      return json({ ok: true });
    }
    if (op === "notice-seen") {
      const id = idOf(b.id);
      if (!id) return fail("bad_request", 400);
      await env.DB.prepare("UPDATE msg_sanctions SET seen_at=? WHERE id=? AND user_id=? AND seen_at IS NULL").bind(now, id, user.id).run();
      return json({ ok: true });
    }
    if (op === "mute") {
      if (!isMod) return fail("forbidden", 403);
      const target = idOf(b.user_id), perm = b.permanent === true, mins = perm ? 0 : Math.min(Math.max(Number(b.minutes) || 0, 0), 60 * 24 * 365);
      if (!target || target === user.id) return fail("bad_request", 400);
      if (rankOf(await roleOf(env, target)) >= rankOf(user.role)) return fail("forbidden", 403); // الممثل لا يكتم ممثلاً ولا مشرفاً
      if (user.role !== "admin") { // الممثل يكتم طلاب كورسه فقط
        const ts = await semesterOf(env, target);
        if (ts === null || "s" + ts !== (await allowedSlugs(env, user))[0]) return fail("forbidden", 403);
      }
      // أي كتم أو رفع يُغلق الكتم السابق في الأرشيف (يبقى مسجّلاً مع توقيته)
      await env.DB.prepare("UPDATE msg_sanctions SET lifted_at=? WHERE user_id=? AND lifted_at IS NULL AND until_at>?").bind(now, target, now).run();
      if (!mins && !perm) await env.DB.prepare("DELETE FROM chat_mutes WHERE user_id=?").bind(target).run();
      else {
        const until = perm ? PERM_UNTIL : now + mins * 60000;
        await env.DB.prepare("INSERT OR REPLACE INTO chat_mutes(user_id,until_at,set_by) VALUES(?,?,?)").bind(target, until, user.id).run();
        await env.DB.prepare("INSERT INTO msg_sanctions(user_id,kind,until_at,set_by,created_at) VALUES(?,?,?,?,?)").bind(target, "mute", until, user.id, now).run();
      }
      return json({ ok: true });
    }
  } catch (e) {
    console.error("chat", String(e && e.message).slice(0, 200));
    return fail("server", 500);
  }
  return fail("not_found", 404);
}
