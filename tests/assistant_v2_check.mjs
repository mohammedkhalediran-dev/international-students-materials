// node --no-warnings tests/assistant_v2_check.mjs — المساعد المطوَّر: سلسلة النماذج المجانية، سياق المنصة، الصفحات، الأسئلة والبطاقات، التشريح.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createMockD1 } from "./mock_d1.mjs";
import { handleAssistant, providerChain, parseItems, cleanPages, resetCooling } from "../functions/_lib/assistant.js";

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const DB = createMockD1();
for (const f of ["0001_init", "0002_announcements", "0006_timetable", "0011_exams", "0013_ai_chat"]) DB._db.exec(readFileSync(new URL("../migrations/" + f + ".sql", import.meta.url), "utf8"));
const T0 = Date.UTC(2026, 11, 7, 9, 0); // الأحد 2026-12-07 12:00 بغداد
DB._db.exec(`INSERT INTO users(id,google_sub,email,name,role,active,created_at) VALUES (1,'g1','secret-mail@x.com','اسم سري','student',1,1),(2,'g2','b@x.com','ب','student',1,1);`);
const put = (u, k, v) => DB._db.prepare("INSERT INTO user_data(user_id,k,v,t) VALUES(?,?,?,1)").run(u, k, JSON.stringify(v));
put(1, "ms.sem", 3); put(1, "ms.read", { "biochemistry-hormones": [1, 2] }); put(1, "ms.review", { "nutrition-principles": [1] });
put(1, "ms.study", { "nutrition-principles-1": { ti: 2, ans: { "0:0": 1, "0:1": 0 } } });
put(1, "ms.tasks", [{ id: "a", title: "حل أسئلة الهرمونات", done: false }]);
put(1, "ms.passport", "X123"); // ليس ضمن المفاتيح المقروءة
put(2, "ms.sem", 2);
DB._db.prepare("INSERT INTO timetable_lectures(semester,subject,topic,lecturer,room,weekday,start_time,end_time,status,created_at,updated_at) VALUES(3,'Physiology','Kidney','Dr X','Hall 4',1,'08:30','10:00','published',1,1)").run();
DB._db.prepare("INSERT INTO timetable_lectures(semester,subject,topic,lecturer,room,weekday,start_time,end_time,status,created_at,updated_at) VALUES(3,'DraftSubject','','','',1,'11:00','12:00','draft',1,1)").run();
DB._db.prepare("INSERT INTO exams(semester,subject,kind,date,start_time,room,created_at) VALUES(3,'Head & Neck','practical','2026-12-10','09:00','Lab 2',1),(3,'Old exam','theory','2026-11-01','',' ',1)").run();
DB._db.prepare("INSERT INTO announcements(title,body,author_id,author_name,created_at) VALUES('تأجيل محاضرة','المحاضرة غداً بعد الظهر',1,'ممثل',?)").run(T0 - 3600_000);

const users = { 1: { id: 1, name: "اسم سري", email: "secret-mail@x.com", role: "student" }, 2: { id: 2, name: "ب", role: "student" } };
let sent = [], plan = [];
const fetchMock = async (url, init) => {
  const body = JSON.parse(init.body); sent.push({ url, auth: init.headers.authorization, body });
  const step = plan.shift() || { status: 500 };
  if (step.status !== 200) return new Response("{}", { status: step.status });
  return new Response(JSON.stringify({ choices: [{ message: { content: step.text } }] }), { status: 200 });
};
let aiCalls = 0, aiText = "جواب من Workers";
const AI = { async run(model, { messages }) { aiCalls++; return { response: aiText }; } };
const call = async (uid, body, env, path = "/api/assistant/ask") => {
  const req = new Request("https://m.test" + path, body === undefined ? { method: "GET" } : { method: "POST", headers: { "content-type": "application/json", origin: "https://m.test" }, body: JSON.stringify(body) });
  const res = await handleAssistant(req, env, { currentUser: async () => users[uid] || null, now: () => T0, fetch: fetchMock });
  return { s: res.status, j: await res.json() };
};

