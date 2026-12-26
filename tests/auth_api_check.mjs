// node --no-warnings tests/auth_api_check.mjs — دخول Google والجلسات والمزامنة والمشرف على قاعدة D1 وهمية.
import { readFileSync } from "node:fs";
import { handleAuth } from "../functions/_lib/auth.js";
import { createMockD1 } from "./mock_d1.mjs";
import { mint, otherKey, fakeFetch, CLIENT_ID } from "./google_token.mjs";

let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log("FAIL", m); } };
const env = { DB: createMockD1(), GOOGLE_CLIENT_ID: CLIENT_ID, ADMIN_EMAILS: "boss@x.com" };
const call = async (method, path, body, cookie, extra = {}, e = env) => {
  const headers = { "content-type": "application/json", ...(cookie ? { cookie } : {}), ...extra };
  const res = await handleAuth(new Request("https://medixa.test" + path, { method, headers, body: body ? JSON.stringify(body) : undefined }), e, { fetch: fakeFetch });
  const sc = res.headers.get("set-cookie");
  return { status: res.status, body: await res.json(), cookie: sc ? sc.split(";")[0] : null, raw: sc };
};
const login = async (claims, opts) => call("POST", "/api/auth/google", { credential: await mint(claims, opts) });

// الإعداد
let r = await call("GET", "/api/auth/config");
ok(r.body.googleClientId === CLIENT_ID && r.body.ready === true, "config exposes client id");
r = await call("GET", "/api/auth/config", null, null, {}, { DB: env.DB });
ok(r.body.ready === false, "config not ready without client id");
r = await call("POST", "/api/auth/google", { credential: "x" }, null, {}, { DB: env.DB });
ok(r.status === 503, "google login 503 when not configured");

// رموز مرفوضة
for (const [name, args] of [
  ["wrong audience", [{ aud: "other.apps.googleusercontent.com" }]],
  ["wrong issuer", [{ iss: "https://evil.com" }]],
  ["expired", [{ exp: Math.floor(Date.now() / 1000) - 10 }]],
  ["unverified email", [{ email_verified: false }]],
  ["unknown kid", [{}, { kid: "nope" }]],
  ["alg none", [{}, { alg: "none" }]],
  ["bad signature", [{}, { key: await otherKey() }]]
]) { r = await login(...args); ok(r.status === 401, "reject " + name + " got " + r.status); }
r = await call("POST", "/api/auth/google", { credential: "not.a.jwt" });
ok(r.status === 401, "reject garbage");
r = await call("POST", "/api/auth/google", {});
ok(r.status === 400, "missing credential");
ok(env.DB._db.prepare("select count(*) c from users").get().c === 0, "no user created by bad tokens");

// دخول ناجح
r = await login();
ok(r.status === 200 && r.body.user.role === "student" && r.body.user.email === "a@x.com", "login creates student");
ok(/HttpOnly/.test(r.raw) && /SameSite=Lax/.test(r.raw), "cookie flags");
const cookieA = r.cookie;
r = await login({ name: "Ali Renamed" });
ok(r.status === 200 && env.DB._db.prepare("select count(*) c from users").get().c === 1 && r.body.user.name === "Ali Renamed", "same sub reuses account, updates name");
r = await call("GET", "/api/auth/me", null, cookieA);
ok(r.status === 200 && r.body.user.email === "a@x.com", "me ok");
r = await call("GET", "/api/auth/me");
ok(r.status === 401, "me without cookie");
const cols = env.DB._db.prepare("pragma table_info(users)").all().map((c) => c.name).join(",");
ok(!/hash|salt|password/.test(cols), "no password columns: " + cols);

// المزامنة
r = await call("GET", "/api/sync");
ok(r.status === 401, "sync needs login");
r = await call("PUT", "/api/sync", { items: { "ms.fav": { v: ["a", "b"], t: 100 }, "evil.key": { v: 1, t: 1 } } }, cookieA);
ok(r.status === 200 && r.body.data["ms.fav"].v.length === 2 && !r.body.data["evil.key"], "sync put + allowlist");
r = await call("PUT", "/api/sync", { items: { "ms.fav": { v: ["old"], t: 50 } } }, cookieA);
ok(r.body.data["ms.fav"].v.length === 2, "older write does not overwrite");
r = await call("PUT", "/api/sync", { items: { "ms.fav": { v: ["new"], t: 200 } } }, cookieA);
ok(r.body.data["ms.fav"].v[0] === "new", "newer write wins");
r = await call("PUT", "/api/sync", { items: { "ms.study": { v: "x".repeat(300000), t: 1 } } }, cookieA);
ok(r.status === 413, "oversized value rejected");

