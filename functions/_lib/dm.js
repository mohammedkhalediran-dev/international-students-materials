// functions/_lib/dm.js — الرسائل الخاصة بين الحسابات (طالب ↔ طالب أو مشرف أو ممثل).
//   GET  /api/dm/threads            محادثاتي (الأحدث أولاً) مع unread وlastMine/lastSeen (علامتا ✓/✓✓)
//   GET  /api/dm/messages?peer=ID&after=ID&since=T   رسائل محادثة (+ gone: المحذوفة منذ since)
//   GET  /api/dm/people?q=&offset=&limit=&sem=   دليل الطلاب (بلا q، مرتب بالاسم) أو بحث (حرفان فأكثر)
//   GET  /api/dm/staff              المشرفون والممثلون
//   GET  /api/dm/reports            (مشرف) بلاغات الرسائل الخاصة
//   POST /api/dm/send {peer, body, reply_to?} · edit {message_id, body} (صاحبها خلال 48 ساعة) · read {peer, upto?} (للأمام فقط) · delete {message_id} · block/unblock {peer} · report {message_id, reason}
// الرد (2026-12-21): سطر أول [[re]]{"id","n","t"} في body كالدردشة، والمردود عليها من المحادثة نفسها وغير محذوفة. messages تعيد edited (المعدَّلة منذ since).
// الخصوصية: لا يقرأ أحد محادثة غير محادثته. المشرف يرى نص الرسالة فقط إن أبلغ عنها أحد طرفيها.
import { usernameIds, usernamesOf } from "./username.js";
import { currentUser } from "./auth.js";
import { notifyUser } from "./push.js";
import { roomOk } from "./chat.js";
import { onReport } from "./msgreports.js";
import { bump, stopTyping, dmScope, userScope, pairRef, claimMedia, purgeMessage, reactionsFor, pinFor, plain, headOf, forwardBody, norm, searchRows, MARK, FW, RE, isQuiet } from "./msgcore.js";

const json = (o, status = 200, extra = {}) => new Response(JSON.stringify(o), {
  status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...extra }
});
const fail = (error, status) => json({ ok: false, error }, status);
const MAX_BODY = 1000;
const clean = (s, n) => String(s == null ? "" : s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f‎‏‪-‮]/g, "").trim().slice(0, n);
const idOf = (v) => (Number.isSafeInteger(Number(v)) && Number(v) > 0 ? Number(v) : null);
const pair = (x, y) => (x < y ? [x, y] : [y, x]);
const short = (n) => String(n || "طالب").trim().split(/\s+/).slice(0, 2).join(" ");
/* اسم العرض: الاسم الظاهر إن وُجد وإلا أول كلمتين من اسم حساب Google */
const NAME = "COALESCE(NULLIF(av.display_name, ''), u.name)";
const PERSON = `u.id AS id, ${NAME} AS name, u.role AS role, CASE WHEN av.avatar IS NULL THEN 0 ELSE av.updated_at END AS av`;
const person = (r) => r && ({ id: r.id, name: short(r.name), role: r.role, av: r.av || 0 });
/* كورس الحساب من ms.sem (قيمة JSON مثل 3 أو "3") أو NULL */
const SEM = "(SELECT CASE WHEN CAST(TRIM(d.v, '\"') AS INTEGER) BETWEEN 1 AND 3 THEN CAST(TRIM(d.v, '\"') AS INTEGER) END FROM user_data d WHERE d.user_id=u.id AND d.k='ms.sem')";
const entry = (r) => ({ ...person(r), hasAvatar: !!r.av, sem: r.sem || null });

