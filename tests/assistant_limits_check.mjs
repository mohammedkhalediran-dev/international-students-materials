// node --no-warnings tests/assistant_limits_check.mjs — حد أسئلة شخصي يضبطه المشرف لطالب بعينه (طلب محمد 23 ديسمبر)
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createMockD1 } from "./mock_d1.mjs";
import { handleAssistant, LIMIT_MAX } from "../functions/_lib/assistant.js";

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const DB = createMockD1();
for (const f of ["0001_init", "0013_ai_chat", "0027_ai_conversations", "0035_usernames", "0040_ai_usage", "0042_ai_limits", "0043_ai_limit_requests"]) DB._db.exec(readFileSync(new URL("../migrations/" + f + ".sql", import.meta.url), "utf8"));
DB._db.exec(/CREATE TABLE IF NOT EXISTS audit_log[\s\S]*?\);/.exec(readFileSync(new URL("../migrations/0005_admin.sql", import.meta.url), "utf8"))[0]);
const now = Date.UTC(2026, 11, 23, 12);
for (const [id, name, role] of [[1, "Mohammed", "admin"], [2, "Sara Ali", "student"], [3, "Omar", "student"], [4, "Huda", "student"]]) DB._db.prepare("INSERT INTO users (id, google_sub, email, name, role, active, created_at) VALUES (?,?,?,?,?,1,?)").run(id, "g" + id, id + "@x", name, role, now);
DB._db.prepare("INSERT INTO usernames (name, user_id, created_at) VALUES ('sara_md', 2, ?)").run(now);
let providerCalls = 0;
const fetchMock = async () => { providerCalls++; return new Response(JSON.stringify({ model: "gemini-flash-lite-latest", choices: [{ message: { content: "Surfactant lowers surface tension." } }] }), { status: 200, headers: { "content-type": "application/json" } }); };
const env = { DB, GEMINI_API_KEY: "g", AI_PROVIDERS: "gemini", DAILY_QUOTA_UNITS: "3" };
const call = async (uid, role, path, init = {}) => {
  const req = new Request("https://m.test" + path, { method: init.method || "GET", headers: { "content-type": "application/json", origin: init.origin || "https://m.test" }, body: init.body ? JSON.stringify(init.body) : undefined });
  const res = await handleAssistant(req, env, { currentUser: async () => ({ id: uid, role }), now: () => now, fetch: fetchMock });
  const t = await res.text(); let j = null; try { j = JSON.parse(t); } catch { j = t; }
  return { s: res.status, j };
};
const askAs = (uid) => call(uid, "student", "/api/assistant/ask", { method: "POST", body: { question: "What is surfactant?" } });
const me = async (uid) => (await call(uid, "student", "/api/assistant/me")).j.quota;

// بلا أحد في الجدول: الجميع على الحد العام كما كان
ok((await me(3)).limit === 3, "الطالب العادي على الحد العام");
for (let i = 0; i < 3; i++) ok((await askAs(3)).s === 200, "سؤال ضمن الحد " + (i + 1));
let r = await askAs(3);
ok(r.s === 429 && r.j.error === "quota", "بعد الحد العام: انتهت حصته كما كان");

// المشرف فقط يقرأ أو يضبط، ومن الموقع نفسه
ok((await call(2, "student", "/api/assistant/limits")).s === 403 && (await call(2, "rep", "/api/assistant/limits", { method: "POST", body: { user_id: 2, open: true } })).s === 403, "غير المشرف لا يقرأ ولا يضبط الحدود");
ok((await call(1, "admin", "/api/assistant/limits", { method: "POST", origin: "https://evil.test", body: { user_id: 2, open: true } })).s === 403, "طلب من موقع آخر يُرفض");
r = await call(1, "admin", "/api/assistant/limits");
ok(r.j.ok && r.j.base === 3 && !r.j.limits.length && !r.j.found.length, "القائمة فارغة: لا أحد تغيّر حده");
r = await call(1, "admin", "/api/assistant/limits?q=" + encodeURIComponent("@sara"));
ok(r.j.found.length === 1 && r.j.found[0].id === 2 && r.j.found[0].username === "sara_md" && !r.j.found[0].custom, "البحث باسم المستخدم يجد الطالبة وحدها");
ok((await call(1, "admin", "/api/assistant/limits?q=ali")).j.found[0].name === "Sara Ali", "والبحث بالاسم");