// حماية الأصل
r = await call("POST", "/api/auth/google", { credential: await mint() }, null, { origin: "https://evil.test" });
ok(r.status === 403, "cross-origin POST blocked");

// المشرف
r = await call("GET", "/api/auth/users", null, cookieA);
ok(r.status === 403, "student cannot list users");
r = await login({ sub: "sub-boss", email: "Boss@x.com", name: "Boss" });
ok(r.body.user.role === "admin", "admin via ADMIN_EMAILS (case-insensitive)");
const cookieB = r.cookie;
r = await call("GET", "/api/auth/users", null, cookieB);
ok(r.status === 200 && r.body.users.length === 2 && !("google_sub" in r.body.users[0]) , "admin lists users without google_sub");
r = await call("POST", "/api/auth/user", { id: 1, active: false }, cookieB);
ok(r.status === 200, "admin disables");
r = await call("GET", "/api/auth/me", null, cookieA);
ok(r.status === 401, "disabled user's session dies");
r = await login();
ok(r.status === 403 && r.body.error === "disabled", "disabled user cannot login");
await call("POST", "/api/auth/user", { id: 1, active: true }, cookieB);
r = await login();
ok(r.status === 200, "re-enabled user logs in");

// الأدوار والتبليغات
const stuCookie = r.cookie;
r = await call("POST", "/api/auth/user", { id: 1, role: "rep" }, stuCookie);
ok(r.status === 403, "student cannot set roles");
r = await call("POST", "/api/auth/user", { id: 1, role: "admin" }, cookieB);
ok(r.status === 400 && r.body.error === "bad_role", "admin role cannot be granted from the panel");
r = await call("POST", "/api/auth/user", { id: 1, role: "king" }, cookieB);
ok(r.status === 400, "unknown role rejected");
r = await call("POST", "/api/auth/user", { id: 2, role: "student" }, cookieB);
ok(r.status === 409 && r.body.error === "admin_locked", "admin account role is locked");
r = await call("POST", "/api/auth/user", { id: 99, role: "rep" }, cookieB);
ok(r.status === 404, "role for missing user");
r = await call("POST", "/api/announcements", { title: "x" }, stuCookie);
ok(r.status === 403, "student cannot post announcements");
r = await call("POST", "/api/announcements", { title: "x" });
ok(r.status === 401, "anonymous cannot post announcements");
r = await call("GET", "/api/announcements");
ok(r.status === 200 && r.body.items.length === 0, "announcements are public and empty at first");
r = await call("POST", "/api/auth/user", { id: 1, role: "uploader" }, cookieB);
ok(r.status === 200, "admin makes an uploader");
r = await call("GET", "/api/auth/me", null, stuCookie);
ok(r.body.user.role === "uploader", "role shows in /me");
r = await call("POST", "/api/announcements", { title: "x" }, stuCookie);
ok(r.status === 403, "uploader cannot post announcements");
r = await call("POST", "/api/auth/user", { id: 1, role: "rep" }, cookieB);
r = await call("POST", "/api/announcements", { title: "قبل الكورس" }, stuCookie);
ok(r.status === 403 && r.body.error === "no_scope", "rep without a course cannot post");
r = await call("POST", "/api/auth/user", { id: 1, role: "rep", scope: 7 }, cookieB);
ok(r.status === 400 && r.body.error === "bad_scope", "bad rep course rejected");
r = await call("POST", "/api/auth/user", { id: 1, role: "rep", scope: 3 }, cookieB);
ok(r.status === 200 && r.body.user.scope === 3, "admin assigns rep to course 3");
r = await call("GET", "/api/auth/me", null, stuCookie);
ok(r.body.user.scope === 3, "rep scope shows in /me");
r = await call("POST", "/api/announcements", { title: "", body: "b" }, stuCookie);
ok(r.status === 400, "empty title rejected");
r = await call("POST", "/api/announcements", { title: "t".repeat(121) }, stuCookie);
ok(r.status === 400, "long title rejected");
r = await call("POST", "/api/announcements", { title: "موعد الامتحان", body: "الأحد القادم" }, stuCookie, { origin: "https://evil.test" });
ok(r.status === 403, "cross-origin announcement blocked");
r = await call("POST", "/api/announcements", { title: "موعد الامتحان", body: "الأحد القادم" }, stuCookie);
ok(r.status === 200 && r.body.id, "rep posts an announcement");
const annId = r.body.id;
r = await call("GET", "/api/announcements");
ok(r.body.items.length === 0, "course announcement hidden from a guest of no course");
r = await call("GET", "/api/announcements?sem=2");
ok(r.body.items.length === 0, "course 3 announcement hidden from course 2 guest");
r = await call("GET", "/api/announcements?sem=3");
ok(r.body.items.length === 1 && r.body.items[0].title === "موعد الامتحان" && r.body.items[0].by.length > 0 && r.body.items[0].semester === 3, "announcement is listed with author");
ok(!("author_id" in r.body.items[0]), "author id not exposed");
r = await call("GET", "/api/announcements", null, null, {}, { DB: undefined });
ok(r.status === 200 && r.body.items.length === 0, "announcements empty without DB");
r = await call("POST", "/api/announcements/delete", { id: annId }, cookieB);
ok(r.status === 200, "admin deletes an announcement");
r = await call("GET", "/api/announcements");
ok(r.body.items.length === 0, "announcement removed");

