// functions/_lib/msg.js — المراسلة اللحظية: «tickle + fetch» (2026-12-21). التفاصيل في docs/MESSENGER-SYNC.md.
//   GET  /api/msg/sync?room=s3&rid=&peer=&did=&mv=&tk=&wait=0|1  يخبر العميل «ماذا تغيّر» فقط (استعلامات فهرسية رخيصة)؛
//        الرسائل نفسها تُجلب من /api/chat/messages و/api/dm/messages.
//   POST /api/msg/typing {room:'s3'|null, peer:id|null}          «يكتب الآن» (6 ثوانٍ، مخنوق 2.5 ثانية)
// العزل كما في chat.js/dm.js: الطالب غرفة كورسه فقط، الممثل كورسه، المشرف أي غرفة؛ الخاص للطرفين؛ المحظورون مستثنون؛ لا بريد.
// لا كتابة في sync. الحضور من user_activity.last_at (نبضة auth.js كل دقيقة) بلا عمود جديد.
import { currentUser } from "./auth.js";
import { repScope } from "./scope.js";

const json = (o, status = 200) => new Response(JSON.stringify(o), {
  status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" }
});
const fail = (error, status) => json({ ok: false, error }, status);
const idOf = (v) => (Number.isSafeInteger(Number(v)) && Number(v) > 0 ? Number(v) : null);
const intOf = (v) => (Number.isSafeInteger(Number(v)) && Number(v) > 0 ? Number(v) : 0);
const shortName = (n) => String(n || "طالب").trim().split(/\s+/).slice(0, 2).join(" ");

/* مفاتيح النطاق المشتركة مع من يغيّر الرسائل (msgx.js): roomScope يأخذ chat_rooms.id الرقمي */
export const roomScope = (roomId) => "room:" + roomId;
export const dmScope = (a, b) => { const x = Number(a), y = Number(b); return "dm:" + (x < y ? x + "-" + y : y + "-" + x); };
/* يزيد إصدار النطاق بعد تعديل/حذف/تفاعل/تثبيت؛ لا يرمي (الجدول قد لا يكون مطبّقاً بعد) */
export async function bumpVer(env, scope) {
  try {
    await env.DB.prepare("INSERT INTO msg_ver(scope, v) VALUES(?, 1) ON CONFLICT(scope) DO UPDATE SET v = v + 1").bind(String(scope)).run();
    return true;
  } catch { return false; }
}

const TYPING_MS = 6000, TYPING_GAP = 2500, MAX_HOLDS = 2;
const holds = new Map();       // userId → عدد الطلبات المعلّقة (أفضل جهد داخل العزلة الواحدة)
const lastTyping = new Map();  // userId → وقت آخر كتابة مقبولة
let lastPurge = 0;

const SEM = "(SELECT TRIM(v, '\"') FROM user_data WHERE user_id=?3 AND k='ms.sem')";
/* الغرفة المطلوبة (أو غرفة كورسي) مع حالتها: last وreadMax (أعلى رسالة لي قرأها غيري) وunread. صفر صفوف = لا غرفة/ممنوع */
const ROOM_SQL =
  "SELECT r.id AS id, r.slug AS slug," +
  " (SELECT MAX(id) FROM chat_messages WHERE room_id=r.id) AS last," +
  " (SELECT MAX(id) FROM chat_messages WHERE room_id=r.id AND user_id=?3 AND deleted_at IS NULL AND id<=COALESCE((SELECT MAX(last_read) FROM chat_reads WHERE room_id=r.id AND user_id<>?3),0)) AS read_max," +
  " (SELECT COUNT(*) FROM chat_messages m WHERE m.room_id=r.id AND m.user_id<>?3 AND m.deleted_at IS NULL AND m.id>(SELECT last_read FROM chat_reads WHERE room_id=r.id AND user_id=?3)) AS unread" +
  " FROM chat_rooms r WHERE r.slug=COALESCE(?1,'s'||" + SEM + ") AND (?2=1 OR r.slug='s'||" + SEM + ")";
