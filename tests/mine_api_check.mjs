// node --no-warnings tests/mine_api_check.mjs — ملفات الطالب الخاصة ودفاتره: لصاحبها فقط (D1 وKV وهميان).
import { handleAuth, currentUser } from "../functions/_lib/auth.js";
import { handleMine, LIMITS } from "../functions/_lib/mine.js";
import { handle } from "../netlify/lib/core.mjs";
import { kvStore } from "../functions/_lib/kvstore.js";
import { createMockD1 } from "./mock_d1.mjs";
import { kvOver } from "./mock_kv.mjs";
import { mint, fakeFetch, CLIENT_ID } from "./google_token.mjs";
let fails = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { fails++; console.log("FAIL", m); } };
const env = { DB: createMockD1(), LECTURES: kvOver(), GOOGLE_CLIENT_ID: CLIENT_ID, ADMIN_EMAILS: "boss@x.com" };
env.DB.applyLoose("0033_my_files"); env.DB.applyLoose("0034_my_course");
let clock = Date.now();
const req = (m, p, b, c, h = {}) => new Request("https://m.test" + p, { method: m, headers: { ...(c ? { cookie: c } : {}), ...h }, body: b === undefined ? undefined : b instanceof Uint8Array ? b : JSON.stringify(b) });
const call = (m, p, b, c, h) => handleMine(req(m, p, b, c, h), env, { currentUser, now: () => clock });
const j = async (...a) => { const r = await call(...a); return { s: r.status, b: await r.json() }; };
const login = async (claims) => (await handleAuth(req("POST", "/api/auth/google", { credential: await mint(claims) }, null, { "content-type": "application/json" }), env, { fetch: fakeFetch })).headers.get("set-cookie").split(";")[0];
const pdf = (size) => { const u = new Uint8Array(size).fill(65); u.set(new TextEncoder().encode("%PDF-1.4")); return u; };
async function up(c, data, name = "ملخصي.pdf") {
  const s = await j("POST", "/api/mine/start", { name, size: data.length }, c); if (s.s !== 200) return s;
  for (let i = 0; i < s.b.chunks; i++) { const r = await j("PUT", `/api/mine/chunk?id=${s.b.id}&i=${i}`, data.slice(i * s.b.chunk, (i + 1) * s.b.chunk), c); if (r.s !== 200) return r; }
  return j("POST", "/api/mine/finish", { id: s.b.id }, c);
}
const a = await login({ sub: "a", email: "a@x.com", name: "A" }), b = await login({ sub: "b", email: "b@x.com", name: "B" }), boss = await login({ sub: "z", email: "boss@x.com", name: "Z" });

ok((await call("GET", "/api/other")) === null, "other paths pass through");
for (const [m, p] of [["GET", "/api/mine"], ["POST", "/api/mine/start"], ["GET", "/api/mine/file/" + "0".repeat(32)], ["POST", "/api/mine/notebooks"]]) ok((await j(m, p, m === "GET" ? undefined : {})).s === 401, "guest refused " + p);
ok((await j("POST", "/api/mine/start", { name: "x", size: 10 }, a, { origin: "https://evil.test" })).s === 403, "cross-origin refused");

const data = pdf(5 * 1024 * 1024 + 7), f = await up(a, data);
ok(f.s === 200 && f.b.file.name === "ملخصي" && f.b.file.size === data.length, "upload in chunks");
const id = f.b.file.id;
const got = await call("GET", "/api/mine/file/" + id, undefined, a);
ok(got.status === 200 && /no-store/.test(got.headers.get("cache-control")) && Buffer.compare(Buffer.from(await got.arrayBuffer()), Buffer.from(data)) === 0, "owner reads the same bytes, never cached");
for (const [who, c] of [["student", b], ["admin", boss]]) {
  ok((await j("GET", "/api/mine/file/" + id, undefined, c)).s === 404, who + " cannot read it");
  ok((await j("GET", "/api/mine", undefined, c)).b.files.length === 0, who + " does not see it listed");
  ok((await j("POST", "/api/mine/delete", { id }, c)).s === 404 && (await j("POST", "/api/mine/rename", { id, name: "x" }, c)).s === 404 && (await j("POST", "/api/mine/finish", { id }, c)).s === 404, who + " cannot change it");
}
// لا يظهر في محاضرات الجامعة
const deps = { store: kvStore(env.LECTURES), env: () => undefined, ip: "1", now: () => clock };
ok(!/ملخصي/.test(await (await handle(req("GET", "/api/uploads.js"), deps)).text()), "not in the public lecture list");
ok((await handle(req("GET", "/api/file/" + id), deps)).status === 404, "not served by the public file route");

