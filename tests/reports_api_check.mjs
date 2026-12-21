// node --no-warnings tests/reports_api_check.mjs — «الإبلاغ عن مشكلة» على قاعدة D1 وهمية.
import { handleReports } from "../functions/_lib/reports.js";
import { createMockD1 } from "./mock_d1.mjs";

let fails = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { fails++; console.log("FAIL", m); } };

const env = { DB: createMockD1() };
const db = env.DB._db;
db.prepare("INSERT INTO users (id, google_sub, email, name, role, active, created_at) VALUES (1,'a','boss@x.com','المشرف','admin',1,0),(2,'b','s@x.com','أحمد علي','student',1,0),(3,'c','t@x.com','سارة','student',1,0),(4,'d','r@x.com','ممثل','rep',1,0)").run();
const users = { 1: { id: 1, name: "المشرف", role: "admin" }, 2: { id: 2, name: "أحمد علي", role: "student" }, 3: { id: 3, name: "سارة", role: "student" }, 4: { id: 4, name: "ممثل", role: "rep", scope: 3 } };
let clock = 1_000_000;
const call = async (method, path, body, uid, extra = {}, e = env) => {
  const headers = { "content-type": "application/json", "user-agent": "TestUA/1.0", ...extra };
  const req = new Request("https://medixa.test" + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const res = await handleReports(req, e, { now: () => clock, currentUser: async () => (uid ? users[uid] : null), ip: extra.ip || "1.2.3.4" });
  if (!res) return null;
  return { status: res.status, body: await res.json() };
};

// لا يلتقط مسارات غيره
ok((await call("GET", "/api/reportsx")) === null, "ignores other paths");
ok((await call("GET", "/api/dm/threads")) === null, "ignores dm");

// بلا قاعدة بيانات
let r = await call("POST", "/api/reports", { body: "hello there" }, null, {}, {});
ok(r.status === 503, "503 without DB");

// زائر
r = await call("POST", "/api/reports", { category: "bug", body: "الملف لا يفتح على الآيباد", contact: "واتساب 0770", page: "/course.html?id=x" });
ok(r.status === 200 && r.body.ok && r.body.id > 0, "guest report ok");
let row = db.prepare("SELECT * FROM problem_reports WHERE id=?").get(r.body.id);
ok(row.user_id === null && row.name === null && row.category === "bug" && row.status === "open" && row.page === "/course.html?id=x" && row.ua === "TestUA/1.0", "guest row stored");
ok(row.ip_hash && !String(row.ip_hash).includes("1.2.3.4"), "ip not stored raw");

// التحقق
r = await call("POST", "/api/reports", { body: "abc" });
ok(r.status === 400 && r.body.error === "too_short", "too short rejected");
r = await call("POST", "/api/reports", { body: "x".repeat(2001) });
ok(r.status === 400 && r.body.error === "too_long", "too long rejected");
r = await call("POST", "/api/reports", { category: "weird", body: "مشكلة غريبة جداً", page: "https://evil.example/path?q=1" }, 2);
ok(r.status === 200, "unknown category accepted as other");
row = db.prepare("SELECT * FROM problem_reports WHERE id=?").get(r.body.id);
ok(row.category === "other" && row.user_id === 2 && row.name === "أحمد علي" && row.page === "/path", "user attached, category coerced, page reduced to path");
r = await call("POST", "/api/reports", { body: "hello world" }, null, { origin: "https://evil.example" });
ok(r.status === 403, "cross-origin POST refused");
r = await call("GET", "/api/reports");
ok(r.status === 405, "GET on create path 405");
r = await call("POST", "/api/reports", null);
ok(r.status === 400, "no body 400");
const long = await call("POST", "/api/reports", { body: "تواصل", contact: "c".repeat(300) }, 3);
ok(long.status === 200 && db.prepare("SELECT contact FROM problem_reports WHERE id=?").get(long.body.id).contact.length === 120, "contact trimmed to 120");

// حد الإرسال: الزائر (1 بلاغ صحيح من هذا IP حتى الآن) + 4 = 5، والسادس مرفوض
for (let i = 0; i < 4; i++) ok((await call("POST", "/api/reports", { body: "بلاغ رقم " + i })).status === 200, "guest within limit " + i);
r = await call("POST", "/api/reports", { body: "بلاغ زائد" });
ok(r.status === 429 && r.body.error === "rate_limited", "guest rate limited");
r = await call("POST", "/api/reports", { body: "من جهاز آخر" }, null, { ip: "9.9.9.9" });
ok(r.status === 200, "other IP not limited");
// المستخدم 2 أرسل 1؛ نكمل إلى 5
for (let i = 0; i < 4; i++) await call("POST", "/api/reports", { body: "بلاغ الطالب " + i }, 2);
r = await call("POST", "/api/reports", { body: "بلاغ الطالب الزائد" }, 2);
ok(r.status === 429, "user rate limited");
clock += 11 * 60 * 1000;
r = await call("POST", "/api/reports", { body: "بعد عشر دقائق" }, 2);
ok(r.status === 200, "limit resets after window");
const lastId = r.body.id;

// بلاغاتي
r = await call("GET", "/api/reports/mine");
ok(r.status === 401, "mine needs login");
r = await call("GET", "/api/reports/mine", null, 2);
ok(r.status === 200 && r.body.reports.length === 6 && r.body.reports[0].id === lastId, "mine lists own reports newest first");
ok(r.body.reports.every((x) => !("contact" in x) && !("ua" in x) && !("user_id" in x)), "mine hides admin fields");
r = await call("GET", "/api/reports/mine", null, 3);
ok(r.status === 200 && r.body.reports.length === 1, "other user sees only own");

// المشرف فقط
for (const [m, p] of [["GET", "/api/reports/admin"], ["POST", "/api/reports/admin/update"], ["POST", "/api/reports/admin/delete"]]) {
  ok((await call(m, p, m === "POST" ? { id: 1, status: "done" } : null, 2)).status === 403, "student refused " + p);
  ok((await call(m, p, m === "POST" ? { id: 1, status: "done" } : null, 4)).status === 403, "rep refused " + p);
  ok((await call(m, p, m === "POST" ? { id: 1 } : null)).status === 401, "guest refused " + p);
}
r = await call("GET", "/api/reports/admin", null, 1);
const openCount = db.prepare("SELECT COUNT(*) c FROM problem_reports WHERE status='open'").get().c;
ok(r.status === 200 && r.body.reports.length === openCount && r.body.counts.open === openCount && r.body.counts.done === 0, "admin lists open");
const ahmed = r.body.reports.find((x) => x.user_id === 2);
ok(ahmed && ahmed.name === "أحمد علي" && ahmed.email === "s@x.com", "admin sees name + email");
const guest = r.body.reports.find((x) => x.id === 1);
ok(guest && guest.user_id === null && guest.contact === "واتساب 0770" && guest.page === "/course.html?id=x", "admin sees guest contact/page");

r = await call("POST", "/api/reports/admin/update", { id: lastId, status: "done", note: "تم إصلاح الملف، جرّب الآن" }, 1);
ok(r.status === 200, "admin update ok");
row = db.prepare("SELECT * FROM problem_reports WHERE id=?").get(lastId);
ok(row.status === "done" && row.admin_note === "تم إصلاح الملف، جرّب الآن" && row.handled_at === clock, "update stored");
ok(db.prepare("SELECT COUNT(*) c FROM audit_log WHERE action='report_update' AND target_id=2").get().c === 1, "audit row for update");
r = await call("GET", "/api/reports/mine", null, 2);
ok(r.body.reports[0].status === "done" && r.body.reports[0].admin_note === "تم إصلاح الملف، جرّب الآن", "student sees reply");
r = await call("POST", "/api/reports/admin/update", { id: lastId, status: "weird" }, 1);
ok(r.status === 400, "bad status rejected");
r = await call("POST", "/api/reports/admin/update", { id: 99999, status: "done" }, 1);
ok(r.status === 404, "unknown id 404");
r = await call("POST", "/api/reports/admin/update", { id: "x" }, 1);
ok(r.status === 400, "bad id 400");
r = await call("POST", "/api/reports/admin/update", { id: lastId, status: "open" }, 1);
ok(r.status === 200 && db.prepare("SELECT status, admin_note FROM problem_reports WHERE id=?").get(lastId).status === "open" && db.prepare("SELECT admin_note FROM problem_reports WHERE id=?").get(lastId).admin_note, "reopen keeps note");
await call("POST", "/api/reports/admin/update", { id: lastId, status: "done" }, 1);

r = await call("GET", "/api/reports/admin?status=done", null, 1);
ok(r.status === 200 && r.body.reports.length === 1 && r.body.reports[0].id === lastId && r.body.counts.done === 1, "filter done");
r = await call("GET", "/api/reports/admin?status=all", null, 1);
const total = db.prepare("SELECT COUNT(*) c FROM problem_reports").get().c;
ok(r.status === 200 && r.body.reports.length === total, "filter all");

r = await call("POST", "/api/reports/admin/delete", { id: 1 }, 1);
ok(r.status === 200 && !db.prepare("SELECT id FROM problem_reports WHERE id=1").get(), "admin delete");
ok(db.prepare("SELECT COUNT(*) c FROM audit_log WHERE action='report_delete'").get().c === 1, "audit row for delete");
r = await call("POST", "/api/reports/admin/delete", { id: 1 }, 1);
ok(r.status === 404, "delete missing 404");

// بلا جدول
const env2 = { DB: createMockD1({ without: ["0023"] }) };
r = await call("POST", "/api/reports", { body: "hello world" }, null, {}, env2);
ok(r.status === 503 && r.body.error === "not_migrated", "not_migrated without table");

console.log(fails ? `reports_api_check: ${fails} of ${n} FAILED` : `PASS reports_api_check (${n})`);
process.exit(fails ? 1 : 0);
