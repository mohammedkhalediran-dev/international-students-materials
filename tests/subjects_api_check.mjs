// node --no-warnings tests/subjects_api_check.mjs — تعديل المواد وإخفاؤها: المشرف لكل الكورسات، والممثل لكورسه فقط.
import { handleAuth } from "../functions/_lib/auth.js";
import { handleSubjects } from "../functions/_lib/subjects.js";
import { createMockStore } from "./mock_store.mjs";
import { createMockD1 } from "./mock_d1.mjs";
import { mint, fakeFetch, CLIENT_ID } from "./google_token.mjs";

let fails = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { fails++; console.log("FAIL", m); } };
const env = { DB: createMockD1(), GOOGLE_CLIENT_ID: CLIENT_ID, ADMIN_EMAILS: "boss@x.com" };
const call = async (method, path, body, cookie, extra = {}) => {
  const req = new Request("https://medixa.test" + path, { method, headers: { "content-type": "application/json", ...(cookie ? { cookie } : {}), ...extra }, body: body ? JSON.stringify(body) : undefined });
  const res = path.startsWith("/api/subjects") ? await handleSubjects(req, env, { store }) : await handleAuth(req, env, { fetch: fakeFetch });
  const sc = res.headers.get("set-cookie");
  const text = await res.text();
  let j = {}; try { j = JSON.parse(text); } catch { /* js */ }
  return { status: res.status, body: j, text, cookie: sc ? sc.split(";")[0] : null };
};
const login = async (claims) => (await call("POST", "/api/auth/google", { credential: await mint(claims) })).cookie;

const store = createMockStore();
const boss = await login({ sub: "b", email: "boss@x.com", name: "مشرف" });
const rep = await login({ sub: "r", email: "r@x.com", name: "ممثل" });
const stu = await login({ sub: "s", email: "s@x.com", name: "طالب" });
const rep2 = await login({ sub: "r2", email: "r2@x.com", name: "ممثل بلا كورس" });
ok((await call("POST", "/api/auth/user", { id: 2, role: "rep", scope: 3 }, boss)).status === 200, "rep 3 assigned");
ok((await call("POST", "/api/auth/user", { id: 4, role: "rep" }, boss)).status === 200, "rep without scope");

const C3 = "anatomy-respiratory"; // الكورس الثالث
let r = await call("GET", "/api/subjects.js");
ok(r.status === 200 && r.text === "window.CUSTOM_COURSES = [];\nwindow.COURSE_EDITS = {};", "public js starts empty: " + r.text);

ok((await call("POST", "/api/subjects/save", { id: C3, nameAr: "x" })).status === 401, "guest refused");
ok((await call("POST", "/api/subjects/save", { id: C3, nameAr: "x" }, stu)).status === 403 || (await call("POST", "/api/subjects/save", { id: C3, nameAr: "x" }, stu)).status === 401, "student refused");
ok((await call("POST", "/api/subjects/save", { id: C3, nameAr: "x" }, rep2)).status === 403, "rep without course refused");
ok((await call("POST", "/api/subjects/save", { id: "nope", nameAr: "x" }, boss)).status === 404, "unknown course");
ok((await call("POST", "/api/subjects/save", { id: C3, nameAr: "x" }, boss, { origin: "https://evil.test" })).status === 403, "cross-origin refused");
ok((await call("POST", "/api/subjects/save", { id: C3, nameAr: "  " }, boss)).body.error === "name_required", "name required");

r = await call("POST", "/api/subjects/save", { id: C3, nameAr: "تشريح التنفس", name: "Respiratory Anatomy", field: "تشريح" }, rep);
ok(r.status === 200 && r.body.edit.nameAr === "تشريح التنفس" && r.body.edit.hidden === false, "rep edits own course " + JSON.stringify(r.body));
r = await call("POST", "/api/subjects/save", { id: C3, hidden: true }, rep);
ok(r.status === 200 && r.body.edit.hidden === true && r.body.edit.nameAr === "تشريح التنفس", "hide keeps previous edits");
r = await call("GET", "/api/subjects.js");
ok(r.text.includes('"' + C3 + '"') && r.text.includes('"hidden":true'), "public js lists the edit");
r = await call("POST", "/api/subjects/save", { id: C3, hidden: false }, boss);
ok(r.status === 200 && r.body.edit.hidden === false, "admin restores");

const { COURSE_SEMESTERS } = await import("../functions/_lib/course-semesters.js");
const other = Object.keys(COURSE_SEMESTERS).find((k) => COURSE_SEMESTERS[k].semester !== 3);
ok(!!other, "found a course from another semester");
ok((await call("POST", "/api/subjects/save", { id: other, nameAr: "x" }, rep)).status === 403, "rep refused for another course's subject");
ok((await call("POST", "/api/subjects/reset", { id: other }, rep)).status === 403, "rep cannot reset another course's subject");
ok((await call("POST", "/api/subjects/save", { id: other, nameAr: "اسم جديد" }, boss)).status === 200, "admin edits any course");
r = await call("POST", "/api/subjects/reset", { id: C3 }, rep);
ok(r.status === 200, "rep resets own");
r = await call("GET", "/api/subjects.js");
ok(!r.text.includes(C3) && r.text.includes(other), "reset removes only that edit");
ok(env.DB._db.prepare("SELECT COUNT(*) c FROM audit_log WHERE action LIKE 'subject_%'").get().c >= 4, "changes are audited");
ok(!/</.test(r.text.replace("window.COURSE_EDITS =", "")), "no raw < in served js");