// خروج
r = await call("POST", "/api/auth/logout", null, cookieB);
r = await call("GET", "/api/auth/me", null, cookieB);
ok(r.status === 401, "logout kills session");


// ---------- بريد وكلمة مرور ----------
const pw = (path, body, ip = "1.1.1.1") => call("POST", path, body, null, { "cf-connecting-ip": ip });
r = await call("GET", "/api/auth/config");
ok(r.body.password === true, "config password flag");
r = await pw("/api/auth/register", { email: "ab", name: "Ali", password: "longenough1" });
ok(r.status === 400 && r.body.error === "bad_login", "register bad login");
r = await pw("/api/auth/register", { email: "a@x.com", name: "Ali", password: "short" });
ok(r.status === 400 && r.body.error === "weak_password", "register weak password");
r = await pw("/api/auth/register", { email: "Ali@X.com", name: "Ali Test", password: "correct-horse" }, "2.2.2.2");
ok(r.status === 200 && r.cookie && r.body.user.role === "student", "register ok + session");
const pwCookie = r.cookie;
r = await call("GET", "/api/auth/me", null, pwCookie);
ok(r.status === 200 && r.body.user.email === "ali@x.com", "pw session works");
ok(!env.DB._db.prepare("select hash from password_credentials").get().hash.includes("correct"), "hash not plain");
r = await pw("/api/auth/register", { email: "ali@x.com", name: "Other", password: "another-pass1" }, "3.3.3.3");
ok(r.status === 409, "duplicate email rejected");
r = await pw("/api/auth/register", { login: "Sara_01", name: "Sara", password: "username-pass1" }, "3.3.3.4");
ok(r.status === 200 && r.body.user.email === "", "register by username");
r = await pw("/api/auth/login", { login: "sara_01", password: "username-pass1" }, "3.3.3.5");
ok(r.status === 200, "login by username (case-insensitive)");
// تقدم حساب كلمة المرور يُحفظ ويعود بعد الخروج والدخول من جديد
{
  const sc = r.cookie;
  let q = await call("PUT", "/api/sync", { items: { "ms.fav": { v: ["pwfav"], t: 300 }, "ms.read": { v: { x: [1, 2] }, t: 300 } } }, sc);
  ok(q.status === 200, "pw account sync PUT");
  await call("POST", "/api/auth/logout", null, sc);
  q = await pw("/api/auth/login", { login: "SARA_01", password: "username-pass1" }, "3.3.3.9");
  const sc2 = q.cookie;
  q = await call("GET", "/api/sync", null, sc2);
  ok(q.status === 200 && JSON.stringify(q.body).includes("pwfav") && JSON.stringify(q.body).includes("ms.read"), "pw account progress survives re-login");
}
r = await pw("/api/auth/register", { login: "sara_01", name: "Sara2", password: "username-pass1" }, "3.3.3.6");
ok(r.status === 409, "duplicate username rejected");
r = await pw("/api/auth/register", { login: "a b", name: "X", password: "username-pass1" }, "3.3.3.7");
ok(r.status === 400, "bad username rejected");
// بريد مطابق لمشرف: لا يصير مشرفاً
r = await pw("/api/auth/register", { email: "boss@x.com", name: "Fake", password: "another-pass1" }, "4.4.4.4");
ok(r.status === 409 || (r.status === 200 && r.body.user.role === "student"), "admin email via password never admin");
r = await pw("/api/auth/login", { email: "ali@x.com", password: "wrong-password" }, "5.5.5.5");
ok(r.status === 401 && r.body.error === "bad_credentials", "wrong password");
r = await pw("/api/auth/login", { email: "nobody@x.com", password: "whatever123" }, "5.5.5.5");
ok(r.status === 401 && r.body.error === "bad_credentials", "unknown email same error");
r = await pw("/api/auth/login", { email: "ali@x.com", password: "correct-horse" }, "6.6.6.6");
ok(r.status === 200 && r.cookie, "login ok");
for (let i = 0; i < 8; i++) await pw("/api/auth/login", { email: "ali@x.com", password: "nope-nope-" + i }, "7.7." + i + ".1");
r = await pw("/api/auth/login", { email: "ali@x.com", password: "correct-horse" }, "8.8.8.8");
ok(r.status === 429, "locked after repeated failures");
// إعادة تعيين المشرف
const adm = await login({ email: "boss@x.com", sub: "boss-sub", name: "Boss" });
const uid = env.DB._db.prepare("select id from users where email = ?").get("ali@x.com").id;
r = await call("POST", "/api/auth/admin/resetpw", { id: uid }, adm.cookie);
ok(r.status === 200 && r.body.temp && r.body.temp.length === 10, "admin reset returns temp");
r = await call("GET", "/api/auth/me", null, pwCookie);
ok(r.status === 401, "reset ends sessions");
env.DB._db.prepare("delete from pw_attempts").run();
r = await pw("/api/auth/login", { email: "ali@x.com", password: "correct-horse" }, "9.9.9.9");
ok(r.status === 401, "old password dead after reset");
r = await pw("/api/auth/login", { email: "ali@x.com", password: "x" }, "9.9.9.9");
const ro = await call("POST", "/api/auth/admin/resetpw", { id: uid }, pwCookie);
ok(ro.status === 401, "non-admin cannot reset");

