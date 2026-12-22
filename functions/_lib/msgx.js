// functions/_lib/msgx.js — صور الرسائل والتفاعلات والتثبيت، للدردشة الجماعية (room) والخاصة (dm).
//   POST /api/msgx/photo?w=&h=   جسم الطلب = الصورة نفسها (JPEG/PNG/WebP حتى 500 كيلوبايت؛ المتصفح يصغّرها). يعيد id يُرسل في send كحقل photo
//   GET  /api/msgx/photo/<id>    لأعضاء المحادثة فقط (وللمشرف إن أُبلغ عنها)
//   POST /api/msgx/react {kind, id, emoji}   تفاعل واحد لكل حساب؛ emoji فارغ أو نفسه = إزالة
//   POST /api/msgx/pin {kind, id, on}        الغرفة: المشرف وممثل كورسها. الخاص: أي من الطرفين. رسالة مثبتة واحدة
// الحدود: 30 صورة يومياً لكل حساب و200 ميغا لكل المنصة (D1 المجانية 500 ميغا).
import { currentUser } from "./auth.js";
import { roomOk } from "./chat.js";
import { bump, roomScope, dmScope } from "./msgcore.js";

const json = (o, status = 200) => new Response(JSON.stringify(o), {
  status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" }
});
const fail = (error, status) => json({ ok: false, error }, status);
const idOf = (v) => (Number.isSafeInteger(Number(v)) && Number(v) > 0 ? Number(v) : null);
const MAX_PHOTO = 500 * 1024, PER_DAY = 30, TOTAL = 200 * 1024 * 1024;
export const REACTIONS = ["👍", "❤️", "😂", "🔥", "👏", "😮", "😢", "🙏"];

function sniff(b) {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  if (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return "image/webp";
  return null;
}
function toB64(bytes) { let s = ""; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s); }
function fromB64(s) { const bin = atob(s), out = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i); return out; }