ok((await j("POST", "/api/mine/start", { name: "x", size: LIMITS.file + 1 }, a)).b.error === "too_big", "size limit");
const s = await j("POST", "/api/mine/start", { name: "x", size: 100 }, a);
ok((await j("PUT", `/api/mine/chunk?id=${s.b.id}&i=0`, pdf(100), b)).s === 404, "cannot write into someone else's upload");
ok((await j("PUT", `/api/mine/chunk?id=${s.b.id}&i=0`, pdf(99), a)).s === 400, "size must match");
ok((await j("POST", "/api/mine/finish", { id: s.b.id }, a)).b.error === "missing_chunk", "incomplete upload is not published");
ok((await call("GET", "/api/mine/file/" + s.b.id, undefined, a)).status === 404 && (await j("GET", "/api/mine", undefined, a)).b.files.length === 1, "incomplete upload is hidden");
ok((await j("PUT", `/api/mine/chunk?id=${s.b.id}&i=0`, new Uint8Array(100), a)).b.error === "not_pdf", "PDF only");
ok((await j("PUT", `/api/mine/chunk?id=${id}&i=0`, pdf(LIMITS.chunk), a)).s === 404, "finished file cannot be overwritten");
env.DB._db.prepare("UPDATE my_files SET size = ? WHERE id = ?").run(LIMITS.user - 50, id);
ok((await j("POST", "/api/mine/start", { name: "x", size: 100 }, a)).b.error === "quota" && (await j("POST", "/api/mine/start", { name: "x", size: 100 }, b)).s === 200, "quota is per student");
env.DB._db.prepare("UPDATE my_files SET size = ? WHERE id = ?").run(data.length, id);
clock += 25 * 3600e3; await j("POST", "/api/mine/start", { name: "x", size: 100 }, b);
ok(env.DB._db.prepare("SELECT COUNT(*) n FROM my_files WHERE ready = 0").get().n === 1, "abandoned uploads are cleaned");
env.DB._db.prepare("INSERT INTO my_file_writes VALUES (999, ?, ?)").run(new Date(clock).toISOString().slice(0, 10), LIMITS.dayAll);
ok((await up(b, pdf(50))).b.error === "daily", "daily write cap protects lecture uploads");
env.DB._db.exec("DELETE FROM my_file_writes");

ok((await j("POST", "/api/mine/rename", { id, name: " اسم\njadid " }, a)).b.file.name === "اسم jadid", "rename");
await j("POST", "/api/mine/notebooks", { items: [{ id: "nabc123", title: "تشريح", created: 5 }, { id: "../x", title: "bad" }] }, a);
await j("POST", "/api/mine/notebooks", { items: [{ id: "nabc123", title: "غيره", created: 9 }] }, a);
const la = (await j("GET", "/api/mine", undefined, a)).b;
ok(la.notebooks.length === 1 && la.notebooks[0].title === "تشريح", "notebooks saved once"); ok((await j("GET", "/api/mine", undefined, b)).b.notebooks.length === 0, "notebooks are private");