/* حذف رسالة خاصة عند الطرفين (من dm/delete ومن بلاغات الرسائل). msg: {a_id, b_id, body} */
export async function removeDm(env, id, msg, now) {
  const db = env.DB;
  await db.prepare("UPDATE dm_messages SET deleted_at=? WHERE id=?").bind(now, id).run();
  // معاينة القائمة: إن كانت آخر رسالة فتحلّ محلها السابقة
  const th = await db.prepare("SELECT last_id FROM dm_threads WHERE a_id=? AND b_id=?").bind(msg.a_id, msg.b_id).first();
  if (th && th.last_id === id) {
    const prev = await db.prepare("SELECT id, sender_id, body, created_at FROM dm_messages WHERE a_id=? AND b_id=? AND deleted_at IS NULL ORDER BY id DESC LIMIT 1").bind(msg.a_id, msg.b_id).first();
    if (prev) await db.prepare("UPDATE dm_threads SET last_id=?, last_at=?, last_sender=?, last_body=? WHERE a_id=? AND b_id=?").bind(prev.id, prev.created_at, prev.sender_id, plain(prev.body).slice(0, 80), msg.a_id, msg.b_id).run();
    else await db.prepare("DELETE FROM dm_threads WHERE a_id=? AND b_id=?").bind(msg.a_id, msg.b_id).run();
  }
  const reported = await db.prepare("SELECT 1 AS x FROM dm_reports WHERE message_id=? LIMIT 1").bind(id).first();
  await purgeMessage(env, "dm", id, dmScope(msg.a_id, msg.b_id), msg.body, !!reported);
  await bump(env, dmScope(msg.a_id, msg.b_id), userScope(msg.a_id), userScope(msg.b_id));
}
/* تفضيلاتي لمحادثة: {pin, cleared}. بلا الجدول: لا شيء */
const prefOf = async (db, me, peer) => { try { return (await db.prepare("SELECT pin, cleared FROM dm_prefs WHERE user_id=? AND peer_id=?").bind(me, peer).first()) || { pin: 0, cleared: 0 }; } catch { return { pin: 0, cleared: 0 }; } };

