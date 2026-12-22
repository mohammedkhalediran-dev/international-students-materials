// node --no-warnings tests/username_check.mjs — اسم المستخدم: القواعد والتفرّد وحجز الاسم السابق والبحث به وحذفه مع الحساب.
import { handleAuth, currentUser } from "../functions/_lib/auth.js";
import { handleAvatar } from "../functions/_lib/avatar.js";
import { handleDm } from "../functions/_lib/dm.js";
import { problem, ideas, normalize } from "../functions/_lib/username.js";
import { createMockD1 } from "./mock_d1.mjs";
import { mint, fakeFetch, CLIENT_ID } from "./google_token.mjs";
let fails = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { fails++; console.log("FAIL", m); } };
const MIN = 60000, DAY = 864e5; let now = Date.now();
const make = async (tables) => {
  const env = { DB: createMockD1(), GOOGLE_CLIENT_ID: CLIENT_ID, ADMIN_EMAILS: "boss@x.com" };
  for (const t of tables) env.DB.applyLoose(t);
  const auth = (path, body, cookie) => handleAuth(new Request("https://m.test/api/auth/" + path, { method: "POST", headers: { "content-type": "application/json", ...(cookie ? { cookie } : {}) }, body: JSON.stringify(body) }), env, { fetch: fakeFetch });
  const login = async (sub, name) => {
    const k = (await auth("google", { credential: await mint({ sub, email: sub + "@x.com", name }) })).headers.get("set-cookie").split(";")[0];
    env.DB._db.prepare("UPDATE sessions SET expires_at = ?").run(Date.now() + 400 * DAY); return k; // الفحص يتقدم بالزمن أكثر من عمر الجلسة
  };
  const call = async (cookie, body, q = "", h = {}) => {
    const r = await handleAvatar(new Request("https://m.test/api/profile/username" + q, { method: body ? "POST" : "GET", headers: { ...(cookie ? { cookie } : {}), ...h }, body: body ? JSON.stringify(body) : undefined }), env, { currentUser, now: () => now });
    return { s: r.status, b: await r.json() };
  };
  const people = async (cookie, q) => (await (await handleDm(new Request("https://m.test/api/dm/people?q=" + encodeURIComponent(q), { headers: { cookie } }), env, { currentUser, now: () => now })).json()).items || [];
  return { env, auth, login, call, people, db: env.DB._db };
};
// القواعد
ok(normalize(" @Ali.Hassan ") === "ali.hassan", "normalize");
for (const [v, e] of [["ab", "short"], ["a".repeat(21), "long"], ["علي", "chars"], ["ali hassan", "chars"], ["ali-h", "chars"], ["1ali", "start"], ["_ali", "start"], ["ali..h", "dots"], ["ali_", "dots"], ["admin", "reserved"], ["medixa_team", "reserved"], ["a.d.m.i.n", "reserved"], ["support1", "reserved"], ["ali.hassan", ""], ["ali_99", ""], ["helpful_ali", ""]]) ok(problem(v) === e, `rule ${v} -> ${problem(v)}`);
ok(problem("medixa", "admin") === "", "admin may take an official name");
ok(ideas("Ali Hassan", 7)[0] === "ali.hassan" && ideas("علي حسن", 7).join() === "med7,dr7", "ideas");

const e = await make(["0014_avatar", "0015_dm", "0022_password_auth", "0035_usernames"]);
const a = await e.login("a", "Ali Hassan"), b = await e.login("b", "Ali Hassan"), c = await e.login("c", "Sara Karim");
let r = await e.call(null); ok(r.s === 401, "guest refused");
r = await e.call(a); ok(r.s === 200 && r.b.username === "" && r.b.suggestions[0] === "ali.hassan" && r.b.suggestions.length === 3, "new account gets suggestions, no name is taken for them");
r = await e.call(a, { name: "@Ali.Hassan" }); ok(r.s === 200 && r.b.username === "ali.hassan", "claim, stored lower case");
r = await e.call(b); ok(!r.b.suggestions.includes("ali.hassan"), "taken name is not suggested");
r = await e.call(b, { name: "ALI.hassan" }); ok(r.s === 409 && r.b.error === "taken", "unique regardless of case");
r = await e.call(b, null, "?check=ali.hassan"); ok(r.b.free === false, "check: taken");
r = await e.call(a, null, "?check=ali.hassan"); ok(r.b.free === true, "check: own name is fine");
r = await e.call(b, null, "?check=admin"); ok(r.b.free === false && r.b.error === "reserved", "check: reserved");
r = await e.call(b, { name: "ali_b" }, "", { origin: "https://evil.test" }); ok(r.s === 403, "cross-origin refused");
r = await e.call(b, { name: 5 }); ok(r.s === 400, "bad body");
// تصحيح خلال دقائق السماح، ثم انتظار 7 أيام
now += 5 * MIN; r = await e.call(a, { name: "ali.hasan" }); ok(r.s === 200, "typo fix within grace");
r = await e.call(b, null, "?check=ali.hassan"); ok(r.b.free === true, "typo is not held");
now += 20 * MIN; r = await e.call(a, { name: "ali_h" }); ok(r.s === 429 && r.b.error === "wait" && r.b.change_at > now, "one change a week");
r = await e.call(a, { name: "ali.hasan" }); ok(r.s === 200, "same name is not a change");
now += 8 * DAY; r = await e.call(a, { name: "ali_h" }); ok(r.s === 200, "change after a week");
r = await e.call(b, { name: "ali.hasan" }); ok(r.s === 409, "old name held for its owner");
now += 8 * DAY; r = await e.call(a, { name: "ali.hasan" }); ok(r.s === 200, "owner takes the old name back");
now += 31 * DAY; r = await e.call(b, { name: "ali_h" }); ok(r.s === 200, "released after 30 days");
ok(e.db.prepare("SELECT COUNT(*) AS n FROM usernames WHERE released_at IS NULL").get().n === 2, "one current name per account");
// اسم دخول حساب آخر
e.db.prepare("UPDATE users SET google_sub = 'pw:noor22' WHERE email = 'c@x.com'").run();
r = await e.call(b, null, "?check=noor22"); ok(r.b.free === false, "someone else's sign-in name cannot be taken");
// الدليل
let p = await e.people(c, "@ali.ha"); ok(p.length === 1 && p[0].username === "ali.hasan" && !("email" in p[0]), "found by @name, no email");
p = await e.people(c, "Ali"); ok(p.length === 2 && p.every((x) => x.username), "names listed with their @");
p = await e.people(a, "Sara"); ok(p.length === 1 && p[0].username === "", "no name yet: empty");
// حذف الحساب يحرّر الاسم
r = await e.auth("delete", { confirm: true }, a); ok(r.status === 200, "account deleted");
ok(e.db.prepare("SELECT COUNT(*) AS n FROM usernames WHERE user_id = 1").get().n === 0, "its names go with it");
// قبل تطبيق الجدول: لا يتعطل شيء
const old = await make(["0014_avatar", "0015_dm", "0022_password_auth"]);
const o = await old.login("a", "Ali Hassan"), o2 = await old.login("b", "Omar Ali");
r = await old.call(o); ok(r.s === 503 && r.b.error === "not_migrated", "no table: says so");
p = await old.people(o, "Omar"); ok(p.length === 1 && p[0].username === "", "directory works without the table");
ok((await old.auth("delete", { confirm: true }, o2)).status === 200, "delete works without the table");
console.log(fails ? `USERNAME: ${fails} failed of ${n}` : `USERNAME OK: ${n}`); process.exit(fails ? 1 : 0);
