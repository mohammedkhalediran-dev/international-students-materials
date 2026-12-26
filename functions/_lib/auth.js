// functions/_lib/auth.js — الدخول بحساب Google ومزامنة بيانات الطالب على Cloudflare D1.
// يحتاج ربط D1 باسم DB ومتغير GOOGLE_CLIENT_ID. اختياري: ADMIN_EMAILS (بريد المشرفين مفصولاً بفاصلة)،
// REQUIRE_LOGIN=1 (يقيّد الموقع كله؛ يطبّقه functions/_middleware.js).
// المسارات: GET /api/auth/config، POST /api/auth/google|logout، GET /api/auth/me، GET|PUT /api/sync،
//           GET /api/auth/users وPOST /api/auth/user (للمشرف فقط: إيقاف/تفعيل وتعيين الدور والكورس، مع الحمايات والسجل)،
//           و/api/auth/admin/* لمركز الإدارة (functions/_lib/admin.js).
//           GET /api/announcements (عام)، POST /api/announcements وPOST /api/announcements/delete (ممثل الدفعة أو المشرف).
// الأدوار: student (الأصل) | uploader (رفع الملفات) | rep (ممثل الدفعة: رفع + تبليغات) | admin (من ADMIN_EMAILS).

import { wipeMine } from "./mine.js";
import { dropKvWhere } from "./msgcore.js";
import { notify, announcementMessage, audience } from "./push.js";
import { handleAdmin } from "./admin.js";
import { scopeOf, repScope, canManage, SEMESTERS } from "./scope.js";
import { COURSE_SEMESTERS } from "./course-semesters.js";
import { loadCustomSubjects } from "./custom-subjects.js";

export const SYNC_KEYS = ["ms.fav", "ms.read", "ms.last", "ms.exam", "ms.review", "ms.study", "ms.sem", "ms.planner", "ms.tasks", "ms.focus", "ms.explain"];
export const ROLES = ["student", "uploader", "rep"];          // يعيّنها المشرف؛ admin يأتي من ADMIN_EMAILS فقط
export const UPLOAD_ROLES = ["uploader", "rep", "admin"];
export const ANNOUNCE_ROLES = ["rep", "admin"];
const MAX_TITLE = 120;
const MAX_BODY = 2000;
const SESSION_MS = 30 * 24 * 3600 * 1000;
const MAX_VALUE = 200 * 1024;
const COOKIE = "ms_session";

const enc = new TextEncoder();
const hex = (u8) => Array.from(u8, (b) => b.toString(16).padStart(2, "0")).join("");
const unhex = (s) => Uint8Array.from(s.match(/../g) || [], (h) => parseInt(h, 16));
async function sha(s) { return hex(new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(s)))); }
function b64u(str) {
  const b = atob(str.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(str.length / 4) * 4, "="));
  return Uint8Array.from(b, (c) => c.charCodeAt(0));
}
const dec = new TextDecoder();
const rand = (n) => hex(crypto.getRandomValues(new Uint8Array(n)));

function json(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers }
  });
}
const fail = (error, status) => json({ ok: false, error }, status);

function cookieHeader(token, req, maxAge) {
  const secure = new URL(req.url).protocol === "https:" ? "; Secure" : "";
  return `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`;
}
export function readCookie(req) {
  const m = (req.headers.get("cookie") || "").match(new RegExp("(?:^|; )" + COOKIE + "=([0-9a-f]{64})"));
  return m ? m[1] : null;
}

/* المستخدم الحالي من الجلسة، أو null */
export async function currentUser(req, env, now = Date.now()) {
  const token = readCookie(req);
  if (!token || !env.DB) return null;
  const row = await env.DB.prepare(
    "SELECT u.id, u.email, u.name, u.role, u.active FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?"
  ).bind(await sha(token), now).first();
  if (!row || !row.active) return null;
  if (row.role === "rep") row.scope = await scopeOf(env, row.id); // كورس الممثل (null = بلا صلاحيات إدارة)
  return row;
}

async function startSession(env, userId, req, now) {
  const token = rand(32);
  await env.DB.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)")
    .bind(await sha(token), userId, now + SESSION_MS).run();
  await env.DB.prepare("DELETE FROM sessions WHERE expires_at < ?").bind(now).run();
  return cookieHeader(token, req, SESSION_MS / 1000);
}

const publicUser = (u) => ({ id: u.id, email: u.email, name: u.name, role: u.role, scope: u.role === "rep" ? repScope(u) : u.role === "admin" ? "all" : null });
const adminList = (env) => String(env.ADMIN_EMAILS || "").toLowerCase().split(",").map((x) => x.trim()).filter(Boolean);

async function readJson(req) {
  if (!(req.headers.get("content-type") || "").includes("application/json")) return null;
  try { return await req.json(); } catch { return null; }
}

/* حماية CSRF: الطلبات المغيّرة يجب أن تأتي من نفس الموقع */
function sameOrigin(req) {
  const o = req.headers.get("origin");
  return !o || o === new URL(req.url).origin;
}