// حد أعلى
ok((await call(1, "admin", "/api/assistant/limits", { method: "POST", body: { user_id: 2, daily: LIMIT_MAX + 1 } })).j.error === "bad_daily" && (await call(1, "admin", "/api/assistant/limits", { method: "POST", body: { user_id: 2, daily: 0 } })).j.error === "bad_daily" && (await call(1, "admin", "/api/assistant/limits", { method: "POST", body: { user_id: 99, daily: 5 } })).j.error === "bad_user", "أرقام أو طلاب غير صالحين يُرفضون");
r = await call(1, "admin", "/api/assistant/limits", { method: "POST", body: { user_id: 2, daily: 5 } });
ok(r.j.ok && r.j.daily === 5 && (await me(2)).limit === 5, "حد 5 للطالبة وحدها");
ok((await me(4)).limit === 3, "والباقون على الحد العام");
for (let i = 0; i < 5; i++) await askAs(2);
ok((await askAs(2)).j.error === "quota" && (await me(2)).used === 5, "تتوقف عند حدها الجديد");

// مفتوح
r = await call(1, "admin", "/api/assistant/limits", { method: "POST", body: { user_id: 2, open: true } });
ok(r.j.ok && r.j.open, "«مفتوح» للطالبة");
const q = await me(2);
ok(q.open === true && q.limit === null && q.remaining === null, "الواجهة تعرف أنه بلا حد شخصي");
for (let i = 0; i < 4; i++) ok((await askAs(2)).s === 200, "سؤال بعد الحد السابق " + (i + 1));
ok((await me(2)).used === 9, "وتُعدّ أسئلتها كالعادة");
r = await call(1, "admin", "/api/assistant/limits");
ok(r.j.limits.length === 1 && r.j.limits[0].open && r.j.limits[0].used === 9, "قائمة الحدود الخاصة تعرضها مع أسئلة اليوم");

// حدود المزوّد المجانية للموقع كله تبقى: «مفتوح» لا يتجاوزها
// حدود المزوّدين تتبع اليوم الحقيقي (Date.now) لا ساعة الفحص، فاليوم هنا هو اليوم الحقيقي أيضاً
DB._db.prepare("INSERT INTO ai_usage (day, provider, model, requests, errors, ms_total, tokens_in, tokens_out, neurons) VALUES (?,'gemini','gemini-flash-lite-latest',450,0,0,0,0,0)").run(new Date().toISOString().slice(0, 10));
const before = providerCalls, capped = await call(2, "student", "/api/assistant/ask", { method: "POST", body: { question: "What is surfactant?", stream: true } });
ok(providerCalls === before && /"error":"ai_quota"/.test(capped.j), "بعد حد Gemini اليومي للموقع لا طلب إلى Gemini حتى لمن حده مفتوح، ويرى رسالة الحصة المجانية (صفر تكلفة)");
DB._db.exec("DELETE FROM ai_usage");
const sb = providerCalls;
await call(2, "student", "/api/assistant/ask", { method: "POST", body: { question: "What is surfactant?", stream: true } });
ok(providerCalls === sb + 1 && DB._db.prepare("SELECT requests FROM ai_usage WHERE provider = 'gemini'").get().requests === 1, "وأسئلته تُعدّ في استهلاك المزوّد اليومي، فتحسب الحدود ما استعمله");
DB._db.exec("DELETE FROM ai_usage");