// ---- إضافة مادة جديدة
ok((await call("POST", "/api/subjects/add", { semester: 3, nameAr: "مادة" })).status === 401, "add: guest refused");
ok((await call("POST", "/api/subjects/add", { semester: 3, nameAr: "مادة" }, stu)).status === 403, "add: student refused");
ok((await call("POST", "/api/subjects/add", { semester: 3, nameAr: "  " }, rep)).body.error === "name_required", "add: name required");
ok((await call("POST", "/api/subjects/add", { semester: 9, nameAr: "x" }, boss)).body.error === "bad_semester", "add: bad semester");
ok((await call("POST", "/api/subjects/add", { semester: 2, nameAr: "x" }, rep)).status === 403, "add: rep refused for another course");
r = await call("POST", "/api/subjects/add", { semester: 3, nameAr: "طب الأطفال", name: "Pediatrics <b>", field: "باطنية", category: "general", icon: "heart" }, rep);
ok(r.status === 201 && /^c-pediatrics-b-/.test(r.body.course.id) && r.body.course.category === "general" && r.body.course.icon === "heart", "rep adds to own course " + JSON.stringify(r.body));
const newId = r.body.course.id;
r = await call("POST", "/api/subjects/add", { semester: 1, nameAr: "مادة الأول", icon: "bad", category: "bad" }, boss);
ok(r.status === 201 && r.body.course.icon === "book" && r.body.course.category === "basic", "admin adds anywhere; bad icon/category fall back");
r = await call("GET", "/api/subjects.js");
ok(r.text.includes("طب الأطفال") && r.text.includes(newId) && !r.text.includes("<b>"), "public js lists new subjects, escaped");
ok((await call("POST", "/api/subjects/save", { id: newId, nameAr: "طب الأطفال 2" }, rep)).status === 200, "rep edits own custom subject");
ok((await call("POST", "/api/subjects/save", { id: newId, nameAr: "x" }, rep2)).status === 403, "other rep cannot edit it");
const { uploadAccount } = await import("../functions/_lib/auth.js");
const upReq = new Request("https://medixa.test/api/admin", { headers: { cookie: rep } });
const acc = await uploadAccount(env)(upReq);
ok(acc && acc.courses.includes(newId), "rep upload access includes the new subject");
ok(env.DB._db.prepare("SELECT COUNT(*) c FROM audit_log WHERE action='subject_add'").get().c === 2, "adds are audited");

// ---- حذف المادة نهائياً
const ent = (id, courseId, kind) => ({ id, kind, type: "lecture", courseId, number: 1, title: "t", label: "L", size: 3, chunks: kind === "link" ? 0 : 1, added: "2026-12-09" });
await store.set("manifest.json", JSON.stringify([ent("a1", newId, "file"), ent("a2", newId, "link"), ent("b1", C3, "file")]));
await store.set("chunks/a1/000", Buffer.from("abc")); await store.set("chunks/b1/000", Buffer.from("xyz"));
ok((await call("POST", "/api/subjects/delete", { id: newId }, rep)).body.error === "confirm_required", "delete needs confirm");
ok((await call("POST", "/api/subjects/delete", { id: newId, confirm: true }, stu)).status === 403, "student cannot delete");
ok((await call("POST", "/api/subjects/delete", { id: newId, confirm: true }, rep2)).status === 403, "rep without course cannot delete");
ok((await call("POST", "/api/subjects/delete", { id: other, confirm: true }, rep)).status === 403, "rep cannot delete another course's subject");
r = await call("POST", "/api/subjects/delete", { id: newId, confirm: true }, rep);
ok(r.status === 200 && r.body.removed === 2 && r.body.custom === true, "rep deletes own custom subject with its uploads " + JSON.stringify(r.body));
ok(!(await store.get("chunks/a1/000")) && !!(await store.get("chunks/b1/000")), "only that subject's chunks dropped");
ok(JSON.parse(await store.get("manifest.json")).length === 1, "manifest keeps other subjects");
r = await call("GET", "/api/subjects.js");
ok(!r.text.includes(newId), "custom subject gone from public js");
ok((await call("POST", "/api/subjects/save", { id: newId, nameAr: "x" }, boss)).status === 404, "deleted custom id unknown");
r = await call("POST", "/api/subjects/delete", { id: C3, confirm: true }, boss);
ok(r.status === 200 && r.body.custom === false && r.body.removed === 1, "admin deletes built-in subject (marked deleted)");
r = await call("GET", "/api/subjects.js");
ok(r.text.includes('"deleted":true'), "built-in listed as deleted");
ok((await call("POST", "/api/subjects/save", { id: C3, hidden: false }, boss)).status === 410, "deleted cannot be restored");
ok((await call("POST", "/api/subjects/reset", { id: C3 }, boss)).status === 410, "deleted cannot be reset");
ok(env.DB._db.prepare("SELECT COUNT(*) c FROM audit_log WHERE action='subject_delete'").get().c === 2, "deletes are audited");

console.log(fails ? `\n${fails} FAILED of ${n}` : `ok (${n} checks)`);
process.exit(fails ? 1 : 0);