/* ---------- التحقق من رمز Google (ID token) ---------- */
const CERTS_URL = "https://www.googleapis.com/oauth2/v3/certs";
let certCache = { keys: null, exp: 0 };
async function googleKeys(opts, now) {
  if (certCache.keys && certCache.exp > now) return certCache.keys;
  const res = await (opts.fetch || fetch)(CERTS_URL);
  if (!res.ok) throw new Error("certs_unavailable");
  const keys = (await res.json()).keys || [];
  certCache = { keys, exp: now + 3600 * 1000 };
  return keys;
}

export async function verifyGoogleToken(token, clientId, opts = {}, now = Date.now()) {
  const parts = String(token || "").split(".");
  if (parts.length !== 3 || !clientId) return null;
  let header, payload;
  try {
    header = JSON.parse(dec.decode(b64u(parts[0])));
    payload = JSON.parse(dec.decode(b64u(parts[1])));
  } catch { return null; }
  if (header.alg !== "RS256" || !header.kid) return null;
  let keys = await googleKeys(opts, now);
  let jwk = keys.find((k) => k.kid === header.kid);
  if (!jwk) { certCache = { keys: null, exp: 0 }; keys = await googleKeys(opts, now); jwk = keys.find((k) => k.kid === header.kid); }
  if (!jwk) return null;
  const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64u(parts[2]), enc.encode(parts[0] + "." + parts[1]));
  if (!ok) return null;
  if (payload.iss !== "https://accounts.google.com" && payload.iss !== "accounts.google.com") return null;
  if (payload.aud !== clientId) return null;
  if (typeof payload.exp !== "number" || payload.exp * 1000 <= now) return null;
  if (payload.email_verified !== true && payload.email_verified !== "true") return null;
  if (typeof payload.sub !== "string" || !payload.sub || typeof payload.email !== "string") return null;
  return payload;
}

async function googleLogin(req, env, now, opts) {
  if (!env.GOOGLE_CLIENT_ID) return fail("not_configured", 503);
  const b = await readJson(req);
  if (!b || typeof b.credential !== "string") return fail("bad_request", 400);
  let p;
  try { p = await verifyGoogleToken(b.credential, env.GOOGLE_CLIENT_ID, opts, now); } catch { return fail("google_unavailable", 502); }
  if (!p) return fail("bad_token", 401);
  const email = p.email.toLowerCase();
  const name = String(p.name || email.split("@")[0]).trim().slice(0, 60) || "Medixa";
  const isAdmin = adminList(env).includes(email);

  let u = await env.DB.prepare("SELECT * FROM users WHERE google_sub = ?").bind(p.sub).first();
  if (!u) {
    const r = await env.DB.prepare("INSERT INTO users (google_sub, email, name, role, active, created_at) VALUES (?, ?, ?, ?, 1, ?)")
      .bind(p.sub, email, name, isAdmin ? "admin" : "student", now).run();
    u = { id: r.meta && r.meta.last_row_id, email, name, role: isAdmin ? "admin" : "student", active: 1 };
  } else {
    if (!u.active) return fail("disabled", 403);
    const role = isAdmin ? "admin" : u.role;
    await env.DB.prepare("UPDATE users SET email = ?, name = ?, role = ? WHERE id = ?").bind(email, name, role, u.id).run();
    u = { ...u, email, name, role };
  }
  const cookie = await startSession(env, u.id, req, now);
  // وقت آخر دخول للوحة الإدارة (العمود من migrations/0005؛ قبله يُتجاهل بلا خطأ)
  try { await env.DB.prepare("UPDATE users SET last_login_at = ? WHERE id = ?").bind(now, u.id).run(); } catch { /* لا شيء */ }
  await userEvent(env, u, "user_login", now);
  return json({ ok: true, user: publicUser(u) }, 200, { "set-cookie": cookie });
}