/* محادثاتي (الأحدث أولاً، 30) مع الطرف المطلوب أولاً إن وُجد؛ المحظورون وغير النشطين مستثنون */
const THREADS_SQL =
  "SELECT t.last_id AS last_id, t.last_at AS last_at, p.pid AS peer," +
  " (SELECT COUNT(*) FROM dm_messages d WHERE d.a_id=t.a_id AND d.b_id=t.b_id AND d.sender_id<>?1 AND d.deleted_at IS NULL AND d.id>COALESCE((SELECT last_read FROM dm_reads r WHERE r.user_id=?1 AND r.peer_id=p.pid),0)) AS unread" +
  " FROM dm_threads t JOIN (SELECT id AS pid FROM users WHERE active=1) p ON p.pid=CASE WHEN t.a_id=?1 THEN t.b_id ELSE t.a_id END" +
  " WHERE (t.a_id=?1 OR t.b_id=?1) AND NOT EXISTS (SELECT 1 FROM dm_blocks k WHERE (k.blocker_id=?1 AND k.blocked_id=p.pid) OR (k.blocker_id=p.pid AND k.blocked_id=?1))" +
  " ORDER BY (p.pid=?2) DESC, t.last_at DESC LIMIT 30";
/* من يكتب + إصدارات النطاقين + صف الطرف (p: 0 مسموح/1 محظور) + قراءة الطرف (r) */
const AUX_SQL =
  "SELECT 't' AS k, ty.scope AS scope, ty.user_id AS a, COALESCE(NULLIF(av.display_name,''),u.name) AS name FROM msg_typing ty" +
  " JOIN users u ON u.id=ty.user_id AND u.active=1 LEFT JOIN user_avatars av ON av.user_id=u.id" +
  " WHERE ty.until_at>?1 AND ty.user_id<>?2 AND (ty.scope=?3 OR ty.to_id=?2)" +
  " UNION ALL SELECT 'v', scope, v, NULL FROM msg_ver WHERE scope IN (?4,?5)" +
  " UNION ALL SELECT 'p', NULL, CASE WHEN EXISTS (SELECT 1 FROM dm_blocks k WHERE (k.blocker_id=?2 AND k.blocked_id=?6) OR (k.blocker_id=?6 AND k.blocked_id=?2)) THEN 1 ELSE 0 END, NULL FROM users WHERE id=?6 AND active=1" +
  " UNION ALL SELECT 'r', NULL, last_read, NULL FROM dm_reads WHERE user_id=?6 AND peer_id=?2";
/* بصمة التغيّر: صف واحد من subselects (استعلام واحد لكل دورة انتظار) */
const PROBE_SQL =
  "SELECT (SELECT MAX(id) FROM chat_messages WHERE room_id=?1) AS rl," +
  " (SELECT MAX(last_read) FROM chat_reads WHERE room_id=?1 AND user_id<>?2) AS rr," +
  " (SELECT MAX(last_id) || '/' || COUNT(*) FROM dm_threads WHERE a_id=?2 OR b_id=?2) AS th," +
  " (SELECT last_read FROM dm_reads WHERE user_id=?3 AND peer_id=?2) AS pr," +
  " (SELECT group_concat(k) FROM (SELECT scope || '/' || user_id AS k FROM msg_typing WHERE until_at>?4 AND user_id<>?2 AND (scope=?5 OR to_id=?2) ORDER BY 1)) AS ty," +
  " (SELECT group_concat(scope || '=' || v) FROM (SELECT scope, v FROM msg_ver WHERE scope IN (?6,?7) ORDER BY scope)) AS vr";
/* آخر ظهور (user_activity.last_at) لمن يهمّني: الطرف، أصحاب المحادثات، آخر المتحدثين في الغرفة (≤20) */
const onlineSql = (n) =>
  "SELECT a.user_id AS id, MAX(a.last_at) AS t FROM user_activity a JOIN users u ON u.id=a.user_id AND u.active=1 WHERE a.day>=? AND a.user_id<>?" +
  " AND NOT EXISTS (SELECT 1 FROM dm_blocks k WHERE (k.blocker_id=? AND k.blocked_id=a.user_id) OR (k.blocker_id=a.user_id AND k.blocked_id=?))" +
  " AND (a.user_id IN (SELECT DISTINCT user_id FROM (SELECT user_id FROM chat_messages WHERE room_id=? ORDER BY id DESC LIMIT 40) LIMIT 20)" +
  (n ? " OR a.user_id IN (" + new Array(n).fill("?").join(",") + ")" : "") + ") GROUP BY a.user_id";