export async function handleDm(req, env, opts = {}) {
  const url = new URL(req.url);
  const m = /^\/api\/dm\/(threads|messages|send|read|people|staff|block|unblock|report|delete|reports|edit|search|quiet|pin|clear)$/.exec(url.pathname.replace(/\/+$/, ""));
  if (!m) return null;
  if (env.DM_ENABLED === "0") return fail("not_found", 404);
  if (!env.DB) return fail("not_configured", 503);
  const op = m[1];
  const now = (opts.now || Date.now)();
  const me = await (opts.currentUser || currentUser)(req, env, now);
  if (!me) return fail("unauthorized", 401);
  const db = env.DB;
  const getUser = (id) => db.prepare(`SELECT ${PERSON}, u.active AS active FROM users u LEFT JOIN user_avatars av ON av.user_id=u.id WHERE u.id=?`).bind(id).first();

  try {
    if (req.method === "GET") {
      if (op === "threads") {
        const rows = (await db.prepare(
          `SELECT t.a_id, t.b_id, t.last_id, t.last_at, t.last_sender, t.last_body,
                  COALESCE((SELECT last_read FROM dm_reads r2 WHERE r2.peer_id=?1 AND r2.user_id=CASE WHEN t.a_id=?1 THEN t.b_id ELSE t.a_id END),0) AS peer_read,
                  (SELECT COUNT(*) FROM dm_messages d WHERE d.a_id=t.a_id AND d.b_id=t.b_id AND d.sender_id!=?1 AND d.deleted_at IS NULL
                     AND d.id>COALESCE((SELECT last_read FROM dm_reads r WHERE r.user_id=?1 AND r.peer_id=CASE WHEN t.a_id=?1 THEN t.b_id ELSE t.a_id END),0)) AS unread
           FROM dm_threads t WHERE t.a_id=?1 OR t.b_id=?1 ORDER BY t.last_at DESC LIMIT 100`
        ).bind(me.id).all()).results || [];
        const all = async (sql, ...a) => { try { return (await db.prepare(sql).bind(...a).all()).results || []; } catch { return []; } }; // جدول غير مطبَّق ← فارغ
        const prefs = new Map((await all("SELECT peer_id, pin, cleared FROM dm_prefs WHERE user_id=?", me.id)).map((x) => [x.peer_id, x]));
        const quiet = new Set((await all("SELECT scope FROM msg_quiet WHERE user_id=? AND scope LIKE 'dm:%'", me.id)).map((x) => x.scope));
        const peerOf = (t) => (t.a_id === me.id ? t.b_id : t.a_id);
        const live = rows.filter((t) => t.last_id > ((prefs.get(peerOf(t)) || {}).cleared || 0)); // المحذوفة من عندي تعود مع أول رسالة جديدة
        for (const t of live) { // عادت بعد حذفها من عندي: لا تُحسب رسائلها القديمة
          const c = (prefs.get(peerOf(t)) || {}).cleared || 0;
          if (c && t.unread) t.unread = (await db.prepare("SELECT COUNT(*) AS n FROM dm_messages d WHERE a_id=?1 AND b_id=?2 AND sender_id<>?3 AND deleted_at IS NULL AND id>MAX(?4, COALESCE((SELECT last_read FROM dm_reads WHERE user_id=?3 AND peer_id=?5),0))").bind(t.a_id, t.b_id, me.id, c, peerOf(t)).first()).n;
        }
        const ids = live.map(peerOf).filter(Number.isSafeInteger); // استعلام واحد لكل الأشخاص (حد استعلامات الخطة المجانية)
        const people = new Map(ids.length ? ((await db.prepare(`SELECT ${PERSON} FROM users u LEFT JOIN user_avatars av ON av.user_id=u.id WHERE u.id IN (${ids.join(",")})`).all()).results || []).map((p) => [p.id, p]) : []);
        const out = [];
        for (const t of live) {
          const pid = peerOf(t), p = people.get(pid), mine = t.last_sender === me.id;
          if (p) out.push({ peer: person(p), last: { id: t.last_id, body: t.last_body, at: t.last_at, mine }, lastMine: mine, lastSeen: mine && (t.peer_read || 0) >= t.last_id, unread: t.unread || 0, pin: (prefs.get(pid) || {}).pin || 0, quiet: quiet.has(dmScope(me.id, pid)) });
        }
        out.sort((x, y) => y.pin - x.pin || y.last.at - x.last.at);
        return json({ ok: true, items: out, me: { id: me.id, mod: me.role === "admin" } });
      }
      if (op === "messages") {
        const peer = idOf(url.searchParams.get("peer"));
        if (!peer || peer === me.id) return fail("bad_request", 400);
        const [a, b] = pair(me.id, peer);
        const after = Number(url.searchParams.get("after")) || 0, since = Number(url.searchParams.get("since")) || 0;
        const before = idOf(url.searchParams.get("before"));
        const { pin: top, cleared } = await prefOf(db, me.id, peer);
        if (before) { // رسائل أقدم عند التمرير للأعلى
          const upto = idOf(url.searchParams.get("upto")), max = upto ? 600 : 50; // upto: القفز إلى رسالة بعيدة دفعة واحدة
          const old = (await db.prepare("SELECT id, sender_id, body, created_at, edited_at FROM dm_messages WHERE a_id=? AND b_id=? AND id<? AND id>=? AND deleted_at IS NULL ORDER BY id DESC LIMIT ?").bind(a, b, before, Math.max(upto ? upto - 15 : 0, cleared + 1), max + 1).all()).results || [];
          const page = old.slice(0, max).reverse();
          const older = old.length > max || !!(upto && await db.prepare("SELECT 1 AS x FROM dm_messages WHERE a_id=? AND b_id=? AND id<? AND id>? AND deleted_at IS NULL LIMIT 1").bind(a, b, page[0] ? page[0].id : before, cleared).first());
          for (const y of page) if (y.edited_at == null) delete y.edited_at;
          return json({ ok: true, items: page, older, rx: page.length ? await reactionsFor(env, "dm", "m.a_id=? AND m.b_id=?", [a, b], me.id, page[0].id, before - 1) : {} });
        }
        const items = ((await db.prepare("SELECT id, sender_id, body, created_at, edited_at FROM dm_messages WHERE a_id=? AND b_id=? AND id>? AND deleted_at IS NULL ORDER BY id DESC LIMIT 60").bind(a, b, Math.max(after, cleared)).all()).results || []).reverse();
        // قراءة الطرفين (استعلام واحد، بلا كتابة): peerRead = ما رآه الطرف الآخر، myRead = ما رأيتُه
        const rd = (await db.prepare("SELECT user_id, last_read FROM dm_reads WHERE (user_id=?1 AND peer_id=?2) OR (user_id=?2 AND peer_id=?1)").bind(me.id, peer).all()).results || [];
        let myRead = 0, peerRead = 0;
        for (const x of rd) { if (x.user_id === me.id) myRead = x.last_read || 0; else peerRead = x.last_read || 0; }
        const unreadRow = await db.prepare("SELECT COUNT(*) AS n FROM dm_messages WHERE a_id=? AND b_id=? AND sender_id!=? AND deleted_at IS NULL AND id>?").bind(a, b, me.id, Math.max(myRead, cleared)).first();
        const gone = since ? ((await db.prepare("SELECT id FROM dm_messages WHERE a_id=? AND b_id=? AND id>? AND deleted_at>? LIMIT 100").bind(a, b, Math.max(after - 1000, 0), since).all()).results || []).map((x) => x.id) : [];
        const edited = since ? ((await db.prepare("SELECT id, body, edited_at FROM dm_messages WHERE a_id=? AND b_id=? AND edited_at>? AND deleted_at IS NULL ORDER BY edited_at LIMIT 100").bind(a, b, since).all()).results || []) : [];
        const p = await getUser(peer);
        if (!p) return fail("not_found", 404);
        const blocked = !!(await db.prepare("SELECT 1 AS x FROM dm_blocks WHERE blocker_id=? AND blocked_id=?").bind(me.id, peer).first());
        const out = items.map((x) => { const y = x.sender_id === me.id ? { ...x, seen: peerRead >= x.id } : { ...x }; if (y.edited_at == null) delete y.edited_at; return y; });
        const rxFrom = Math.max(idOf(url.searchParams.get("from")) || (out[0] ? out[0].id : after), after - 2000, 1);
        const rx = await reactionsFor(env, "dm", "m.a_id=? AND m.b_id=?", [a, b], me.id, rxFrom, 9e15);
        const pin = await pinFor(env, "dm", dmScope(me.id, peer));
        return json({ ok: true, older: !after && items.length === 60, rx, rxFrom, pinned: !!top, pin: pin && pin.id > cleared && { id: pin.id, t: clean(plain(pin.body).replace(/\s+/g, " "), 80) }, items: out, gone, edited, now: Date.now(), peer: person(p), blocked, quiet: await isQuiet(env, me.id, dmScope(me.id, peer)), me: me.id, peerRead, myRead, unread: (unreadRow && unreadRow.n) || 0 });
      }
      if (op === "search") { // داخل محادثتي مع peer فقط، في آخر 2000 رسالة
        const peer = idOf(url.searchParams.get("peer")), q = norm(clean(url.searchParams.get("q"), 60));
        if (!peer || peer === me.id || q.length < 2) return fail("bad_request", 400);
        const rows = (await db.prepare("SELECT id, sender_id AS by, body, created_at FROM dm_messages WHERE a_id=? AND b_id=? AND id>? AND deleted_at IS NULL ORDER BY id DESC LIMIT 2000").bind(...pair(me.id, peer), (await prefOf(db, me.id, peer)).cleared).all()).results || [];
        return json({ ok: true, items: searchRows(rows, q) });
      }
      if (op === "staff") {
        const rows = (await db.prepare(`SELECT ${PERSON} FROM users u LEFT JOIN user_avatars av ON av.user_id=u.id WHERE u.active=1 AND u.role IN ('admin','rep') AND u.id!=? ORDER BY CASE u.role WHEN 'admin' THEN 0 ELSE 1 END, u.id LIMIT 30`).bind(me.id).all()).results || [];
        return json({ ok: true, items: rows.map(person) });
      }
      if (op === "people") {
        // دليل الطلاب: بلا q ← قائمة مرتبة بالاسم مع ترقيم (offset/limit)؛ مع q (حرفان فأكثر) ← بحث.
        // ?sem=1..3 يصفّي بكورس الحساب. لا بريد ولا google_sub. المحظورون في الاتجاهين لا يظهرون.
        const raw = clean(url.searchParams.get("q"), 40).replace(/[%_\\]/g, "");
        if (raw.length === 1) return json({ ok: true, items: [], more: false });
        const search = raw.length >= 2;
        const limit = Math.min(Math.max(parseInt(url.searchParams.get("limit"), 10) || (search ? 20 : 50), 1), 100);
        const offset = Math.min(Math.max(parseInt(url.searchParams.get("offset"), 10) || 0, 0), 100000);
        const semQ = Number(url.searchParams.get("sem"));
        const sem = [1, 2, 3].includes(semQ) ? semQ : null;
        const where = ["u.active=1", "u.id!=?1",
          "NOT EXISTS (SELECT 1 FROM dm_blocks k WHERE (k.blocker_id=?1 AND k.blocked_id=u.id) OR (k.blocker_id=u.id AND k.blocked_id=?1))"];
        const args = [me.id];
        if (search) {
          args.push("%" + raw + "%");
          const ids = (await usernameIds(env, url.searchParams.get("q"))).filter(Number.isSafeInteger); // والبحث باسم المستخدم @
          where.push(`(u.name LIKE ?${args.length} OR av.display_name LIKE ?${args.length}${ids.length ? ` OR u.id IN (${ids.join(",")})` : ""})`);
        }
        if (sem) { args.push(sem); where.push(`${SEM} = ?${args.length}`); }
        args.push(limit + 1, offset);
        const rows = (await db.prepare(
          `SELECT ${PERSON}, ${SEM} AS sem FROM users u LEFT JOIN user_avatars av ON av.user_id=u.id
           WHERE ${where.join(" AND ")} ORDER BY ${NAME} COLLATE NOCASE, u.id LIMIT ?${args.length - 1} OFFSET ?${args.length}`
        ).bind(...args).all()).results || [];
        const more = rows.length > limit;
        const handles = await usernamesOf(env, rows.slice(0, limit).map((r) => r.id));
        const mine = await db.prepare(`SELECT ${SEM} AS sem FROM users u WHERE u.id=?`).bind(me.id).first();
        return json({ ok: true, items: rows.slice(0, limit).map((r) => ({ ...entry(r), username: handles[r.id] || "" })), more, next: offset + Math.min(rows.length, limit), me: { sem: (mine && mine.sem) || null } });
      }
      if (op === "reports") {
        if (me.role !== "admin") return fail("forbidden", 403);
        const rows = (await db.prepare("SELECT r.id, r.body, r.reason, r.created_at, r.sender_id, r.reporter_id, su.name AS sender_name, ru.name AS reporter_name FROM dm_reports r LEFT JOIN users su ON su.id=r.sender_id LEFT JOIN users ru ON ru.id=r.reporter_id ORDER BY r.id DESC LIMIT 50").all()).results || [];
        return json({ ok: true, items: rows.map((r) => ({ ...r, sender_name: short(r.sender_name), reporter_name: short(r.reporter_name) })) });
      }
      return fail("not_found", 404);
    }

    if (req.method !== "POST") return fail("not_found", 404);
    const origin = req.headers.get("origin");
    if (origin && origin !== url.origin) return fail("forbidden", 403);
    let b = null;
    try { b = await req.json(); } catch { /* فارغ */ }
    if (!b) return fail("bad_request", 400);

    if (op === "send") {
      const peer = idOf(b.peer);
      let body = clean(b.body, MAX_BODY);
      const media = b.media || b.photo, fwd = b.forward;
      if (!peer || peer === me.id || (!body && !media && !fwd) || MARK.test(body) || (fwd && (body || media || b.reply_to))) return fail("bad_request", 400);
      const p = await getUser(peer);
      if (!p || !p.active) return fail("not_found", 404);
      const mute = await db.prepare("SELECT until_at FROM chat_mutes WHERE user_id=?").bind(me.id).first();
      if (mute && mute.until_at > now) return fail("muted", 403);
      const iBlocked = await db.prepare("SELECT 1 AS x FROM dm_blocks WHERE blocker_id=? AND blocked_id=?").bind(me.id, peer).first();
      if (iBlocked) return fail("you_blocked", 403);
      const theyBlocked = await db.prepare("SELECT 1 AS x FROM dm_blocks WHERE blocker_id=? AND blocked_id=?").bind(peer, me.id).first();
      if (theyBlocked) return fail("cant_message", 403);
      const recent = await db.prepare("SELECT created_at FROM dm_messages WHERE sender_id=? ORDER BY id DESC LIMIT 1").bind(me.id).first();
      if (recent && now - recent.created_at < 1200) return fail("slow_down", 429);
      const hourly = await db.prepare("SELECT COUNT(*) AS n FROM dm_messages WHERE sender_id=? AND created_at>?").bind(me.id, now - 3600000).first();
      if (hourly && hourly.n >= 60) return fail("slow_down", 429);
      const [a, c] = pair(me.id, peer);
      let head = "";
      if (b.reply_to) { // الرد: الرسالة الأصلية من هذه المحادثة نفسها وغير محذوفة
        const rid = idOf(b.reply_to);
        const src = rid && await db.prepare("SELECT d.id, d.sender_id, d.body, " + NAME + " AS name FROM dm_messages d JOIN users u ON u.id=d.sender_id LEFT JOIN user_avatars av ON av.user_id=u.id WHERE d.id=? AND d.a_id=? AND d.b_id=? AND d.deleted_at IS NULL").bind(rid, a, c).first();
        if (!src) return fail("bad_request", 400);
        head = RE + JSON.stringify({ id: src.id, n: short(src.name), t: clean(plain(src.body).replace(/\s+/g, " "), 80) }) + "\n";
      }
      const exists = await db.prepare("SELECT 1 AS x FROM dm_threads WHERE a_id=? AND b_id=?").bind(a, c).first();
      if (!exists && me.role === "student") { // منع الإزعاج: عدد المحادثات الجديدة يومياً للطالب
        const fresh = await db.prepare("SELECT COUNT(*) AS n FROM (SELECT 1 FROM dm_messages WHERE sender_id=? AND created_at>? GROUP BY a_id, b_id)").bind(me.id, now - 86400000).first();
        if (fresh && fresh.n >= 15) return fail("slow_down", 429);
      }
      if (fwd) {
        const f = await forwardBody(env, me, fwd, { kind: "dm", ref: pairRef(me.id, peer) }, roomOk, url.origin, now);
        if (f.error) return fail(f.error, f.status);
        body = f.body;
      }
      if (media) {
        const line = await claimMedia(env, media, me.id, "dm", pairRef(me.id, peer));
        if (!line) return fail("bad_request", 400);
        head += line + (body ? "\n" : "");
      }
      body = head + body;
      const r = await db.prepare("INSERT INTO dm_messages(a_id,b_id,sender_id,body,created_at) VALUES(?,?,?,?,?)").bind(a, c, me.id, body, now).run();
      const id = Number(r.meta.last_row_id);
      await db.prepare("INSERT INTO dm_threads(a_id,b_id,last_id,last_at,last_sender,last_body) VALUES(?,?,?,?,?,?) ON CONFLICT(a_id,b_id) DO UPDATE SET last_id=excluded.last_id,last_at=excluded.last_at,last_sender=excluded.last_sender,last_body=excluded.last_body")
        .bind(a, c, id, now, me.id, plain(body).slice(0, 80)).run();
      await db.prepare("INSERT INTO dm_reads(user_id,peer_id,last_read) VALUES(?,?,?) ON CONFLICT(user_id,peer_id) DO UPDATE SET last_read=MAX(last_read, excluded.last_read)").bind(me.id, peer, id).run();
      await stopTyping(env, dmScope(me.id, peer), me.id);
      await bump(env, dmScope(me.id, peer), userScope(peer), userScope(me.id));
      // إشعار للمستلم وحده (لا يؤخّر الرد؛ الوسم لكل مرسل فيحلّ الجديد محل القديم)
      const task = (await isQuiet(env, peer, dmScope(me.id, peer))) ? Promise.resolve() : notifyUser(env, peer, { title: "رسالة خاصة · " + short(me.name), body: plain(body).slice(0, 120), url: "dm.html?u=" + me.id, tag: "dm-" + me.id }).catch(() => null);
      if (opts.waitUntil) opts.waitUntil(task); else await task;
      return json({ ok: true, item: { id, sender_id: me.id, body, created_at: now } }, 201);
    }
    if (op === "read") {
      // يتقدّم للأمام فقط، ولا يتجاوز آخر رسالة حقيقية في محادثتي أنا والطرف (طرف ثالث لا يؤثر في شيء)
      const peer = idOf(b.peer); if (!peer || peer === me.id) return fail("bad_request", 400);
      const [a, c] = pair(me.id, peer);
      const last = await db.prepare("SELECT MAX(id) AS m FROM dm_messages WHERE a_id=? AND b_id=? AND deleted_at IS NULL").bind(a, c).first();
      const top = (last && last.m) || 0;
      const upto = idOf(b.upto);
      const target = upto ? Math.min(upto, top) : top;
      if (target > 0) await db.prepare("INSERT INTO dm_reads(user_id,peer_id,last_read) VALUES(?,?,?) ON CONFLICT(user_id,peer_id) DO UPDATE SET last_read=MAX(last_read, excluded.last_read)").bind(me.id, peer, target).run();
      if (target > 0) await bump(env, dmScope(me.id, peer), userScope(peer)); // ✓✓ تظهر عند الطرف فوراً
      return json({ ok: true, read: target });
    }
    if (op === "edit") {
      // صاحب الرسالة فقط، خلال 48 ساعة؛ سطر الرد يبقى. يحدّث معاينة القائمة إن كانت آخر رسالة
      const id = idOf(b.message_id), text = clean(b.body, MAX_BODY);
      if (!id || !text || MARK.test(text)) return fail("bad_request", 400);
      const msg = await db.prepare("SELECT a_id, b_id, sender_id, body, created_at, deleted_at FROM dm_messages WHERE id=?").bind(id).first();
      if (!msg || msg.deleted_at) return fail("not_found", 404);
      if (msg.sender_id !== me.id || now - msg.created_at > 48 * 3600000 || headOf(msg.body).includes(FW)) return fail("forbidden", 403);
      const body = headOf(msg.body) + text;
      if (body === msg.body) return json({ ok: true, item: { id, body, edited_at: null } });
      await db.prepare("UPDATE dm_messages SET body=?, edited_at=? WHERE id=?").bind(body, now, id).run();
      await db.prepare("UPDATE dm_threads SET last_body=? WHERE a_id=? AND b_id=? AND last_id=?").bind(plain(body).slice(0, 80), msg.a_id, msg.b_id, id).run();
      await bump(env, dmScope(msg.a_id, msg.b_id), userScope(msg.a_id), userScope(msg.b_id));
      return json({ ok: true, item: { id, body, edited_at: now } });
    }
    if (op === "pin" || op === "clear") { // لي وحدي: تثبيت المحادثة أعلى القائمة، أو حذفها من عندي (تبقى عند الطرف الآخر)
      const peer = idOf(b.peer); if (!peer || peer === me.id) return fail("bad_request", 400);
      if (op === "pin") {
        if (b.on) { const n = await db.prepare("SELECT COUNT(*) AS n FROM dm_prefs WHERE user_id=? AND pin>0 AND peer_id<>?").bind(me.id, peer).first(); if (n.n >= 5) return fail("pin_limit", 409); }
        await db.prepare("INSERT INTO dm_prefs(user_id,peer_id,pin) VALUES(?,?,?) ON CONFLICT(user_id,peer_id) DO UPDATE SET pin=excluded.pin").bind(me.id, peer, b.on ? now : 0).run();
      } else {
        const last = await db.prepare("SELECT MAX(id) AS n FROM dm_messages WHERE a_id=? AND b_id=?").bind(...pair(me.id, peer)).first();
        await db.prepare("INSERT INTO dm_prefs(user_id,peer_id,pin,cleared) VALUES(?,?,0,?) ON CONFLICT(user_id,peer_id) DO UPDATE SET pin=0, cleared=excluded.cleared").bind(me.id, peer, (last && last.n) || 0).run();
      }
      return json({ ok: true });
    }
    if (op === "quiet") { // كتم إشعارات هذه المحادثة لي وحدي؛ الطرف لا يعرف
      const peer = idOf(b.peer); if (!peer || peer === me.id) return fail("bad_request", 400);
      if (b.on) await db.prepare("INSERT OR IGNORE INTO msg_quiet(user_id,scope) VALUES(?,?)").bind(me.id, dmScope(me.id, peer)).run();
      else await db.prepare("DELETE FROM msg_quiet WHERE user_id=? AND scope=?").bind(me.id, dmScope(me.id, peer)).run();
      return json({ ok: true, quiet: !!b.on });
    }
    if (op === "block" || op === "unblock") {
      const peer = idOf(b.peer); if (!peer || peer === me.id) return fail("bad_request", 400);
      if (op === "block") await db.prepare("INSERT OR IGNORE INTO dm_blocks(blocker_id,blocked_id,created_at) VALUES(?,?,?)").bind(me.id, peer, now).run();
      else await db.prepare("DELETE FROM dm_blocks WHERE blocker_id=? AND blocked_id=?").bind(me.id, peer).run();
      return json({ ok: true });
    }
    if (op === "delete") {
      const id = idOf(b.message_id); if (!id) return fail("bad_request", 400);
      const msg = await db.prepare("SELECT a_id, b_id, body, sender_id, deleted_at FROM dm_messages WHERE id=?").bind(id).first();
      if (!msg || msg.deleted_at) return fail("not_found", 404);
      if (msg.sender_id !== me.id) return fail("forbidden", 403);
      await removeDm(env, id, msg, now);
      return json({ ok: true });
    }
    if (op === "report") {
      const id = idOf(b.message_id), reason = clean(b.reason, 300);
      if (!id || !reason) return fail("bad_request", 400);
      const msg = await db.prepare("SELECT a_id, b_id, sender_id, body FROM dm_messages WHERE id=? AND deleted_at IS NULL").bind(id).first();
      if (!msg || (msg.a_id !== me.id && msg.b_id !== me.id) || msg.sender_id === me.id) return fail("not_found", 404);
      const rc = await db.prepare("SELECT COUNT(*) AS n FROM dm_reports WHERE reporter_id=? AND created_at>?").bind(me.id, now - 86400000).first();
      if (rc && rc.n >= 20) return fail("slow_down", 429);
      const had = await db.prepare("SELECT 1 AS x FROM dm_reports WHERE message_id=? AND reporter_id=?").bind(id, me.id).first();
      await db.prepare("INSERT OR IGNORE INTO dm_reports(message_id,reporter_id,sender_id,body,reason,created_at) VALUES(?,?,?,?,?,?)").bind(id, me.id, msg.sender_id, msg.body, reason, now).run();
      if (!had) await onReport(env, "dm", id, opts);
      return json({ ok: true });
    }
  } catch (e) {
    console.error("dm", String(e && e.message).slice(0, 200));
    return fail("server", 500);
  }
  return fail("not_found", 404);
}