export async function handleMsgx(req, env, opts = {}) {
  const url = new URL(req.url);
  const m = /^\/api\/msgx\/(?:(photo|react|pin)|photo\/([0-9a-f]{32}))$/.exec(url.pathname.replace(/\/+$/, ""));
  if (!m) return null;
  if (!env.DB) return fail("not_configured", 503);
  const now = (opts.now || Date.now)();
  const me = await (opts.currentUser || currentUser)(req, env, now);
  if (!me) return fail("unauthorized", 401);
  const db = env.DB;
  try {
    if (m[2]) {
      if (req.method !== "GET") return fail("not_found", 404);
      const x = await db.prepare("SELECT owner_id, mime, scope_kind, scope_ref FROM msg_media WHERE id=?").bind(m[2]).first();
      if (!x) return fail("not_found", 404);
      let ok = x.owner_id === me.id;
      if (!ok && x.scope_kind === "room") ok = await roomOk(env, me, Number(x.scope_ref));
      if (!ok && x.scope_kind === "dm") {
        ok = String(x.scope_ref).split("-").map(Number).includes(me.id);
        if (!ok && me.role === "admin") ok = !!(await db.prepare("SELECT 1 AS y FROM dm_reports WHERE instr(body, ?)>0 LIMIT 1").bind('"id":"' + m[2] + '"').first());
      }
      if (!ok) return fail("not_found", 404); // لا يُكشف وجودها
      const c = (await db.prepare("SELECT data FROM msg_media_chunks WHERE media_id=? ORDER BY seq").bind(m[2]).all()).results || [];
      if (!c.length) return fail("not_found", 404);
      return new Response(fromB64(c[0].data), { headers: { "content-type": x.mime, "cache-control": "private, max-age=604800, immutable", "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'" } });
    }

    if (req.method !== "POST") return fail("not_found", 404);
    const origin = req.headers.get("origin");
    if (origin && origin !== url.origin) return fail("forbidden", 403);
    const mute = await db.prepare("SELECT until_at FROM chat_mutes WHERE user_id=?").bind(me.id).first();
    if (mute && mute.until_at > now) return fail("muted", 403);

    if (m[1] === "photo") {
      if (Number(req.headers.get("content-length")) > MAX_PHOTO) return fail("too_big", 413);
      const bytes = new Uint8Array(await req.arrayBuffer());
      if (bytes.length > MAX_PHOTO) return fail("too_big", 413);
      const mime = bytes.length > 32 ? sniff(bytes) : null;
      if (!mime) return fail("bad_image", 400);
      const dim = (k) => Math.min(Math.max(Math.round(Number(url.searchParams.get(k))) || 1, 1), 4096);
      // صور رُفعت ولم تُرسل خلال ساعة: تُحذف
      const stale = "SELECT id FROM msg_media WHERE scope_kind IS NULL AND created_at<?";
      await db.prepare("DELETE FROM msg_media_chunks WHERE media_id IN (" + stale + ")").bind(now - 3600000).run();
      await db.prepare("DELETE FROM msg_media WHERE scope_kind IS NULL AND created_at<?").bind(now - 3600000).run();
      const mine = await db.prepare("SELECT COUNT(*) AS n FROM msg_media WHERE owner_id=? AND created_at>?").bind(me.id, now - 86400000).first();
      if (mine.n >= PER_DAY) return fail("photo_limit", 429);
      const all = await db.prepare("SELECT COALESCE(SUM(size),0) AS n FROM msg_media").first();
      if (all.n + bytes.length > TOTAL) return fail("storage_full", 507);
      const id = [...crypto.getRandomValues(new Uint8Array(16))].map((v) => v.toString(16).padStart(2, "0")).join("");
      await db.prepare("INSERT INTO msg_media_chunks(media_id,seq,owner_id,data) VALUES(?,0,?,?)").bind(id, me.id, toB64(bytes)).run();
      await db.prepare("INSERT INTO msg_media(id,owner_id,kind,name,mime,size,w,h,created_at) VALUES(?,?,'photo','',?,?,?,?,?)").bind(id, me.id, mime, bytes.length, dim("w"), dim("h"), now).run();
      return json({ ok: true, id, w: dim("w"), h: dim("h") }, 201);
    }

    let b = null;
    try { b = await req.json(); } catch { /* فارغ */ }
    const kind = b && b.kind, id = b && idOf(b.id);
    if (!id || (kind !== "room" && kind !== "dm")) return fail("bad_request", 400);
    let scope;
    if (kind === "room") {
      const x = await db.prepare("SELECT room_id, deleted_at FROM chat_messages WHERE id=?").bind(id).first();
      if (!x || x.deleted_at || !(await roomOk(env, me, x.room_id))) return fail("not_found", 404);
      scope = roomScope(x.room_id);
    } else {
      const x = await db.prepare("SELECT a_id, b_id, deleted_at FROM dm_messages WHERE id=?").bind(id).first();
      if (!x || x.deleted_at || (x.a_id !== me.id && x.b_id !== me.id)) return fail("not_found", 404);
      const other = x.a_id === me.id ? x.b_id : x.a_id;
      if (await db.prepare("SELECT 1 AS y FROM dm_blocks WHERE (blocker_id=?1 AND blocked_id=?2) OR (blocker_id=?2 AND blocked_id=?1)").bind(me.id, other).first()) return fail("cant_message", 403);
      scope = dmScope(me.id, other);
    }

    if (m[1] === "react") {
      const e = String(b.emoji || "");
      if (e && !REACTIONS.includes(e)) return fail("bad_request", 400);
      const cur = await db.prepare("SELECT emoji, created_at FROM msg_reactions WHERE scope_kind=? AND msg_id=? AND user_id=?").bind(kind, id, me.id).first();
      const last = await db.prepare("SELECT COUNT(*) AS n FROM msg_reactions WHERE user_id=? AND created_at>?").bind(me.id, now - 60000).first();
      if (last.n >= 40) return fail("slow_down", 429);
      if (!e || (cur && cur.emoji === e)) await db.prepare("DELETE FROM msg_reactions WHERE scope_kind=? AND msg_id=? AND user_id=?").bind(kind, id, me.id).run();
      else await db.prepare("INSERT INTO msg_reactions(scope_kind,msg_id,user_id,emoji,created_at) VALUES(?,?,?,?,?) ON CONFLICT(scope_kind,msg_id,user_id) DO UPDATE SET emoji=excluded.emoji, created_at=excluded.created_at").bind(kind, id, me.id, e, now).run();
      const rows = (await db.prepare("SELECT emoji AS e, COUNT(*) AS n, MAX(CASE WHEN user_id=? THEN 1 ELSE 0 END) AS me FROM msg_reactions WHERE scope_kind=? AND msg_id=? GROUP BY emoji ORDER BY MIN(created_at)").bind(me.id, kind, id).all()).results || [];
      await bump(env, scope);
      return json({ ok: true, rx: rows.map((r) => [r.e, r.n, r.me]) });
    }
    // pin: رسالة مثبتة واحدة لكل محادثة
    if (kind === "room" && me.role !== "admin" && me.role !== "rep") return fail("forbidden", 403);
    await db.prepare("DELETE FROM msg_pins WHERE scope=?").bind(scope).run();
    if (b.on) await db.prepare("INSERT INTO msg_pins(scope,msg_id,pinned_by,created_at) VALUES(?,?,?,?)").bind(scope, id, me.id, now).run();
    await bump(env, scope);
    return json({ ok: true });
  } catch (e) {
    console.error("msgx", String(e && e.message).slice(0, 200));
    return fail("server", 500);
  }
}
