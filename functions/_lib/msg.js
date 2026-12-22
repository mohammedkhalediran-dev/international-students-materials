// functions/_lib/msg.js — التحديث الفوري للدردشة والرسائل الخاصة (انتظار طويل، بلا WebSocket).
//   GET  /api/msg/wait?room=ID | ?peer=ID [&v=..&ty=..]   يبقى معلّقاً حتى 20 ثانية ويعود فور حدوث تغيير: {v, inbox, typing[], typers[], online?}
//        v = إصدار المحادثة، inbox = إصدار قائمة محادثاتي. العميل يجلب الرسائل نفسها من /api/chat/messages و/api/dm/messages.
//   POST /api/msg/typing {room} | {peer}                  «يكتب الآن» لمدة 7 ثوانٍ
//   GET  /api/msg/unread                                  {chat, dm} غير المقروء في غرف كورسي ومحادثاتي (حتى 100 لكل منهما)، لعدّاد القائمة
// الكلفة: كل دورة تقرأ صفّين من msg_ver وصفوف «يكتب الآن» فقط (بالمفتاح)، فلا يُستهلك حد القراءة المجاني في D1.
// العزل: الغرفة عبر roomOk من chat.js، والخاص للطرفين فقط، والمحظور لا يرى كتابة ولا حضوراً.
import { currentUser } from "./auth.js";
import { listReports, actOnReport } from "./msgreports.js";
import { roomOk, allowedSlugs } from "./chat.js";
import { roomScope, dmScope, userScope } from "./msgcore.js";

const json = (o, status = 200) => new Response(JSON.stringify(o), {
  status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" }
});
const fail = (error, status) => json({ ok: false, error }, status);
const idOf = (v) => (Number.isSafeInteger(Number(v)) && Number(v) > 0 ? Number(v) : null);
const shortName = (n) => String(n || "طالب").trim().split(/\s+/).slice(0, 2).join(" ");
const TYPING_MS = 7000, WAIT_MS = 20000, POLL_MS = 1200;
const dayOf = (ms) => new Date(ms).toISOString().slice(0, 10);
const blocked = async (db, a, b) => !!(await db.prepare("SELECT 1 AS x FROM dm_blocks WHERE (blocker_id=?1 AND blocked_id=?2) OR (blocker_id=?2 AND blocked_id=?1)").bind(a, b).first());

