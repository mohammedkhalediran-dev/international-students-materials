// node --no-warnings tests/auth_api_check.mjs — دخول Google والجلسات والمزامنة والمشرف على قاعدة D1 وهمية.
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
ok(r.body.chat === false, "config says chat is off without CHAT_ENABLED");
r = await call("GET", "/api/auth/config", null, null, {}, { DB: env.DB, CHAT_ENABLED: "1" });
ok(r.body.chat === true, "config says chat is on with CHAT_ENABLED=1 and DB");
r = await call("GET", "/api/auth/config", null, null, {}, { CHAT_ENABLED: "1" });
ok(r.body.chat === false, "config says chat is off without DB (chat would answer 503)");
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
r = await call("POST", "/api/auth/user", { id: 2, active: false }, cookieB);
ok(r.status === 409 && r.body.error === "self_locked", "admin cannot disable own account");
r = await call("GET", "/api/auth/me", null, cookieB);
ok(r.status === 200, "admin session survives refused self-disable");
r = await call("GET", "/api/auth/users", null, cookieB);
ok(((r.body.users || []).find((u) => u.id === 2) || {}).active === 1, "admin stays active after refused self-disable");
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
ok(r.body.items.length === 1 && r.body.items[0].title === "موعد الامتحان" && r.body.items[0].by.length > 0, "announcement is listed with author");
ok(!("author_id" in r.body.items[0]), "author id not exposed");
r = await call("GET", "/api/announcements", null, null, {}, { DB: undefined });
ok(r.status === 200 && r.body.items.length === 0, "announcements empty without DB");
r = await call("POST", "/api/announcements/delete", { id: annId }, cookieB);
ok(r.status === 200, "admin deletes an announcement");
r = await call("GET", "/api/announcements");
ok(r.body.items.length === 0, "announcement removed");

// سحب صلاحية المشرف عند إزالة بريده من ADMIN_EMAILS
const envNoBoss = { ...env, ADMIN_EMAILS: "someone-else@x.com" };
r = await call("POST", "/api/auth/google", { credential: await mint({ sub: "sub-boss", email: "Boss@x.com", name: "Boss" }) }, null, {}, envNoBoss);
ok(r.status === 200 && r.body.user.role === "student", "removed admin email loses admin role at next login, got " + (r.body.user && r.body.user.role));
ok(env.DB._db.prepare("select role from users where google_sub = 'sub-boss'").get().role === "student", "stored role demoted in DB");
r = await call("GET", "/api/auth/users", null, r.cookie);
ok(r.status === 403, "demoted admin cannot list users");

// سحب صلاحية المشرف فوراً دون انتظار دخوله التالي (قاعدة جديدة منفصلة)
{
  const db = createMockD1();
  const e1 = { DB: db, GOOGLE_CLIENT_ID: CLIENT_ID, ADMIN_EMAILS: "old@x.com,new@x.com" };
  const lg = async (claims, e) => call("POST", "/api/auth/google", { credential: await mint(claims) }, null, {}, e);
  const oldC = (await lg({ sub: "sub-old", email: "old@x.com", name: "Old" }, e1)).cookie;
  const newC = (await lg({ sub: "sub-new", email: "new@x.com", name: "New" }, e1)).cookie;
  const oldId = db._db.prepare("select id from users where google_sub='sub-old'").get().id;
  ok((await call("GET", "/api/auth/users", null, oldC, {}, e1)).status === 200, "old admin works while listed");
  const e2 = { ...e1, ADMIN_EMAILS: "new@x.com" }; // أُزيل old@x.com ولم يدخل من جديد
  r = await call("GET", "/api/auth/users", null, oldC, {}, e2);
  ok(r.status === 403, "removed admin loses admin power without re-login, got " + r.status);
  r = await call("GET", "/api/auth/me", null, oldC, {}, e2);
  ok(r.status === 200 && r.body.user.role === "student", "removed admin shows as student in /me, got " + (r.body.user && r.body.user.role));
  r = await call("GET", "/api/auth/users", null, newC, {}, e2);
  ok(((r.body.users || []).find((u) => u.id === oldId) || {}).role === "student", "users list shows the removed admin as student (so the panel can set a role)");
  r = await call("POST", "/api/auth/user", { id: oldId, role: "uploader" }, newC, {}, e2);
  ok(r.status === 200, "other admin can change a removed admin's role (no admin_locked), got " + r.status + " " + r.body.error);
  ok(db._db.prepare("select role from users where id=?").get(oldId).role === "uploader", "removed admin's role stored as uploader");
  r = await call("POST", "/api/auth/user", { id: db._db.prepare("select id from users where google_sub='sub-new'").get().id, role: "student" }, newC, {}, e2);
  ok(r.status === 409 && r.body.error === "admin_locked", "listed admin stays locked");
  const e3 = { ...e1, ADMIN_EMAILS: "" }; // بلا قائمة مشرفين: لا مشرف أبداً
  r = await call("GET", "/api/auth/users", null, newC, {}, e3);
  ok(r.status === 403, "empty ADMIN_EMAILS means no admin power, got " + r.status);
}

// خروج
r = await call("POST", "/api/auth/logout", null, cookieB);
r = await call("GET", "/api/auth/me", null, cookieB);
ok(r.status === 401, "logout kills session");

console.log(fails ? fails + " failures" : "AUTH API OK");
process.exit(fails ? 1 : 0);