const hash = (s) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); };
const fp = (p) => [p.rl, p.rr, p.th, p.pr, p.ty, p.vr].map((x) => (x == null ? "" : x)).join("|");
const dayOf = (ms) => new Date(ms).toISOString().slice(0, 10);
const defaultSleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function handleMsg(req, env, opts = {}) {
  const url = new URL(req.url);
  const m = /^\/api\/msg\/(sync|typing)$/.exec(url.pathname.replace(/\/+$/, ""));
  if (!m) return null;
  if (env.CHAT_ENABLED === "0" && env.DM_ENABLED === "0") return fail("not_found", 404);
  if (!env.DB) return fail("not_configured", 503);
  const op = m[1];
  if ((op === "sync") !== (req.method === "GET")) return fail("not_found", 404);
  const now = (opts.now || Date.now)();
  const me = await (opts.currentUser || currentUser)(req, env, now);
  if (!me) return fail("unauthorized", 401);
  const db = env.DB;

  /* الغرفة المطلوبة: slug أو null؛ وهل مسموح بلا نظر للكورس (مشرف / ممثل لكورسه) */
  const roomArgs = (slug) => {
    const own = repScope(me) !== null ? "s" + repScope(me) : null;
    const s = slug || own;
    return [s, me.role === "admin" || (own !== null && s === own) ? 1 : 0, me.id];
  };

  try {
    if (op === "typing") {
      const origin = req.headers.get("origin");
      if (origin && origin !== url.origin) return fail("forbidden", 403);
      let b = null;
      try { b = await req.json(); } catch { /* فارغ */ }
      if (!b) return fail("bad_request", 400);
      const slug = b.room == null || b.room === "" ? null : String(b.room), peer = b.peer == null || b.peer === "" ? null : idOf(b.peer);
      if ((slug && peer) || (!slug && !peer) || (slug && !/^s[123]$/.test(slug)) || (b.peer != null && b.peer !== "" && !peer) || peer === me.id) return fail("bad_request", 400);
      const prev = lastTyping.get(me.id);
      if (prev !== undefined && now - prev < TYPING_GAP && now >= prev) return json({ ok: true });
      let scope, to = 0;
      if (slug) {
        const r = await db.prepare("SELECT r.id AS id FROM chat_rooms r WHERE r.slug=?1 AND (?2=1 OR r.slug='s'||" + SEM + ")").bind(...roomArgs(slug)).first();
        if (!r) return fail("forbidden", 403);
        scope = roomScope(r.id);
      } else {
        const p = await db.prepare("SELECT 1 AS x FROM users u WHERE u.id=?1 AND u.active=1 AND NOT EXISTS (SELECT 1 FROM dm_blocks k WHERE (k.blocker_id=?2 AND k.blocked_id=?1) OR (k.blocker_id=?1 AND k.blocked_id=?2))").bind(peer, me.id).first();
        if (!p) return json({ ok: true }); // محظور/غير موجود: لا يُخزَّن شيء ولا يُكشف السبب
        scope = dmScope(me.id, peer); to = peer;
      }
      if (lastTyping.size > 5000) lastTyping.clear();
      lastTyping.set(me.id, now);
      await db.prepare("INSERT INTO msg_typing(scope,user_id,until_at,to_id) VALUES(?,?,?,?) ON CONFLICT(scope,user_id) DO UPDATE SET until_at=excluded.until_at, to_id=excluded.to_id WHERE excluded.until_at-msg_typing.until_at>=" + TYPING_GAP)
        .bind(scope, me.id, now + TYPING_MS, to).run();
      if (now - lastPurge > 30000) { lastPurge = now; await db.prepare("DELETE FROM msg_typing WHERE until_at<?").bind(now - 60000).run(); }
      return json({ ok: true });
    }

    /* ---------- sync ---------- */
    const q = url.searchParams;
    const reqRoom = q.get("room") || "";
    if (reqRoom && !/^s[123]$/.test(reqRoom)) return fail("bad_request", 400);
    const peer = idOf(q.get("peer")) && idOf(q.get("peer")) !== me.id ? idOf(q.get("peer")) : null;
    const rid = intOf(q.get("rid")), did = intOf(q.get("did")), mvIn = q.get("mv") || "", tkIn = q.get("tk") || "";
    const wait = q.get("wait") === "1";
    if (wait) { // حدّ الانتظارات المتزامنة لكل مستخدم: الزائد يعود فوراً (العميل يتأخر ثم يعيد)
      if ((holds.get(me.id) || 0) >= MAX_HOLDS) return json({ ok: true, now, changed: false, throttled: true, retry: 5000, mv: mvIn, tk: tkIn });
      holds.set(me.id, (holds.get(me.id) || 0) + 1);
    }
    try {
      const waitMs = Math.max(0, Number(opts.waitMs != null ? opts.waitMs : 15000));
      const pollMs = Math.max(1, Number(opts.pollMs != null ? opts.pollMs : 1500));
      const sleep = opts.sleep || defaultSleep;
      const clock = () => (opts.now || Date.now)();
      const peerId = peer || 0;

      const build = async () => {
        const t = clock();
        const slugArg = reqRoom || (repScope(me) !== null ? "s" + repScope(me) : null);
        const [rr] = await Promise.all([db.prepare(ROOM_SQL).bind(...roomArgs(reqRoom || null)).first()]);
        if (reqRoom && !rr) return { forbidden: true };
        const roomId = rr ? rr.id : null;
        const rScope = roomId ? roomScope(roomId) : "";
        const dScope = peerId ? dmScope(me.id, peerId) : "";
        const [thr, aux, probe] = await Promise.all([
          db.prepare(THREADS_SQL).bind(me.id, peerId).all(),
          db.prepare(AUX_SQL).bind(t, me.id, rScope, rScope, dScope, peerId).all(),
          db.prepare(PROBE_SQL).bind(roomId, me.id, peerId, t, rScope, rScope, dScope).first()
        ]);
        const threads = thr.results || [], rows = aux.results || [];
        const vers = {}, typers = [], dmTypers = new Set();
        let peerOk = false, peerBlocked = false, peerRead = 0;
        for (const x of rows) {
          if (x.k === "v") vers[x.scope] = Number(x.a) || 0;
          else if (x.k === "p") { peerOk = true; peerBlocked = Number(x.a) === 1; }
          else if (x.k === "r") peerRead = Number(x.a) || 0;
          else if (x.k === "t") { if (x.scope === rScope) typers.push(shortName(x.name)); else dmTypers.add(Number(x.a)); }
        }
        const peerRow = peerId ? threads.find((x) => x.peer === peerId) : null;
        const dmOn = !!(peerId && peerOk && !peerBlocked);
        const roomObj = reqRoom && rr ? { last: rr.last || 0, typing: typers, readMax: rr.read_max || 0, ver: vers[rScope] || 0 } : null;
        const dmObj = dmOn ? { last: peerRow ? peerRow.last_id : 0, peerRead, typing: dmTypers.has(peerId), ver: vers[dScope] || 0 } : null;
        /* الحضور: الطرف + أصحاب المحادثات + آخر المتحدثين */
        const ids = [...new Set([...(dmOn ? [peerId] : []), ...threads.map((x) => x.peer)])].slice(0, 40);
        const on = (await db.prepare(onlineSql(ids.length)).bind(dayOf(t - 86400000), me.id, me.id, me.id, roomId || 0, ...ids).all()).results || [];
        const online = {};
        for (const x of on) online[x.id] = x.t;
        void slugArg;
        return {
          roomObj, dmObj, probe,
          threads: threads.map((x) => ({ peer: x.peer, last: x.last_id, unread: x.unread || 0, lastAt: x.last_at, typing: dmTypers.has(x.peer) })),
          roomUnread: rr ? rr.unread || 0 : 0, online,
          mv: (roomObj ? roomObj.ver : 0) + "." + (dmObj ? dmObj.ver : 0), tk: hash(fp(probe)), rScope, dScope, roomId, t
        };
      };

      let s = await build();
      if (s.forbidden) return fail("forbidden", 403);
      const diff = (st) => (st.roomObj ? st.roomObj.last !== rid : false) || (st.dmObj ? st.dmObj.last !== did : false) || st.mv !== mvIn ||
        (tkIn ? st.tk !== tkIn : (st.roomObj && st.roomObj.typing.length > 0) || (st.dmObj && st.dmObj.typing));
      let changed = diff(s);
      if (wait && !changed) {
        const iters = Math.min(Math.ceil(waitMs / pollMs), 30); // سقف الاستعلامات: 50 لكل طلب في الخطة المجانية
        const base = fp(s.probe);
        for (let i = 0; i < iters; i++) {
          await sleep(pollMs);
          const t = clock();
          const p = await db.prepare(PROBE_SQL).bind(s.roomId, me.id, peerId, t, s.rScope, s.rScope, s.dScope).first();
          if (fp(p) !== base) { s = await build(); changed = true; break; }
        }
      }
      return json({
        ok: true, now: Date.now(), changed, room: s.roomObj, dm: s.dmObj, threads: s.threads, roomUnread: s.roomUnread, online: s.online, mv: s.mv, tk: s.tk
      });
    } finally {
      if (wait) { const n = (holds.get(me.id) || 1) - 1; if (n <= 0) holds.delete(me.id); else holds.set(me.id, n); }
    }
  } catch (e) {
    console.error("msg", String(e && e.message).slice(0, 200));
    return fail("server", 500);
  }
}