// العودة للحد العام
r = await call(1, "admin", "/api/assistant/limits", { method: "POST", body: { user_id: 2, reset: true } });
ok(r.j.ok && !r.j.custom && (await me(2)).limit === 3 && !(await call(1, "admin", "/api/assistant/limits")).j.limits.length, "«الحد العام» يعيدها كالباقين");
// ---- طلب زيادة الحد
// الطالب 3 نفدت أسئلته في أول الاختبار: رسالة الحصة تعرض إمكانية الطلب
r = await askAs(3);
ok(r.s === 429 && r.j.error === "quota" && r.j.can_request === true && r.j.request === null && r.j.quota.remaining === 0, "عند نفاد الأسئلة: يمكنه طلب الزيادة");
ok((await call(4, "student", "/api/assistant/limit-request", { method: "POST", body: {} })).j.error === "not_out", "من لم تنفد أسئلته لا يرسل طلباً");
ok((await call(3, "student", "/api/assistant/limit-request", { method: "POST", origin: "https://evil.test", body: {} })).s === 403, "طلب من موقع آخر يُرفض");
r = await call(3, "student", "/api/assistant/limit-request", { method: "POST", body: { note: "عندي امتحان غداً\u202e" } });
ok(r.j.ok && r.j.created && r.j.request.status === "open" && r.j.request.note === "عندي امتحان غداً", "أُرسل الطلب وحُفظت ملاحظته نظيفة");
r = await call(3, "student", "/api/assistant/limit-request", { method: "POST", body: { note: "مرة ثانية" } });
ok(r.j.ok && r.j.already && !r.j.created && DB._db.prepare("SELECT COUNT(*) AS n FROM ai_limit_requests").get().n === 1, "تكرار الطلب في اليوم نفسه لا ينشئ طلباً جديداً");
ok((await me(3)).limit === 3 && (await askAs(3)).j.can_request === false, "الطلب لا يغيّر الحد بنفسه، والرسالة تقول إنه أُرسل");
ok((await call(3, "student", "/api/assistant/me")).j.request.status === "open", "الطالب يرى أن طلبه مفتوح");
// المشرف يراه ويقرر
ok((await call(3, "student", "/api/assistant/limits", { method: "POST", body: { request_id: 1, decision: "approve", daily: 100 } })).s === 403, "الطالب لا يقبل طلبه بنفسه");
r = await call(1, "admin", "/api/assistant/limits");
const rq = r.j.requests[0];
ok(r.j.requests.length === 1 && rq.status === "open" && rq.user_id === 3 && rq.name === "Omar" && rq.note === "عندي امتحان غداً", "المشرف يرى الطلب مع اسم الطالب وملاحظته");
ok((await call(1, "admin", "/api/assistant/limits", { method: "POST", body: { request_id: rq.id, decision: "approve", daily: 9999 } })).j.error === "bad_daily" && DB._db.prepare("SELECT status FROM ai_limit_requests").get().status === "open", "قبول برقم غير صالح لا يغيّر شيئاً");
r = await call(1, "admin", "/api/assistant/limits", { method: "POST", body: { request_id: rq.id, decision: "approve", daily: 100 } });
ok(r.j.ok && r.j.request.status === "approved" && r.j.request.granted === 100 && (await me(3)).limit === 100, "القبول بـ 100 يضبط حد الطالب 100");
ok((await askAs(3)).s === 200, "فيسأل من جديد");
ok((await call(1, "admin", "/api/assistant/limits", { method: "POST", body: { request_id: rq.id, decision: "refuse" } })).j.error === "already_decided", "لا يُقرَّر الطلب مرتين");
const me3 = (await call(3, "student", "/api/assistant/me")).j.request;
ok(me3.status === "approved" && me3.granted === 100, "الطالب يرى أن طلبه قُبل وبكم");
ok(DB._db.prepare("SELECT action FROM audit_log WHERE action = 'ai_limit_request'").all().length === 1 && DB._db.prepare("SELECT action FROM audit_log WHERE action = 'ai_limit'").all().length >= 1, "القرار وكل تغيير حد يُسجَّلان في «سجل التغييرات»");
// رفض: الطالب 4 بحد 1 لتنفد أسئلته سريعاً
await call(1, "admin", "/api/assistant/limits", { method: "POST", body: { user_id: 4, daily: 1 } });
await askAs(4); await askAs(4);
await call(4, "student", "/api/assistant/limit-request", { method: "POST", body: {} });
const rq4 = (await call(1, "admin", "/api/assistant/limits")).j.requests.find((x) => x.user_id === 4);
r = await call(1, "admin", "/api/assistant/limits", { method: "POST", body: { request_id: rq4.id, decision: "refuse" } });
ok(r.j.ok && r.j.request.status === "refused" && (await me(4)).limit === 1 && (await call(4, "student", "/api/assistant/me")).j.request.status === "refused", "الرفض لا يغيّر الحد، والطالب يرى أنه رُفض");
// صفوف صفحة «الحسابات»: حالة حسابات بعينها
r = await call(1, "admin", "/api/assistant/limits?ids=2,3,4,999");
ok(r.j.of.length === 2 && r.j.of.find((x) => x.id === 3).daily === 100 && r.j.of.find((x) => x.id === 4).daily === 1, "حدود صفوف صفحة الحسابات (من ليس فيها على الحد العام)");
console.log("ASSISTANT LIMITS OK: " + n + " checks");