// ---------- حذف الحساب ----------
r = await pw("/api/auth/register", { login: "todelete", name: "Del Me", password: "delete-me-123" }, "11.1.1.1");
const delCookie = r.cookie, delId = r.body.user.id;
await call("PUT", "/api/sync", { items: { "ms.fav": { v: ["a"], t: Date.now() } } }, delCookie);
r = await call("GET", "/api/auth/me", null, delCookie);
ok(r.body.user.method === "password", "me reports method password");
r = await call("POST", "/api/auth/delete", { confirm: true, password: "wrong" }, delCookie);
ok(r.status === 401, "delete needs right password");
r = await call("POST", "/api/auth/delete", { password: "delete-me-123" }, delCookie);
ok(r.status === 400, "delete needs confirm");
r = await call("POST", "/api/auth/delete", { confirm: true, password: "delete-me-123" }, delCookie);
ok(r.status === 200, "delete ok");
const left = (t, c = "user_id") => env.DB._db.prepare("select count(*) n from " + t + " where " + c + " = ?").get(delId).n;
ok(env.DB._db.prepare("select count(*) n from users where id = ?").get(delId).n === 0, "user row gone");
ok(left("sessions") + left("user_data") + left("password_credentials") === 0, "user data gone");
r = await call("GET", "/api/auth/me", null, delCookie);
ok(r.status === 401, "session dead after delete");
r = await pw("/api/auth/login", { login: "todelete", password: "delete-me-123" }, "11.1.1.2");
ok(r.status === 401, "cannot login after delete");
r = await pw("/api/auth/register", { login: "todelete", name: "Again", password: "delete-me-123" }, "11.1.1.3");
ok(r.status === 200, "username reusable after delete");
r = await call("POST", "/api/auth/delete", { confirm: true }, adm.cookie);
ok(r.status === 403, "admin cannot self-delete");

