// node --no-warnings tests/profile_overview_check.mjs — ملخّص الملف الشخصي: أرقام صاحب الحساب فقط، وقسم بلا جدول يعود null لا صفراً.
import { handleAuth, currentUser } from "../functions/_lib/auth.js";
import { handleAvatar } from "../functions/_lib/avatar.js";
import { streakOf, dayKey } from "../functions/_lib/overview.js";
import { createMockD1 } from "./mock_d1.mjs";
import { mint, fakeFetch, CLIENT_ID } from "./google_token.mjs";
let fails = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { fails++; console.log("FAIL", m); } };
const DAY = 864e5, now = Date.now();
const make = async (tables) => {
  const env = { DB: createMockD1(), GOOGLE_CLIENT_ID: CLIENT_ID, ADMIN_EMAILS: "boss@x.com" };
  for (const t of tables) env.DB.applyLoose(t);
  const login = async (claims) => (await handleAuth(new Request("https://m.test/api/auth/google", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ credential: await mint(claims) }) }), env, { fetch: fakeFetch })).headers.get("set-cookie").split(";")[0];
  const a = await login({ sub: "a", email: "a@x.com", name: "A" }), b = await login({ sub: "b", email: "b@x.com", name: "B" });
  const get = async (cookie, method = "GET", q = "") => { const r = await handleAvatar(new Request("https://m.test/api/profile/overview" + q, { method, headers: cookie ? { cookie } : {} }), env, { currentUser, now: () => now }); return { s: r.status, cc: r.headers.get("cache-control"), b: await r.json() }; };
  return { env, a, b, get, run: (sql, ...x) => env.DB._db.prepare(sql).run(...x) };
};

const full = await make(["0012_activity", "0013_ai_chat", "0014_avatar", "0016_anatomy", "0027_ai_conversations", "0032_ai_study", "0033_my_files", "0034_my_course"]);
ok((await full.get(null)).s === 401, "guest refused");
ok((await full.get(full.a, "POST")).s === 404, "read only");
let r = await full.get(full.a);
ok(r.s === 200 && /no-store/.test(r.cc), "never cached");
ok(r.b.activity.days === 0 && r.b.activity.since === null && r.b.activity.recent.length === 14 && r.b.mine.files === 0 && r.b.anatomy.parts === 0, "new account: real zeros");
ok(r.b.account.created > 0 && r.b.sessions === 1, "account dates and sessions");

const act = (id, back, site, study) => full.run("INSERT INTO user_activity (user_id, day, site_s, study_s, last_at) VALUES (?,?,?,?,?)", id, dayKey(now - back * DAY), site, study, now);
act(1, 0, 600, 300); act(1, 1, 1200, 0); act(1, 3, 60, 60); act(1, 40, 3600, 1800); act(2, 0, 99999, 99999);
const note = (id, doc, k, d) => full.run("INSERT INTO pdf_notes (user_id, doc, k, d, t) VALUES (?,?,?,?,1)", id, doc, k, d);
note(1, "d1", "ink:1", '[{"id":1}]'); note(1, "d1", "ink:2", '[{"id":2}]'); note(1, "d2", "ink:1", "[]"); note(1, "d3", "study", '{"a":1}'); note(2, "d9", "ink:1", '[{"id":1}]');
const file = (id, user, size, ready) => full.run("INSERT INTO my_files (id, user_id, name, size, chunks, ready, created) VALUES (?,?,'x',?,1,?,1)", id, user, size, ready);
file("f1", 1, 1000, 1); file("f2", 1, 500, 0); file("f3", 2, 7000, 1);
full.run("INSERT INTO my_notebooks (user_id, id, title, created) VALUES (1,'n1','x',1)"); full.run("INSERT INTO my_notebooks (user_id, id, title, created, gone) VALUES (1,'n2','x',1,1)");
full.run("INSERT INTO ai_conversations (id, user_id, title, created_at, updated_at) VALUES ('c1',1,'سر',1,1)"); full.run("INSERT INTO ai_conversations (id, user_id, title, created_at, updated_at) VALUES ('c2',2,'x',1,1)");
for (const [u, role] of [[1, "user"], [1, "assistant"], [1, "user"], [2, "user"]]) full.run("INSERT INTO ai_messages (conv_id, user_id, role, content, created_at) VALUES ('c1',?,?,'نص خاص',1)", u, role);
for (const [u, q, done] of [[1, "a", 0], [1, "b", 1], [2, "a", 0]]) full.run("INSERT INTO ai_mistakes (user_id, qkey, item, resolved, created_at, updated_at) VALUES (?,?,'{}',?,1,1)", u, q, done);
full.run("INSERT INTO anatomy_progress (user_id, snapshot) VALUES (1, ?)", JSON.stringify({ regions: { hand: { items: { a: {}, b: {} } }, foot: { items: {} } } }));
r = (await full.get(full.a, "GET", "?id=2&user_id=2")).b;
ok(r.activity.site === 5460 && r.activity.study === 2160 && r.activity.days === 4 && r.activity.since === dayKey(now - 40 * DAY), "activity totals are mine only, whatever the query says");
ok(r.activity.streak === 2 && r.activity.recent[13].site === 600 && r.activity.recent[12].site === 1200 && r.activity.recent[11].site === 0, "streak and last 14 days");
ok(r.pdf === 1, "PDF counted once, empty page and study rows not counted");
ok(r.mine.files === 1 && r.mine.bytes === 1000 && r.mine.notebooks === 1, "files and notebooks: finished and not deleted");
ok(r.ai.conversations === 1 && r.ai.questions === 2 && r.mistakes.open === 1 && r.mistakes.solved === 1, "assistant counts");
ok(r.anatomy.parts === 2 && r.anatomy.regions === 1, "anatomy counts");
ok(!/سر|نص خاص|pass_hash|token_hash|google_sub/.test(JSON.stringify(r)), "no private text or hashes");
ok(streakOf([dayKey(now - DAY), dayKey(now - 2 * DAY)], now) === 2 && streakOf([dayKey(now - 2 * DAY)], now) === 0, "streak survives until today ends");

const old = (await (await make([])).get(null)).s === 401 && await make([]);
r = (await old.get(old.a)).b;
ok(r.ok && r.activity === null && r.mine === null && r.ai === null && r.mistakes === null && r.anatomy === null && r.account.created > 0, "missing tables give null, not zero");
if (fails) { console.log(fails + " failed of " + n); process.exit(1); }
console.log("PROFILE OVERVIEW OK: " + n);