// داخل مادة، ثم التعديل والحذف
const upc = await j("POST", "/api/mine/start", { name: "c", size: 60, course: "medical-immunology" }, a); await j("PUT", `/api/mine/chunk?id=${upc.b.id}&i=0`, pdf(60), a);
ok((await j("POST", "/api/mine/finish", { id: upc.b.id }, a)).b.file.course === "medical-immunology", "file added inside a subject");
ok((await j("POST", "/api/mine/rename", { id: upc.b.id, course: "" }, a)).b.file.course === "" && (await j("POST", "/api/mine/rename", { id: upc.b.id, course: "../x" }, a)).b.file.name === "c", "file moved out, name kept");
await j("POST", "/api/mine/delete", { id: upc.b.id }, a);
ok((await j("POST", "/api/mine/notebook", { id: "nabc123", course: "medical-immunology" }, b)).s === 404 && (await j("POST", "/api/mine/notebook-delete", { id: "nabc123" }, boss)).s === 404, "others cannot change a notebook");
const mv = (await j("POST", "/api/mine/notebook", { id: "nabc123", course: "medical-immunology" }, a)).b.notebook;
ok(mv.title === "تشريح" && mv.course === "medical-immunology" && (await j("POST", "/api/mine/notebook", { id: "nabc123", title: "جديد" }, a)).b.notebook.course === "medical-immunology", "notebook moved and renamed");
ok((await j("POST", "/api/mine/notebook", { id: "nabc123", title: " " }, a)).s === 400, "empty notebook name refused");
const nd = "aaaaaaaaaaaaaaaaaaaaaaaa", insn = env.DB._db.prepare("INSERT INTO pdf_notes (user_id, doc, k, d, t) VALUES (?, ?, 'ink:1', '[]', 1)"), who = (x) => env.DB._db.prepare("SELECT id FROM users WHERE email = ?").get(x).id;
insn.run(who("a@x.com"), nd); insn.run(who("b@x.com"), nd);
ok((await j("POST", "/api/mine/notebook-delete", { id: "nabc123", doc: nd }, a)).s === 200 && env.DB._db.prepare("SELECT COUNT(*) n FROM pdf_notes WHERE doc = ?").get(nd).n === 1, "deleting a notebook deletes only its owner's writing");
env.DB._db.prepare("DELETE FROM pdf_notes WHERE doc = ?").run(nd);
await j("POST", "/api/mine/notebooks", { items: [{ id: "nabc123", title: "عاد", created: 5 }] }, a);
const lg = (await j("GET", "/api/mine", undefined, a)).b;
ok(lg.notebooks.length === 0 && lg.gone.join() === "nabc123", "another device cannot bring it back");

const doc = "0123456789abcdef01234567", ins = env.DB._db.prepare("INSERT INTO pdf_notes (user_id, doc, k, d, t) VALUES (?, ?, 'ink:1', '[]', 1)"), uid = (x) => env.DB._db.prepare("SELECT id FROM users WHERE email = ?").get(x).id;
ins.run(uid("a@x.com"), doc); ins.run(uid("b@x.com"), doc);
ok((await j("POST", "/api/mine/delete", { id, doc }, a)).s === 200 && (await call("GET", "/api/mine/file/" + id, undefined, a)).status === 404, "delete");
ok(env.DB._db.prepare("SELECT COUNT(*) n FROM pdf_notes").get().n === 1 && ![...env.LECTURES._data.keys()].some((k) => k.includes(id)), "delete removes the bytes and only my notes");

await up(a, pdf(60)); await up(b, pdf(60));
const del = await handleAuth(req("POST", "/api/auth/delete", { confirm: true }, a, { "content-type": "application/json" }), env, { fetch: fakeFetch });
ok(del.status === 200 && ![...env.LECTURES._data.keys()].some((k) => k.startsWith("mine/" + uid("b@x.com") + "/") === false && k.startsWith("mine/")), "deleting the account deletes its files only");
ok((await j("GET", "/api/mine", undefined, b)).b.files.length === 1, "other student's file stays");
const adm = await handleAuth(req("POST", "/api/auth/admin/delete", { id: uid("b@x.com"), confirm: true }, boss, { "content-type": "application/json" }), env, { fetch: fakeFetch });
ok(adm.status === 200 && ![...env.LECTURES._data.keys()].some((k) => k.startsWith("mine/")), "admin delete removes the files too");
console.log(fails ? fails + " FAILED" : "PASS mine api: " + n + " checks"); process.exit(fails ? 1 : 0);