export async function handleMsg(req, env, opts = {}) {
  const url = new URL(req.url);
  const m = /^\/api\/msg\/(wait|typing|unread|reports)$/.exec(url.pathname.replace(/\/+$/, ""));
  if (!m) return null;
  if (!env.DB) return fail("not_configured", 503);
  const op = m[1];
  if (op !== "reports" && (op !== "typing") !== (req.method === "GET")) return fail("not_found", 404);
  const clock = opts.now || Date.now;
  const me = await (opts.currentUser || currentUser)(req, env, clock());
  if (!me) return fail("unauthorized", 401);
  const db = env.DB;
  let b = null;
  if (req.method !== "GET") {
    const origin = req.headers.get("origin");
    if (origin && origin !== url.origin) return fail("forbidden", 403);
    try { b = await req.json(); } catch { /* فارغ */ }
    if (!b) return fail("bad_request", 400);
  }
  if (op === "reports") { // المشرف وحده
    if (me.role !== "admin") return fail("forbidden", 403);
    try {
      if (!b) return json({ ok: true, ...(await listReports(env, url.searchParams.get("done") === "1", clock())) });
      const bad = await actOnReport(env, me, b, clock());
      return bad ? fail(...bad) : json({ ok: true });
    } catch (e) { console.error("msg reports", String(e && e.message).slice(0, 200)); return fail("server", 500); }
  }
  if (op === "unread") {
    const one = async (sql, ...a) => { try { return ((await db.prepare(sql).bind(...a).first()) || {}).n || 0; } catch { return 0; } };
    let chat = 0;
    if (env.CHAT_ENABLED !== "0") for (const slug of await allowedSlugs(env, me)) { // غرفة لم يفتحها بعد: لا عدد
      chat += await one("SELECT COUNT(*) AS n FROM (SELECT 1 FROM chat_rooms c JOIN chat_reads r ON r.room_id=c.id AND r.user_id=?1 JOIN chat_messages x ON x.room_id=c.id AND x.id>r.last_read WHERE c.slug=?2 AND x.user_id<>?1 AND x.deleted_at IS NULL LIMIT 100)", me.id, slug);
    }
    let dm = 0;
    if (env.DM_ENABLED !== "0") { // المحذوف من عندي لا يُحسب
      const PEER = "CASE WHEN t.a_id=?1 THEN t.b_id ELSE t.a_id END", READ = "COALESCE((SELECT last_read FROM dm_reads r WHERE r.user_id=?1 AND r.peer_id=" + PEER + "),0)";
      const q = (floor) => "SELECT COUNT(*) AS n FROM (SELECT 1 FROM dm_threads t JOIN dm_messages d ON d.a_id=t.a_id AND d.b_id=t.b_id AND d.id>" + floor + " WHERE (t.a_id=?1 OR t.b_id=?1) AND d.sender_id<>?1 AND d.deleted_at IS NULL LIMIT 100)";
      let old = false;
      try { await db.prepare("SELECT 1 AS x FROM dm_prefs LIMIT 1").first(); } catch { old = true; }
      dm = await one(q(old ? READ : "MAX(" + READ + ", COALESCE((SELECT cleared FROM dm_prefs k WHERE k.user_id=?1 AND k.peer_id=" + PEER + "),0))"), me.id);
    }
    return json({ ok: true, chat: Math.min(chat, 100), dm });
  }
  const src = b || { room: url.searchParams.get("room"), peer: url.searchParams.get("peer") };
  const room = idOf(src.room), peer = idOf(src.peer);
  if ((room && peer) || peer === me.id || (op === "typing" && !room && !peer)) return fail("bad_request", 400);
  if (room && env.CHAT_ENABLED === "0") return fail("not_found", 404);
  if (!room && env.DM_ENABLED === "0") return fail("not_found", 404);

  try {
    if (room && !(await roomOk(env, me, room))) return fail("forbidden", 403);
    const hidden = peer ? await blocked(db, me.id, peer) : false;
    const scope = room ? roomScope(room) : peer ? dmScope(me.id, peer) : "";

    if (op === "typing") {
      if (hidden) return json({ ok: true }); // لا يُخزَّن شيء ولا يُكشف السبب
      if (peer && !(await db.prepare("SELECT 1 AS x FROM users WHERE id=? AND active=1").bind(peer).first())) return json({ ok: true });
      await db.prepare("INSERT INTO msg_typing(scope,user_id,until_at,to_id) VALUES(?,?,?,?) ON CONFLICT(scope,user_id) DO UPDATE SET until_at=excluded.until_at, to_id=excluded.to_id")
        .bind(scope, me.id, clock() + TYPING_MS, peer || 0).run();
      return json({ ok: true });
    }

    const vIn = url.searchParams.get("v"), inIn = url.searchParams.get("inbox"), tyIn = url.searchParams.get("ty") || "";
    const inbox = userScope(me.id);
    const probe = async () => {
      const rows = (await db.prepare(
        "SELECT 'v' AS k, scope AS s, v AS n FROM msg_ver WHERE scope IN (?1, ?2) UNION ALL " +
        "SELECT 't', NULL, user_id FROM msg_typing WHERE scope=?1 AND until_at>?3 AND user_id<>?4 ORDER BY 1, 3 LIMIT 20"
      ).bind(scope || "-", inbox, clock(), me.id).all()).results || [];
      const out = { v: 0, inbox: 0, typers: [] };
      for (const r of rows) { if (r.k === "t") { if (!hidden) out.typers.push(r.n); } else if (r.s === inbox) out.inbox = r.n; else out.v = r.n; }
      return out;
    };
    const waitMs = opts.waitMs ?? WAIT_MS, pollMs = opts.pollMs ?? POLL_MS;
    const sleep = opts.sleep || ((ms) => new Promise((r) => setTimeout(r, ms)));
    let s = await probe();
    const same = () => vIn !== null && String(s.v) === vIn && (inIn === null || String(s.inbox) === inIn) && s.typers.join(",") === tyIn;
    for (let i = 0, n = Math.min(Math.floor(waitMs / pollMs), 20); i < n && same(); i++) { await sleep(pollMs); s = await probe(); }

    const out = { ok: true, v: s.v, inbox: s.inbox, typers: s.typers, typing: [] };
    if (s.typers.length) {
      const ids = s.typers.slice(0, 3);
      const rows = (await db.prepare("SELECT u.id, COALESCE(NULLIF(a.display_name,''), u.name) AS name FROM users u LEFT JOIN user_avatars a ON a.user_id=u.id WHERE u.id IN (" + ids.map(() => "?").join(",") + ")").bind(...ids).all()).results || [];
      out.typing = rows.map((r) => shortName(r.name));
    }
    if (peer && !hidden) { // آخر ظهور للطرف (نبضة auth.js كل دقيقة)
      const t = clock();
      try {
        const a = await db.prepare("SELECT MAX(last_at) AS t FROM user_activity WHERE user_id=? AND day>=?").bind(peer, dayOf(t - 7 * 86400000)).first();
        out.lastSeen = (a && a.t) || 0; out.online = out.lastSeen > t - 130000;
      } catch { /* الجدول غير موجود */ }
    }
    return json(out);
  } catch (e) {
    console.error("msg", String(e && e.message).slice(0, 200));
    return fail("server", 500);
  }
}