// حذف حساب
const wipe1 = await pw("/api/auth/register", { login: "adminwipe", name: "To Delete", password: "delete-me-123" }, "11.1.1.1");
const wipeId = wipe1.body.user.id;
r = await call("POST", "/api/auth/admin/delete", { id: wipeId, confirm: true }, wipe1.cookie);
ok(r.status === 403 || r.status === 401, "student cannot delete");
r = await call("POST", "/api/auth/admin/delete", { id: wipeId }, adm.cookie);
ok(r.status === 400, "delete needs confirm");
r = await call("POST", "/api/auth/admin/delete", { id: wipeId, confirm: true }, adm.cookie);
ok(r.status === 200, "admin deletes account");
ok(!env.DB._db.prepare("select 1 x from users where id = ?").get(wipeId), "user row gone");
ok(!env.DB._db.prepare("select 1 x from password_credentials where user_id = ?").get(wipeId), "credentials gone");
r = await pw("/api/auth/login", { login: "adminwipe", password: "delete-me-123" }, "11.1.1.2");
ok(r.status === 401, "deleted account cannot login");
const admRow = env.DB._db.prepare("select id from users where email = ?").get("boss@x.com");
r = await call("POST", "/api/auth/admin/delete", { id: admRow.id, confirm: true }, adm.cookie);
ok(r.status === 409, "cannot delete admin/self");

// المشرف يختار كلمة المرور + اسم المستخدم يظهر في القائمة
const chosen = await pw("/api/auth/register", { login: "chooseme", name: "Choose Me", password: "first-pass-1" }, "12.1.1.1");
r = await call("POST", "/api/auth/admin/resetpw", { id: chosen.body.user.id, password: "short" }, adm.cookie);
ok(r.status === 400, "admin chosen password too short");
r = await call("POST", "/api/auth/admin/resetpw", { id: chosen.body.user.id, password: "Chosen-Pass-9" }, adm.cookie);
ok(r.status === 200 && r.body.temp === "Chosen-Pass-9" && r.body.login === "chooseme", "admin sets chosen password");
r = await pw("/api/auth/login", { login: "chooseme", password: "Chosen-Pass-9" }, "12.1.1.2");
ok(r.status === 200, "login with admin-chosen password");
r = await call("GET", "/api/auth/admin/users", null, adm.cookie);
const row = r.body.users && r.body.users.find((u) => u.id === chosen.body.user.id);
ok(row && row.email === "@chooseme" && row.pw === true, "admin list shows username " + JSON.stringify(row && { e: row.email, pw: row.pw }));

// الطالب يغيّر كلمة مروره
const s1 = await pw("/api/auth/login", { login: "chooseme", password: "Chosen-Pass-9" }, "12.1.1.3"), s2 = await pw("/api/auth/login", { login: "chooseme", password: "Chosen-Pass-9" }, "12.1.1.4");
r = await call("POST", "/api/auth/password", { current: "Chosen-Pass-9", next: "short" }, s1.cookie); ok(r.status === 400 && r.body.error === "weak_password", "new password too short");
r = await call("POST", "/api/auth/password", { current: "wrong-one", next: "My-New-Pass-1" }, s1.cookie); ok(r.status === 403 && r.body.error === "bad_credentials", "wrong current password");
r = await call("POST", "/api/auth/password", { current: "Chosen-Pass-9", next: "Chosen-Pass-9" }, s1.cookie); ok(r.body.error === "same_password", "same password refused");
r = await call("POST", "/api/auth/password", { current: "Chosen-Pass-9", next: "My-New-Pass-1" }, s1.cookie); ok(r.status === 200, "password changed " + JSON.stringify(r.body));
ok((await call("GET", "/api/auth/me", null, s1.cookie)).status === 200 && (await call("GET", "/api/auth/me", null, s2.cookie)).status === 401, "this session stays, others end");
ok((await pw("/api/auth/login", { login: "chooseme", password: "Chosen-Pass-9" }, "12.1.1.5")).status === 401 && (await pw("/api/auth/login", { login: "chooseme", password: "My-New-Pass-1" }, "12.1.1.6")).status === 200, "only the new password works");
r = await call("POST", "/api/auth/password", { current: "x", next: "My-New-Pass-1" }, adm.cookie); ok(r.status === 400 && r.body.error === "not_password_account", "google account has no password");
for (let i = 0; i < 9; i++) r = await call("POST", "/api/auth/password", { current: "guess" + i, next: "My-New-Pass-2" }, s1.cookie);
ok(r.status === 429, "guessing is limited"); ok((await call("POST", "/api/auth/password", { current: "a", next: "My-New-Pass-2" })).status === 401, "needs login");