/* ---------- البريد وكلمة المرور (بطلب محمد 2026-12-21) ---------- */
const PW_ITER = 100000, PW_MAX_FAILS = 8, PW_MAX_IP = 60, PW_WINDOW = 15 * 60 * 1000;
async function pwHash(pw, saltHex, iter) {
  const salt = unhex(saltHex);
  const key = await crypto.subtle.importKey("raw", enc.encode(pw), "PBKDF2", false, ["deriveBits"]);
  return hex(new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: iter }, key, 256)));
}
function sameStr(a, b) { // مقارنة بزمن ثابت
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
async function setPassword(env, userId, pw, now) {
  const salt = rand(16);
  const hash = await pwHash(pw, salt, PW_ITER);
  await env.DB.prepare("INSERT INTO password_credentials (user_id, salt, hash, iterations, created_at) VALUES (?, ?, ?, ?, ?) " +
    "ON CONFLICT(user_id) DO UPDATE SET salt = excluded.salt, hash = excluded.hash, iterations = excluded.iterations, created_at = excluded.created_at")
    .bind(userId, salt, hash, PW_ITER, now).run();
}
const okEmail = (e) => typeof e === "string" && e.length <= 120 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
const okUser = (u) => typeof u === "string" && /^[a-z0-9_.-]{3,30}$/.test(u);
const okPw = (p) => typeof p === "string" && p.length >= 8 && p.length <= 100;
const ipOf = (req) => (req.headers.get("cf-connecting-ip") || "").slice(0, 60);
async function tooMany(env, keys, now) {
  try {
    for (const k of keys) {
      const r = await env.DB.prepare("SELECT n, reset_at FROM pw_attempts WHERE k = ?").bind(k).first();
      if (r && r.reset_at > now && r.n >= (k[0] === "e" ? PW_MAX_FAILS : PW_MAX_IP)) return true; // الـIP أوسع: عدة طلاب خلف شبكة واحدة (VPN/جوال)
    }
  } catch (e) { if (/no such table/i.test(String(e && e.message))) return false; throw e; }
  return false;
}
async function noteFail(env, keys, now) {
  for (const k of keys) {
    try {
      await env.DB.prepare("INSERT INTO pw_attempts (k, n, reset_at) VALUES (?, 1, ?) ON CONFLICT(k) DO UPDATE SET " +
        "n = CASE WHEN pw_attempts.reset_at <= ? THEN 1 ELSE pw_attempts.n + 1 END, reset_at = CASE WHEN pw_attempts.reset_at <= ? THEN excluded.reset_at ELSE pw_attempts.reset_at END")
        .bind(k, now + PW_WINDOW, now, now).run();
    } catch { /* لا شيء */ }
  }
}
async function finishLogin(env, req, u, now) {
  const cookie = await startSession(env, u.id, req, now);
  try { await env.DB.prepare("UPDATE users SET last_login_at = ? WHERE id = ?").bind(now, u.id).run(); } catch { /* لا شيء */ }
  await userEvent(env, u, "user_login", now);
  return json({ ok: true, user: publicUser(u) }, 200, { "set-cookie": cookie });
}
async function pwRegister(req, env, now) {
  const b = await readJson(req);
  if (!b) return fail("bad_request", 400);
  const ident = String(b.login || b.email || "").trim().toLowerCase();
  const isMail = okEmail(ident);
  const name = String(b.name || "").trim().replace(/\s+/g, " ").slice(0, 60);
  if (!isMail && !okUser(ident)) return fail("bad_login", 400);
  if (!okPw(b.password)) return fail("weak_password", 400);
  if (name.length < 2) return fail("bad_name", 400);
  const keys = ["r:" + ipOf(req)];
  if (await tooMany(env, keys, now)) return fail("too_many", 429);
  // البريد غير مُتحقَّق منه: لا نسمح بتسجيل بريد يملكه حساب آخر (Google أو كلمة مرور)
  const exist = await env.DB.prepare("SELECT id FROM users WHERE google_sub = ? OR (? <> '' AND lower(email) = ?)").bind("pw:" + ident, isMail ? ident : "", ident).first();
  if (exist) { await noteFail(env, keys, now); return fail("email_taken", 409); }
  // الدور دائماً student: حساب بريد غير مُتحقَّق لا يصير مشرفاً ولو طابق ADMIN_EMAILS
  const r = await env.DB.prepare("INSERT INTO users (google_sub, email, name, role, active, created_at) VALUES (?, ?, ?, 'student', 1, ?)")
    .bind("pw:" + ident, isMail ? ident : "", name, now).run();
  const u = { id: r.meta && r.meta.last_row_id, email: isMail ? ident : "", name, role: "student", active: 1 };
  await setPassword(env, u.id, b.password, now);
  await noteFail(env, keys, now); // يحدّ التسجيل الجماعي من عنوان واحد
  return finishLogin(env, req, u, now);
}
async function pwLogin(req, env, now) {
  const b = await readJson(req);
  if (!b || typeof b.password !== "string") return fail("bad_request", 400);
  const email = String(b.login || b.email || "").trim().toLowerCase();
  const keys = ["e:" + email, "i:" + ipOf(req)];
  if (await tooMany(env, keys, now)) return fail("too_many", 429);
  const row = await env.DB.prepare("SELECT u.*, c.salt, c.hash, c.iterations FROM users u JOIN password_credentials c ON c.user_id = u.id WHERE u.google_sub = ?")
    .bind("pw:" + email).first();
  // نحسب التجزئة دائماً كي لا يُعرف وجود الحساب من الزمن
  const got = await pwHash(b.password.slice(0, 100), row ? row.salt : "00".repeat(16), row ? row.iterations : PW_ITER);
  if (!row || !sameStr(got, row.hash)) { await noteFail(env, keys, now); return fail("bad_credentials", 401); }
  if (!row.active) return fail("disabled", 403);
  try { await env.DB.prepare("DELETE FROM pw_attempts WHERE k = ?").bind("e:" + email).run(); } catch { /* لا شيء */ }
  return finishLogin(env, req, row, now);
}
/* الطالب يغيّر كلمة مروره: الحالية إلزامية، والمحاولات محدودة كالدخول، وتُنهى جلساته الأخرى */
async function pwChange(req, user, env, now) {
  const b = await readJson(req);
  if (!b || typeof b.current !== "string") return fail("bad_request", 400);
  const row = await env.DB.prepare("SELECT u.google_sub, c.salt, c.hash, c.iterations FROM users u JOIN password_credentials c ON c.user_id = u.id WHERE u.id = ?").bind(user.id).first();
  if (!row || !String(row.google_sub).startsWith("pw:")) return fail("not_password_account", 400);
  if (!okPw(b.next)) return fail("weak_password", 400);
  const keys = ["e:" + String(row.google_sub).slice(3), "i:" + ipOf(req)];
  if (await tooMany(env, keys, now)) return fail("too_many", 429);
  if (!sameStr(await pwHash(b.current.slice(0, 100), row.salt, row.iterations), row.hash)) { await noteFail(env, keys, now); return fail("bad_credentials", 403); }
  if (b.next === b.current) return fail("same_password", 400);
  await setPassword(env, user.id, b.next, now);
  try { await env.DB.prepare("DELETE FROM pw_attempts WHERE k = ?").bind(keys[0]).run(); } catch { /* لا شيء */ }
  await env.DB.prepare("DELETE FROM sessions WHERE user_id = ? AND token_hash <> ?").bind(user.id, await sha(readCookie(req) || "")).run();
  await userEvent(env, user, "pw_change", now);
  return json({ ok: true });
}
/* المشرف: كلمة مرور مؤقتة لحساب بريد (لا خدمة بريد للاستعادة). تنهي كل جلساته. */
async function pwAdminReset(req, user, env, now) {
  const b = await readJson(req);
  const id = b && Number(b.id);
  if (!id) return fail("bad_request", 400);
  const t = await env.DB.prepare("SELECT id, name, google_sub FROM users WHERE id = ?").bind(id).first();
  if (!t) return fail("not_found", 404);
  if (!String(t.google_sub).startsWith("pw:")) return fail("not_password_account", 400);
  let temp;
  if (b.password !== undefined && b.password !== "") { // المشرف يختار الكلمة بنفسه
    if (!okPw(b.password)) return fail("weak_password", 400);
    temp = b.password;
  } else {
    const alphabet = "abcdefghjkmnpqrstuvwxyz23456789";
    const bytes = crypto.getRandomValues(new Uint8Array(10));
    temp = [...bytes].map((x) => alphabet[x % alphabet.length]).join("");
  }
  await setPassword(env, id, temp, now);
  await env.DB.prepare("DELETE FROM sessions WHERE user_id = ?").bind(id).run();
  try { await env.DB.prepare("DELETE FROM pw_attempts WHERE k = ?").bind("e:" + String(t.google_sub).slice(3)).run(); } catch { /* لا شيء */ }
  try {
    await env.DB.prepare("INSERT INTO audit_log (at, actor_id, actor_name, target_id, target_name, action, detail, result) VALUES (?, ?, ?, ?, ?, 'pw_reset', NULL, 'ok')")
      .bind(now, user.id, String(user.name || "").slice(0, 80), id, String(t.name || "").slice(0, 80)).run();
  } catch { /* لا شيء */ }
  return json({ ok: true, temp, login: String(t.google_sub).slice(3) });
}


/* ---------- حذف الحساب نهائياً من طرف صاحبه (بطلب محمد 2026-12-21) ----------
   يحذف كل ما يخص الحساب. ملف الدرجات الرسمي يبقى للجامعة لكنه يُفكّ عن الحساب. المشرف (ADMIN_EMAILS) لا يحذف نفسه من هنا. */
async function deleteAccount(req, user, env, now) {
  const b = await readJson(req);
  if (!b || b.confirm !== true) return fail("bad_request", 400);
  if (user.role === "admin") return fail("admin_cannot_delete", 403);
  const row = await env.DB.prepare("SELECT google_sub FROM users WHERE id = ?").bind(user.id).first();
  if (!row) return fail("not_found", 404);
  if (String(row.google_sub).startsWith("pw:")) { // حساب كلمة مرور: نطلبها للتأكيد
    const c = await env.DB.prepare("SELECT salt, hash, iterations FROM password_credentials WHERE user_id = ?").bind(user.id).first();
    const got = await pwHash(String(b.password || "").slice(0, 100), c ? c.salt : "00".repeat(16), c ? c.iterations : PW_ITER);
    if (!c || !sameStr(got, c.hash)) return fail("bad_credentials", 401);
  }
  const id = user.id;
  await wipeMine(env, id); // ملفاته الخاصة ودفاتره
  const run = async (sql, ...args) => { try { await env.DB.prepare(sql).bind(...args).run(); } catch { /* الجدول غير موجود في قاعدة قديمة */ } };
  for (const t of ["sessions", "user_data", "password_credentials", "profiles", "user_avatars", "usernames", "pdf_notes", "pdf_assets", "user_activity", "ai_quota",
    "chat_mutes", "chat_reads", "anatomy_progress", "rep_scopes", "push_subs", "grade_attempts", "dm_reads", "ai_messages", "ai_conversations", "ai_mistakes", "msg_typing", "msg_reactions", "chat_poll_votes", "msg_quiet", "dm_prefs"]) await run("DELETE FROM " + t + " WHERE user_id = ?", id);
  await run("DELETE FROM dm_calls WHERE caller_id = ? OR callee_id = ?", id, id);
  await dropKvWhere(env, "owner_id=?", id);
  await run("DELETE FROM msg_media_chunks WHERE owner_id = ?", id);
  await run("DELETE FROM msg_media WHERE owner_id = ?", id);
  await run("DELETE FROM msg_pins WHERE pinned_by = ?", id);
  await run("DELETE FROM chat_messages WHERE user_id = ?", id);
  await run("DELETE FROM chat_reports WHERE reporter_id = ?", id);
  await run("DELETE FROM dm_messages WHERE a_id = ? OR b_id = ?", id, id);
  await run("DELETE FROM dm_threads WHERE a_id = ? OR b_id = ?", id, id);
  await run("DELETE FROM dm_reads WHERE peer_id = ?", id);
  await run("DELETE FROM dm_blocks WHERE blocker_id = ? OR blocked_id = ?", id, id);
  await run("DELETE FROM dm_reports WHERE reporter_id = ? OR sender_id = ?", id, id);
  await run("DELETE FROM grade_people WHERE user_id = ? AND name = ''", id);
  await run("UPDATE grade_people SET user_id = NULL, linked_at = NULL WHERE user_id = ?", id);
  await run("DELETE FROM audit_log WHERE (actor_id = ? OR target_id = ?) AND action IN ('user_login', 'user_logout', 'pw_change')", id, id);
  await run("UPDATE audit_log SET actor_name = 'حساب محذوف' WHERE actor_id = ?", id);
  await run("UPDATE audit_log SET target_name = 'حساب محذوف' WHERE target_id = ?", id);
  await env.DB.prepare("DELETE FROM users WHERE id = ?").bind(id).run();
  return json({ ok: true }, 200, { "set-cookie": cookieHeader("", req, 0) });
}


/* المشرف: حذف حساب نهائياً مع كل بياناته (لا يُحذف المشرفون ولا حسابك). الدرجات المرفوعة تبقى لكن يُفك ربطها بالحساب. */
const WIPE = [
  ["sessions", "user_id"], ["user_data", "user_id"], ["push_subs", "user_id"], ["password_credentials", "user_id"],
  ["profiles", "user_id"], ["pdf_notes", "user_id"], ["pdf_assets", "user_id"], ["user_activity", "user_id"], ["ai_quota", "user_id"],
  ["chat_messages", "user_id"], ["chat_reports", "reporter_id"], ["chat_mutes", "user_id"], ["chat_reads", "user_id"], ["user_avatars", "user_id"], ["usernames", "user_id"],
  ["dm_messages", "a_id"], ["dm_messages", "b_id"], ["dm_threads", "a_id"], ["dm_threads", "b_id"],
  ["dm_reads", "user_id"], ["dm_reads", "peer_id"], ["dm_blocks", "blocker_id"], ["dm_blocks", "blocked_id"],
  ["dm_reports", "reporter_id"], ["dm_reports", "sender_id"], ["anatomy_progress", "user_id"], ["rep_scopes", "user_id"], ["grade_attempts", "user_id"],
  ["ai_messages", "user_id"], ["ai_conversations", "user_id"], ["ai_mistakes", "user_id"],
  ["msg_typing", "user_id"], ["msg_reactions", "user_id"], ["chat_poll_votes", "user_id"], ["msg_quiet", "user_id"], ["dm_prefs", "user_id"], ["dm_prefs", "peer_id"], ["msg_pins", "pinned_by"], ["msg_media_chunks", "owner_id"], ["msg_media", "owner_id"]
];
async function adminDeleteAccount(req, user, env, now) {
  const b = await readJson(req);
  const id = b && Number(b.id);
  if (!id || b.confirm !== true) return fail("bad_request", 400);
  if (id === user.id) return fail("self_locked", 409);
  const t = await env.DB.prepare("SELECT id, name, role FROM users WHERE id = ?").bind(id).first();
  if (!t) return fail("not_found", 404);
  if (t.role === "admin") return fail("admin_protected", 409);
  await wipeMine(env, id);
  for (const [tbl, col] of WIPE) {
    try { await env.DB.prepare("DELETE FROM " + tbl + " WHERE " + col + " = ?").bind(id).run(); } catch { /* جدول غير مطبَّق */ }
  }
  try { await env.DB.prepare("UPDATE grade_people SET user_id = NULL WHERE user_id = ?").bind(id).run(); } catch { /* لا شيء */ }
  await env.DB.prepare("DELETE FROM users WHERE id = ?").bind(id).run();
  try {
    await env.DB.prepare("INSERT INTO audit_log (at, actor_id, actor_name, target_id, target_name, action, detail, result) VALUES (?, ?, ?, ?, ?, 'account_delete', NULL, 'ok')")
      .bind(now, user.id, String(user.name || "").slice(0, 80), id, String(t.name || "").slice(0, 80)).run();
  } catch { /* لا شيء */ }
  return json({ ok: true });
}

/* حدث في سجل الحساب (يظهر للمشرف في تفاصيل الطالب فقط، لا في السجل العام). قبل 0005 يُتجاهل بلا خطأ. */
async function userEvent(env, u, action, now) {
  try {
    await env.DB.prepare("INSERT INTO audit_log (at, actor_id, actor_name, target_id, target_name, action, detail, result) VALUES (?, ?, ?, ?, ?, ?, NULL, 'ok')")
      .bind(now, u.id, String(u.name || u.email || "").slice(0, 80), u.id, String(u.name || "").slice(0, 80), action).run();
  } catch { /* لا شيء */ }
}

/* نبضة نشاط كل دقيقة من الصفحة المفتوحة: تزيد 60 ثانية على الموقع (وفي وضع الدراسة إن كانت الصفحة قارئاً أو دراسة). */
async function ping(req, user, env, now) {
  const b = await readJson(req);
  const study = !!b && b.mode === "study";
  const day = new Date(now).toISOString().slice(0, 10);
  try {
    await env.DB.prepare("INSERT INTO user_activity (user_id, day, site_s, study_s, last_at) VALUES (?, ?, 60, ?, ?) " +
      "ON CONFLICT(user_id, day) DO UPDATE SET site_s = site_s + 60, study_s = study_s + excluded.study_s, last_at = excluded.last_at WHERE excluded.last_at - user_activity.last_at >= 50000")
      .bind(user.id, day, study ? 60 : 0, now).run();
  } catch (e) { if (/no such table/i.test(String(e && e.message))) return fail("not_migrated", 503); }
  return json({ ok: true });
}

async function logout(req, env) {
  const token = readCookie(req);
  try { const u = await currentUser(req, env, Date.now()); if (u) await userEvent(env, u, "user_logout", Date.now()); } catch { /* لا شيء */ }
  if (token) await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(await sha(token)).run();
  return json({ ok: true }, 200, { "set-cookie": cookieHeader("", req, 0) });
}

async function syncGet(user, env) {
  const rows = await env.DB.prepare("SELECT k, v, t FROM user_data WHERE user_id = ?").bind(user.id).all();
  const data = {};
  for (const r of rows.results || []) {
    try { data[r.k] = { v: JSON.parse(r.v), t: r.t }; } catch { /* قيمة تالفة تُهمل */ }
  }
  return json({ ok: true, data });
}

async function syncPut(req, user, env) {
  const b = await readJson(req);
  if (!b || typeof b.items !== "object" || !b.items) return fail("bad_request", 400);
  const stmts = [];
  for (const k of Object.keys(b.items)) {
    if (!SYNC_KEYS.includes(k)) continue;
    const it = b.items[k];
    if (!it || typeof it.t !== "number") continue;
    const v = JSON.stringify(it.v === undefined ? null : it.v);
    if (v.length > MAX_VALUE) return fail("too_large", 413);
    // الأحدث يفوز: لا نكتب فوق قيمة أحدث منها
    stmts.push(env.DB.prepare(
      "INSERT INTO user_data (user_id, k, v, t) VALUES (?, ?, ?, ?) ON CONFLICT(user_id, k) DO UPDATE SET v = excluded.v, t = excluded.t WHERE excluded.t > user_data.t"
    ).bind(user.id, k, v, Math.floor(it.t)));
  }
  if (stmts.length) await env.DB.batch(stmts);
  return syncGet(user, env);
}

async function adminUsers(env) {
  const rows = await env.DB.prepare("SELECT id, email, name, role, active, created_at FROM users ORDER BY id").all();
  return json({ ok: true, users: rows.results || [] });
}

/* تعديل الحسابات انتقل إلى functions/_lib/admin.js (Step 53) مع حماية المشرف الحالي وآخر مشرف وسجل التغييرات */

/* ---------- التبليغات ---------- */
/* التبليغات: بلا صف في announcement_scope = للجميع؛ مع صف = لطلاب ذلك الكورس فقط.
   المسجَّل يرى العامة وتبليغات كورسه (ms.sem في حسابه)؛ المشرف يرى الكل؛ الممثل يرى كورسه أيضاً؛ الزائر يرسل ?sem= من جهازه. */
async function viewerSemesters(req, env, now) {
  const user = await currentUser(req, env, now).catch(() => null);
  if (user && user.role === "admin") return { all: true, user };
  const out = new Set();
  if (user) {
    const r = await env.DB.prepare("SELECT v FROM user_data WHERE user_id = ? AND k = 'ms.sem'").bind(user.id).first().catch(() => null);
    try { const v = r ? JSON.parse(r.v) : null; if (SEMESTERS.includes(v)) out.add(v); } catch { /* تالف */ }
    if (repScope(user) !== null) out.add(repScope(user));
  } else {
    const q = Number(new URL(req.url).searchParams.get("sem"));
    if (SEMESTERS.includes(q)) out.add(q);
  }
  return { all: false, sems: [...out], user };
}
// مدة التبليغ بالمفتاح من القائمة (انظر site/announce.html): ساعات أو أيام، والدائم بلا مدة
const ANN_DURATION = { "1h": 3600000, "6h": 6 * 3600000, "24h": 86400000, "3d": 3 * 86400000, "7d": 7 * 86400000, "30d": 30 * 86400000 };

async function announcementsList(req, env, now) {
  if (!env.DB) return json({ ok: true, items: [] });
  const v = await viewerSemesters(req, env, now);
  const user = await currentUser(req, env, now).catch(() => null);
  const archive = new URL(req.url).searchParams.get("archive") === "1"; // الأرشيف: كل التبليغات المنتهية
  let rows;
  try {
    rows = (await env.DB.prepare("SELECT a.id, a.title, a.body, a.author_name, a.created_at, s.semester, e.expires_at FROM announcements a LEFT JOIN announcement_scope s ON s.announcement_id = a.id LEFT JOIN announcement_expiry e ON e.announcement_id = a.id ORDER BY a.created_at DESC, a.id DESC LIMIT 200").all()).results || [];
  } catch {
    rows = (await env.DB.prepare("SELECT a.id, a.title, a.body, a.author_name, a.created_at, s.semester, NULL AS expires_at FROM announcements a LEFT JOIN announcement_scope s ON s.announcement_id = a.id ORDER BY a.created_at DESC, a.id DESC LIMIT 60").all().catch(() => ({ results: [] }))).results || [];
  }
  // ما شاهده هذا الطالب من التبليغات المنتهية: لا يظهر له بعد ذلك إلا في الأرشيف
  let seen = new Set();
  if (user) {
    try { seen = new Set(((await env.DB.prepare("SELECT announcement_id FROM announcement_seen WHERE user_id = ?").bind(user.id).all()).results || []).map((x) => x.announcement_id)); }
    catch { /* الجدول غير مطبَّق بعد */ }
  }
  const expired = (r) => r.expires_at != null && r.expires_at <= now;
  const items = rows.filter((r) => r.semester == null || v.all || v.sems.includes(r.semester))
    .filter((r) => (archive ? expired(r) : !expired(r) || (user && !seen.has(r.id))))
    .slice(0, 30)
    .map((r) => ({ id: r.id, title: r.title, body: r.body, by: r.author_name, at: r.created_at, semester: r.semester == null ? null : r.semester, expires: r.expires_at ?? null, expired: expired(r) }));
  return json({ ok: true, items });
}

/* الطالب شاهد تبليغات منتهية: لا تعود لصفحته الرئيسية */
async function announcementsSeen(req, user, env, now) {
  const b = await readJson(req);
  const ids = Array.isArray(b && b.ids) ? b.ids.filter((x) => Number.isSafeInteger(x) && x > 0).slice(0, 50) : [];
  for (const id of ids) {
    try { await env.DB.prepare("INSERT OR IGNORE INTO announcement_seen (announcement_id, user_id, seen_at) VALUES (?, ?, ?)").bind(id, user.id, now).run(); }
    catch { return fail("not_migrated", 503); }
  }
  return json({ ok: true });
}

async function announcementAdd(req, user, env, now, opts = {}) {
  const b = await readJson(req);
  if (!b) return fail("bad_request", 400);
  const title = String(b.title || "").trim();
  const body = String(b.body || "").trim();
  if (!title || title.length > MAX_TITLE || body.length > MAX_BODY) return fail("bad_request", 400);
  // الممثل ينشر لكورسه فقط مهما أرسل؛ المشرف يختار كورساً أو الجميع (null)
  let semester = null;
  if (user.role === "rep") semester = repScope(user);
  else if (b.semester !== undefined && b.semester !== null && b.semester !== "") {
    if (!SEMESTERS.includes(Number(b.semester))) return fail("bad_semester", 400);
    semester = Number(b.semester);
  }
  if (user.role === "rep" && semester === null) return fail("no_scope", 403);
  // المدة: بلا مدة = دائم. المدة المؤقتة تحتاج الجدول الجديد، وإلا يُرفض التبليغ بدل أن يصبح دائماً خطأً
  const dur = b.duration === undefined || b.duration === null || b.duration === "" || b.duration === "perm" ? null : b.duration;
  if (dur !== null && !ANN_DURATION[dur]) return fail("bad_duration", 400);
  const r = await env.DB.prepare("INSERT INTO announcements (title, body, author_id, author_name, created_at) VALUES (?, ?, ?, ?, ?)")
    .bind(title, body, user.id, user.name, now).run();
  const id = r.meta && r.meta.last_row_id;
  if (dur !== null) {
    try { await env.DB.prepare("INSERT INTO announcement_expiry (announcement_id, expires_at) VALUES (?, ?)").bind(id, now + ANN_DURATION[dur]).run(); }
    catch { await env.DB.prepare("DELETE FROM announcements WHERE id = ?").bind(id).run(); return fail("not_migrated", 503); }
  }
  if (semester !== null) {
    try { await env.DB.prepare("INSERT INTO announcement_scope (announcement_id, semester) VALUES (?, ?)").bind(id, semester).run(); }
    catch { await env.DB.prepare("DELETE FROM announcements WHERE id = ?").bind(id).run(); return fail("not_migrated", 503); } // لا يُنشر لكل الطلاب خطأً
  }
  // إشعار للمشتركين: كل الأجهزة أو أجهزة الكورس فقط (لا يؤخّر الرد؛ على Cloudflare عبر waitUntil)
  const msg = { ...announcementMessage({ id, title, body }), semester };
  const reach = await audience(env, msg).catch(() => 0); // عدد الأجهزة المشتركة التي سيصلها (يظهر لمن نشر)
  const task = notify(env, msg, opts.pushFetch || fetch).catch(() => null);
  if (opts.waitUntil) opts.waitUntil(task); else await task;
  return json({ ok: true, id, reach, semester });
}

async function announcementDelete(req, user, env) {
  const b = await readJson(req);
  if (!b || !Number.isInteger(b.id)) return fail("bad_request", 400);
  if (user.role === "rep") { // الممثل يحذف تبليغات كورسه فقط
    const s = await env.DB.prepare("SELECT semester FROM announcement_scope WHERE announcement_id = ?").bind(b.id).first().catch(() => null);
    if (!s || s.semester !== repScope(user)) return fail("forbidden", 403);
  }
  await env.DB.prepare("DELETE FROM announcements WHERE id = ?").bind(b.id).run();
  await env.DB.prepare("DELETE FROM announcement_scope WHERE announcement_id = ?").bind(b.id).run().catch(() => null);
  return json({ ok: true });
}

/* رفع بالحساب: يستعمله core.mjs عبر deps.account. الدور رافع أو ممثل أو مشرف، وطلبات POST من نفس الموقع فقط */
export function uploadAccount(env) {
  return async (req) => {
    if (!env.DB) return null;
    const o = req.headers.get("origin");
    if (req.method !== "GET" && o && o !== new URL(req.url).origin) return null;
    const u = await currentUser(req, env);
    if (!u || !UPLOAD_ROLES.includes(u.role)) return null;
    await loadCustomSubjects(env);
    if (u.role === "rep") { // ممثل الكورس: مواد كورسه فقط (يُفحص في core.mjs عند الرفع والتعديل والحذف)
      const s = repScope(u);
      return s !== null ? { name: u.name, semester: s, courses: Object.keys(COURSE_SEMESTERS).filter((id) => COURSE_SEMESTERS[id].semester === s) } : null;
    }
    return { name: u.name, courses: null };
  };
}

/* نقطة الدخول: يعيد null إن لم يكن المسار من اختصاصه */
export async function handleAuth(req, env, opts = {}) {
  const url = new URL(req.url);
  const p = url.pathname.replace(/\/+$/, "");
  const isAnn = p === "/api/announcements" || p === "/api/announcements/delete" || p === "/api/announcements/seen";
  if (!p.startsWith("/api/auth/") && p !== "/api/sync" && !isAnn) return null;
  const now = (opts.now || Date.now)();
  if (p === "/api/announcements" && req.method === "GET") return announcementsList(req, env, now);
  if (p === "/api/auth/config" && req.method === "GET") return json({ ok: true, googleClientId: env.GOOGLE_CLIENT_ID || "", ready: !!(env.DB && env.GOOGLE_CLIENT_ID), password: !!env.DB });
  if (!env.DB) return fail("not_configured", 503);

  if (req.method !== "GET" && !sameOrigin(req)) return fail("forbidden", 403);

  if (p === "/api/auth/google" && req.method === "POST") return googleLogin(req, env, now, opts);
  if (p === "/api/auth/register" && req.method === "POST") return pwRegister(req, env, now);
  if (p === "/api/auth/login" && req.method === "POST") return pwLogin(req, env, now);
  if (p === "/api/auth/logout" && req.method === "POST") return logout(req, env);

  const user = await currentUser(req, env, now);
  if (p === "/api/auth/me" && req.method === "GET") {
    if (!user) return fail("unauthorized", 401);
    let method = "google";
    try { const g = await env.DB.prepare("SELECT google_sub FROM users WHERE id = ?").bind(user.id).first(); if (g && String(g.google_sub).startsWith("pw:")) method = "password"; } catch { /* لا شيء */ }
    return json({ ok: true, user: { ...publicUser(user), method } });
  }
  if (!user) return fail("unauthorized", 401);

  if (p === "/api/auth/ping" && req.method === "POST") return ping(req, user, env, now);
  if (p === "/api/auth/password" && req.method === "POST") return pwChange(req, user, env, now);
  if (p === "/api/auth/delete" && req.method === "POST") return deleteAccount(req, user, env, now);
  if (p === "/api/sync" && req.method === "GET") return syncGet(user, env);
  if (p === "/api/sync" && req.method === "PUT") return syncPut(req, user, env);

  if (p === "/api/announcements/seen" && req.method === "POST") return announcementsSeen(req, user, env, now);
  if (isAnn && req.method === "POST") {
    if (!ANNOUNCE_ROLES.includes(user.role)) return fail("forbidden", 403);
    return p === "/api/announcements" ? announcementAdd(req, user, env, now, opts) : announcementDelete(req, user, env);
  }

  // مركز الإدارة: المشرف لكل شيء، وممثل الكورس لنسخة محصورة بكورسه (admin.js يقرر ما يُسمح له)
  if (user.role === "rep" && canManage(user) && p.startsWith("/api/auth/admin/")) {
    const res = await handleAdmin(req, env, user, p, opts);
    return res || fail("forbidden", 403);
  }
  if (user.role !== "admin") return fail("forbidden", 403); // كل ما بعده للمشرف فقط (قراءة وتعديل)
  if (p === "/api/auth/users" && req.method === "GET") return adminUsers(env);
  if (p === "/api/auth/admin/delete" && req.method === "POST") return adminDeleteAccount(req, user, env, now);
  if (p === "/api/auth/admin/resetpw" && req.method === "POST") return pwAdminReset(req, user, env, now);
  const res = await handleAdmin(req, env, user, p, opts);
  return res || fail("not_found", 404);
}