// ---- سلسلة المزوّدين
ok(providerChain({}).length === 0, "بلا مفاتيح ولا AI: لا مزوّد");
ok(providerChain({ AI }).map((p) => p.name).join() === "workers", "Workers AI وحده");
const env = { DB, AI, ASSISTANT_SKILLS: "0", GEMINI_API_KEY: "gk", GROQ_API_KEY: "qk", DAILY_QUOTA_UNITS: "20" };
ok(providerChain(env).map((p) => p.name).join() === "gemini,groq,workers", "الترتيب: Gemini ثم Groq ثم Workers");
ok(providerChain({ ...env, AI_PROVIDERS: "groq,gemini" }).map((p) => p.name).join() === "groq,gemini,workers", "AI_PROVIDERS يغيّر الترتيب ويبقى Workers احتياطاً");
ok(providerChain({ ...env, GEMINI_MODEL: "gemini-2.5-pro" })[0].model === "gemini-2.5-pro", "النموذج قابل للضبط");
ok((await call(1, { question: "x" }, { DB })).s === 503, "بلا أي نموذج: 503");

// ---- سؤال عام: Gemini يفشل (حصة) ← Groq يجيب
// حصة Flash انتهت (429) ← Flash-Lite بالمفتاح نفسه، وانتهت أيضاً ← Groq
plan = [{ status: 429 }, { status: 429 }, { status: 200, text: "امتحانك القادم Head & Neck يوم 2026-12-10" }]; sent = [];
let r = await call(1, { question: "شنو أذاكر اليوم؟", lang: "ar" }, env);
ok(r.s === 200 && r.j.via === "groq" && /Head & Neck/.test(r.j.answer), "الانتقال التلقائي من Gemini إلى Groq");
ok(sent[0].body.model === "gemini-flash-latest" && sent[1].body.model === "gemini-flash-lite-latest" && sent[1].url.includes("generativelanguage"), "429 على Flash ← Flash-Lite قبل المزوّد التالي");
ok(sent[0].body.temperature === undefined && sent[0].body.max_tokens >= 4096 && sent[2].body.temperature === 0.3, "Gemini بحرارته الافتراضية وحدّ يتسع للتفكير");
ok(sent[0].url.includes("generativelanguage.googleapis.com") && sent[0].auth === "Bearer gk" && sent[2].url.includes("api.groq.com"), "عناوين ومفاتيح المزوّدين");
plan = [{ status: 200, text: "x" }]; sent = [];
await call(1, { question: "سؤال آخر" }, env);
ok(sent.length === 1 && sent[0].url.includes("api.groq.com"), "نموذجا Gemini المنتهيان يُتخطّيان بضع دقائق فلا يتأخر السؤال التالي");
resetCooling();
plan = [{ status: 429 }, { status: 200, text: "من Lite" }]; sent = [];
r = await call(1, { question: "ثالث" }, env);
ok(r.j.via === "gemini" && r.j.answer === "من Lite" && sent[1].body.model === "gemini-flash-lite-latest", "Lite يجيب حين تنتهي حصة Flash");
resetCooling();
plan = [{ status: 429 }, { status: 429 }, { status: 200, text: "امتحانك القادم Head & Neck يوم 2026-12-10" }]; sent = [];
r = await call(1, { question: "شنو أذاكر اليوم؟", lang: "ar" }, env);
resetCooling();
const sys = sent[2].body.messages[0].content;
ok(sys.includes("الكورس 3") && sys.includes("Physiology") && sys.includes("Kidney") && sys.includes("Hall 4"), "الجدول المنشور في السياق");
ok(!sys.includes("DraftSubject"), "المسودات لا تظهر");
ok(sys.includes("Head & Neck") && sys.includes("2026-12-10") && !sys.includes("Old exam"), "الامتحانات القادمة فقط");
ok(sys.includes("تأجيل محاضرة"), "آخر التبليغات");
ok(sys.includes("الهرمونات") || sys.includes("biochemistry-hormones"), "المحاضرات المقروءة");
ok(sys.includes("1/2 صحيحة") && sys.includes("حل أسئلة الهرمونات"), "تقدّم وضع الدراسة والمهام");
ok(!sys.includes("secret-mail") && !sys.includes("اسم سري") && !sys.includes("X123"), "لا بريد ولا اسم ولا جواز في سياق النموذج");
ok(/say you don't know/.test(sys) && /Never invent a source/.test(sys), "تعليمات «لا أعرف» ولا اختلاق");

// ---- طالب الكورس الثاني لا يرى الجدول ولا الامتحانات
plan = [{ status: 200, text: "لا أعرف" }]; sent = [];
r = await call(2, { question: "شنو أراجع هذا الأسبوع؟" }, env);
const sys2 = sent[0].body.messages[0].content;
ok(r.s === 200 && !sys2.includes("Head & Neck") && !sys2.includes("Physiology") && sys2.includes("الجدول الجامعي الرسمي") === false && !sys2.includes("Old exam"), "الصلاحيات: طالب الكورس الثاني لا يرى جدول وامتحانات الكورس الثالث");

// ---- كل المزوّدين الخارجيين يفشلون ← Workers AI
plan = [{ status: 500 }, { status: 401 }]; aiCalls = 0;
r = await call(1, { question: "سؤال" }, env);
ok(r.s === 200 && r.j.via === "workers" && aiCalls === 1, "Workers AI احتياط أخير");

// ---- صفحات المحاضرة
plan = [{ status: 200, text: "الأنسولين من خلايا بيتا (ص 3)" }]; sent = [];
r = await call(1, { question: "من أين يُفرز الأنسولين؟", pages: [{ p: 3, t: "Insulin is secreted by beta cells" }, { p: "x", t: "bad" }], courseName: "Biochem" }, env);
const sys3 = sent[0].body.messages[0].content;
ok(r.s === 200 && sys3.includes("[ص 3] Insulin is secreted") && sys3.includes("If the file doesn't cover the question") && sys3.includes("(ص 3)"), "نص الصفحات مع أرقامها وتعليمات الاستشهاد");
ok(cleanPages(Array.from({ length: 40 }, (_, i) => ({ p: i + 1, t: "x".repeat(1000) }))).reduce((a, x) => a + x.t.length, 0) <= 14000, "سقف حجم الصفحات");

// ---- الأسئلة والبطاقات
ok((await call(1, { mode: "quiz" }, env)).s === 400, "الأسئلة تحتاج محاضرة");
plan = [{ status: 200, text: '```json\n{"items":[{"q":"Insulin source?","options":["Alpha","Beta","Delta","PP"],"correct":1,"page":3,"why":"خلايا بيتا"},{"q":"bad","options":["a","b"],"correct":0}]}\n```' }];
r = await call(1, { mode: "quiz", pages: [{ p: 3, t: "Insulin beta" }] }, env);
ok(r.s === 200 && r.j.items.length === 1 && r.j.items[0].correct === 1 && r.j.items[0].page === 3, "أسئلة نظيفة، والسؤال الناقص يُحذف");
plan = [{ status: 200, text: '{"items":[{"q":"What secretes insulin?","a":"Beta cells (خلايا بيتا)","page":3}]}' }];
r = await call(1, { mode: "cards", pages: [{ p: 3, t: "Insulin beta" }] }, env);
ok(r.s === 200 && r.j.items[0].a.includes("Beta"), "البطاقات");
const before = r.j.quota.used;
plan = [{ status: 200, text: "ليس JSON" }, { status: 200, text: "ولا هذا" }]; aiText = "ولا هذا";
r = await call(1, { mode: "cards", pages: [{ p: 1, t: "x" }] }, env);
const after = (await call(1, undefined, env, "/api/assistant/me")).j.quota.used;
ok(r.s === 502 && after === before, "مخرجات غير صالحة: 502 بلا خصم من الحصة");
ok(parseItems('[{"q":"a","a":"b","page":0}]', "cards")[0].page === null, "رقم صفحة غير صالح ← null");

// ---- التشريح
plan = [{ status: 200, text: "Scaphoid ..." }]; sent = [];
r = await call(1, { mode: "anatomy", structure: "Scaphoid", region: "Hand", question: "اشرح" }, env);
const sys4 = sent[0].body.messages[0].content;
ok(r.s === 200 && sys4.includes("Scaphoid") && sys4.includes("3D anatomy lab") && !sys4.includes("Physiology"), "وضع التشريح: البنية الظاهرة بلا سياق المنصة");
ok((await call(0, { question: "x" }, env)).s === 401, "بلا دخول 401");
const me = await call(1, undefined, env, "/api/assistant/me");
ok(me.j.smart === true, "/me يذكر وجود نموذج أذكى");

const stt = await call(0, undefined, env, "/api/assistant/status");
ok(stt.s === 200 && stt.j.providers.join() === "gemini,groq,workers" && !JSON.stringify(stt.j).includes("gk"), "/status عام ويذكر الأسماء فقط بلا مفاتيح");
console.log("ASSISTANT V2 OK: " + n + " checks");