// ===== مدة التبليغ: ينتهي ثم يذهب للأرشيف، ويبقى للطالب حتى يشاهده =====
env.DB._db.exec(readFileSync(new URL("../migrations/0045_announcement_expiry.sql", import.meta.url), "utf8"));
r = await call("POST", "/api/announcements", { title: "مدة ساعة", body: "مؤقت", duration: "1h" }, stuCookie);
ok(r.status === 200, "المدة المؤقتة تُقبل");
const tempId = r.body.id;
r = await call("POST", "/api/announcements", { title: "مدة خاطئة", duration: "5m" }, stuCookie);
ok(r.status === 400 && r.body.error === "bad_duration", "مدة غير معروفة تُرفض");
r = await call("POST", "/api/announcements", { title: "دائم", body: "بلا مدة" }, stuCookie);
ok(r.status === 200, "بلا مدة = دائم");
const permId = r.body.id;
r = await call("GET", "/api/announcements?sem=3");
ok(r.body.items.length === 2 && r.body.items.every((x) => x.expired === false), "قبل الانتهاء: كلاهما يظهر");
ok(r.body.items.find((x) => x.id === tempId).expires > Date.now(), "المؤقت له وقت انتهاء");
ok(r.body.items.find((x) => x.id === permId).expires === null, "الدائم بلا وقت انتهاء");
// نُنهي المؤقت الآن
env.DB._db.prepare("UPDATE announcement_expiry SET expires_at = ? WHERE announcement_id = ?").run(Date.now() - 1000, tempId);
r = await call("GET", "/api/announcements?sem=3");
ok(!r.body.items.some((x) => x.id === tempId), "بعد الانتهاء: لا يظهر للزائر");
r = await call("GET", "/api/announcements?sem=3", null, stuCookie);
ok(r.body.items.some((x) => x.id === tempId && x.expired === true), "لكن يبقى للطالب الذي لم يشاهده");
r = await call("POST", "/api/announcements/seen", { ids: [tempId] });
ok(r.status === 401, "المشاهدة تحتاج تسجيل الدخول");
r = await call("POST", "/api/announcements/seen", { ids: [tempId] }, stuCookie);
ok(r.status === 200, "الطالب يشاهد التبليغ");
r = await call("GET", "/api/announcements?sem=3", null, stuCookie);
ok(!r.body.items.some((x) => x.id === tempId) && r.body.items.some((x) => x.id === permId), "بعد المشاهدة يختفي من الرئيسية والدائم يبقى");
r = await call("GET", "/api/announcements?archive=1&sem=3");
ok(r.body.items.length === 1 && r.body.items[0].id === tempId, "المنتهي في الأرشيف للجميع");
ok((await call("GET", "/api/announcements?archive=1&sem=2")).body.items.length === 0, "الأرشيف يحترم الكورس");
r = await call("POST", "/api/announcements/delete", { id: tempId }, stuCookie);
ok(r.status === 200, "الممثل يحذف تبليغ كورسه من الأرشيف");
await call("POST", "/api/announcements/delete", { id: permId }, stuCookie);

console.log(fails ? fails + " failures" : "AUTH API OK");
process.exit(fails ? 1 : 0);
