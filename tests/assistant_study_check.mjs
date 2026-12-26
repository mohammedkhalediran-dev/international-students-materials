// node --no-warnings tests/assistant_study_check.mjs — المرحلة السادسة: نقاط الضعف (الأسئلة الخاطئة ومراجعتها)،
// تقييم الأجوبة 👍/👎، تعديل السؤال وإعادة الجواب (replaceLast)، أداة review_mistakes، الأخطاء داخل خطة التعلّم، وفحص الجودة للمشرف.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createMockD1 } from "./mock_d1.mjs";
import { handleAssistant } from "../functions/_lib/assistant.js";
import { syncKb } from "../functions/_lib/kb.js";
import { qkeyOf, cleanItem } from "../functions/_lib/assistant-study.js";
import { pickTerm, REFUSE_RE } from "../functions/_lib/assistant-eval.js";

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const DB = createMockD1();
for (const f of ["0013_ai_chat", "0025_assistant_kb", "0027_ai_conversations", "0028_kb_meta", "0030_kb_vec", "0031_ai_conv_pin", "0032_ai_study"]) DB._db.exec(readFileSync(new URL("../migrations/" + f + ".sql", import.meta.url), "utf8"));
DB._db.prepare("INSERT INTO user_data(user_id,k,v,t) VALUES(1,'ms.sem','3',1)").run();
DB._db.prepare("INSERT INTO user_data(user_id,k,v,t) VALUES(2,'ms.sem','3',1)").run();
const L = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const texts = { [L]: "### Page 1\nThe complement system is part of innate immunity. Complement proteins opsonize bacteria; complement activation follows three pathways.\n### Page 2\nThe membrane attack complex C5b-9 lyses bacteria. Complement deficiency causes recurrent infections, and the complement cascade is tightly regulated by regulatory proteins on host cells." };
const manifest = [{ id: L, courseId: "medical-immunology", number: 5, title: "Complement", size: 10, kind: "file", type: "lecture" }];
const deps = { manifest: async () => manifest, file: async (id) => new TextEncoder().encode(texts[id]).buffer, toText: async (_, b) => new TextDecoder().decode(b) };
const t = Date.UTC(2026, 11, 22, 10);
await syncKb({ DB }, { now: t, deps, maxDocs: 5 });

const enc = new TextEncoder();
const sseOf = (chunks) => new ReadableStream({ start(c) { for (const ch of chunks) c.enqueue(enc.encode("data: " + JSON.stringify({ choices: [{ delta: ch }] }) + "\n\n")); c.enqueue(enc.encode("data: [DONE]\n\n")); c.close(); } });
const calls = (...list) => [{ tool_calls: list.map(([name, args], i) => ({ index: i, id: "c" + i + name, type: "function", function: { name, arguments: JSON.stringify(args) } })) }];
let sent = [], plan = [];
const fetchMock = async (url, init) => {
  const body = JSON.parse(init.body); sent.push({ url, body });
  const step = typeof plan === "function" ? plan(body) : (plan.shift() || { status: 500 });
  if (step.status && step.status !== 200) return new Response("{}", { status: step.status });
  return new Response(sseOf(step.sse), { status: 200, headers: { "content-type": "text/event-stream" } });
};
const env = { DB, GROQ_API_KEY: "qk", DAILY_QUOTA_UNITS: "50" };
const STUDENT = { id: 1, role: "student" }, OTHER = { id: 2, role: "student" }, ADMIN = { id: 9, role: "admin" };
const call = async (path, { method = "GET", body, user = STUDENT, origin = "https://m.test" } = {}) => {
  const headers = { "content-type": "application/json" }; if (origin) headers.origin = origin;
  const req = new Request("https://m.test" + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const res = await handleAssistant(req, env, { currentUser: async () => user, now: () => t, fetch: fetchMock });
  if ((res.headers.get("content-type") || "").includes("event-stream")) return { status: res.status, ev: (await new Response(res.body).text()).split("\n\n").filter(Boolean).map((l) => JSON.parse(l.replace(/^data: /, ""))) };
  return { status: res.status, j: await res.json() };
};
const ask = (body, user = STUDENT) => call("/api/assistant/ask", { method: "POST", body: { stream: true, mode: "ask", ...body }, user });
const answer = (ev) => { let s = ""; for (const e of ev) { if (e.reset) s = ""; if (e.d) s += e.d; } return s; };
const done = (ev) => ev.find((e) => e.done) || {};

// ---- الأسئلة الخاطئة: تُحفظ لصاحبها فقط
const Q1 = { q: "Which complex lyses bacteria?", options: ["C3a", "C5b-9", "IgM", "C1q"], correct: 1, why: "MAC = C5b-9", page: 2 };
const Q2 = { q: "Complement deficiency causes?", options: ["Recurrent infections", "Anemia"], correct: 0, why: "", page: 2 };
ok(qkeyOf("Which  complex lyses bacteria? ") === qkeyOf("which complex lyses bacteria?"), "مفتاح السؤال لا يتأثر بالمسافات والأحرف");
ok(cleanItem({ q: "x", options: ["a"], correct: 0 }) === null && cleanItem({ q: "x", options: ["a", "b"], correct: 2 }) === null, "سؤال ناقص أو إجابة خارج الخيارات يُرفض");
ok((await call("/api/assistant/mistakes", { method: "POST", body: { item: { q: "" } } })).status === 400, "سؤال غير صالح ← 400");
ok((await call("/api/assistant/mistakes", { method: "POST", body: { item: Q1 }, origin: "https://evil.test" })).status === 403, "من موقع آخر ← ممنوع");
await call("/api/assistant/mistakes", { method: "POST", body: { item: Q1, file: "api/file/" + L, course: "medical-immunology" } });
await call("/api/assistant/mistakes", { method: "POST", body: { item: Q1, course: "medical-immunology" } });
await call("/api/assistant/mistakes", { method: "POST", body: { item: Q2, course: "medical-immunology" } });
await call("/api/assistant/mistakes", { method: "POST", body: { item: { ...Q1, q: "Other student's question?" } }, user: OTHER });
let g = await call("/api/assistant/mistakes");
ok(g.j.total === 2 && g.j.items[0].q === Q1.q && g.j.items[0].misses === 2 && g.j.items[0].file === "api/file/" + L, "قائمتي: سؤالان، الأكثر خطأً أولاً، مع ملف المحاضرة");
ok(!g.j.items.some((x) => /Other student/.test(x.q)), "لا أرى أخطاء طالب آخر");
ok((await call("/api/assistant/mistakes?course=other-course")).j.items.length === 0, "تصفية حسب المادة");

// ---- المراجعة: إجابتان صحيحتان ← أُتقن، وخطأ جديد يعيده
await call("/api/assistant/mistakes", { method: "POST", body: { item: Q2, right: true } });
ok((await call("/api/assistant/mistakes")).j.total === 2, "إجابة صحيحة واحدة لا تكفي");
await call("/api/assistant/mistakes", { method: "POST", body: { item: Q2, right: true } });
ok((await call("/api/assistant/mistakes")).j.total === 1, "إجابتان صحيحتان ← أُتقن ولا يعود");
await call("/api/assistant/mistakes", { method: "POST", body: { item: Q2 } });
ok((await call("/api/assistant/mistakes")).j.total === 2, "خطأ جديد بعد الإتقان يعيده للمراجعة");
await call("/api/assistant/mistakes", { method: "POST", body: { item: { q: "Never wrong?", options: ["a", "b"], correct: 0 }, right: true } });
ok((await call("/api/assistant/mistakes")).j.total === 2, "إجابة صحيحة لسؤال لم يُخطأ فيه لا تُنشئ شيئاً");

// ---- أداة المراجعة: تعرض أخطائي اختباراً تفاعلياً
sent = [];
plan = [{ sse: calls(["review_mistakes", {}]) }, { sse: [{ content: "هذه أسئلتك التي أخطأت فيها، بالتوفيق." }] }];
let r = await ask({ question: "راجع أخطائي" });
const quiz = r.ev.find((e) => e.quiz);
ok(quiz && quiz.quiz.review === true && quiz.quiz.items.length === 2 && quiz.quiz.items.every((x) => Number.isInteger(x.mid)), "review_mistakes يعرض أخطائي في وضع المراجعة");
ok(quiz.quiz.items[0].q === Q1.q && quiz.quiz.file === "api/file/" + L, "الأكثر خطأً أولاً، مع رابط المحاضرة");
plan = [{ sse: calls(["review_mistakes", {}]) }, { sse: [{ content: "لا أخطاء محفوظة لديك." }] }];
r = await ask({ question: "راجع أخطائي" }, { id: 3, role: "student" });
ok(!r.ev.some((e) => e.quiz), "بلا أخطاء محفوظة: لا اختبار فارغ");

// ---- خطة التعلّم تضيف نقاط الضعف
sent = [];
plan = [{ sse: calls(["make_study_plan", { course: "medical-immunology", days: 7 }]) }, { sse: [{ content: "| اليوم | المحاضرات | المهمة |" }] }];
r = await ask({ question: "اعمل لي خطة لمادة المناعة" });
const toolMsg = (sent[1] && sent[1].body.messages || []).find((m) => m.role === "tool");
ok(toolMsg && toolMsg.content.includes(Q1.q) && /missed 2x/.test(toolMsg.content), "خطة التعلّم تعرف أسئلتي الخاطئة وعدد مرات الخطأ");

// ---- التقييم 👍/👎 على جواب في محادثتي
plan = [{ sse: [{ content: "جهاز المتممة جزء من المناعة الفطرية (م1)." }] }];
r = await ask({ question: "ما هو جهاز المتممة؟" });
const d1 = done(r.ev);
ok(d1.conversation && Number.isInteger(d1.msg), "نهاية الجواب ترسل رقم المحادثة ورقم الرسالة");
const conv = d1.conversation.id || d1.conversation;
ok((await call("/api/assistant/conversations/" + conv + "/messages/" + d1.msg, { method: "PATCH", body: { rating: 1 }, origin: "https://evil.test" })).status === 403, "تقييم من موقع آخر ممنوع");
ok((await call("/api/assistant/conversations/" + conv + "/messages/" + d1.msg, { method: "PATCH", body: { rating: -1 }, user: OTHER })).status === 404, "لا يقيّم طالب جواباً في محادثة غيره");
ok((await call("/api/assistant/conversations/" + conv + "/messages/" + d1.msg, { method: "PATCH", body: { rating: 1 } })).j.ok, "تقييم 👍");
let c = await call("/api/assistant/conversations/" + conv);
ok(c.j.messages.length === 2 && c.j.messages[1].rating === 1 && Number.isInteger(c.j.messages[1].id), "المحادثة تحفظ التقييم ورقم كل رسالة");
const userMid = c.j.messages[0].id;
ok((await call("/api/assistant/conversations/" + conv + "/messages/" + userMid, { method: "PATCH", body: { rating: 1 } })).status === 404, "لا تقييم لرسالة الطالب نفسه");
await call("/api/assistant/conversations/" + conv + "/messages/" + d1.msg, { method: "PATCH", body: { rating: 0 } });
ok((await call("/api/assistant/conversations/" + conv)).j.messages[1].rating === 0, "إلغاء التقييم");

// ---- إعادة الجواب / تعديل السؤال: يحلّ محل آخر تبادل ولا يُكرَّر
plan = [{ sse: [{ content: "إجابة ثانية أوضح عن المتممة (م1)." }] }];
sent = [];
r = await ask({ question: "ما هو جهاز المتممة بالتفصيل؟", conversation: conv, replaceLast: true });
c = await call("/api/assistant/conversations/" + conv);
ok(c.j.messages.length === 2 && c.j.messages[0].content.includes("بالتفصيل") && c.j.messages[1].content.includes("إجابة ثانية"), "التعديل يستبدل السؤال والجواب الأخيرين");
const hist = sent[0].body.messages.map((m) => m.content).join("\n");
ok(!hist.includes("جزء من المناعة الفطرية"), "الجواب القديم لا يُرسل للنموذج مع السؤال المعدّل");
ok(done(r.ev).msg !== d1.msg, "رقم رسالة جديد للجواب الجديد");
plan = [{ sse: [{ content: "سؤال جديد." }] }];
await ask({ question: "وما المسار البديل؟", conversation: conv });
ok((await call("/api/assistant/conversations/" + conv)).j.messages.length === 4, "بلا replaceLast: يُضاف تبادل جديد كالمعتاد");

// ---- حذف الحساب يحذف الأخطاء
const auth = readFileSync(new URL("../functions/_lib/auth.js", import.meta.url), "utf8");
ok((auth.match(/ai_mistakes/g) || []).length >= 2, "الأخطاء في قائمتي الحذف (حذف الطالب لحسابه وحذف المشرف)");

// ---- فحص الجودة (المشرف فقط)
ok(pickTerm(texts[L].slice(20), "Complement") === "complement", "يختار مصطلحاً مميزاً من المقطع");
ok(REFUSE_RE.test("لم أجد هذا في محاضراتك المرفوعة.") && !REFUSE_RE.test("جهاز المتممة"), "يتعرّف على الرفض الصريح");
ok((await call("/api/assistant/eval", { method: "POST" })).status === 403, "الطالب لا يشغّل فحص الجودة");
ok((await call("/api/assistant/eval", { method: "POST", user: ADMIN, origin: "https://evil.test" })).status === 403, "فحص الجودة من موقع آخر ممنوع");
const quotaBefore = DB._db.prepare("SELECT COUNT(*) AS n FROM ai_quota WHERE user_id = 9").get().n;
const convBefore = DB._db.prepare("SELECT COUNT(*) AS n FROM ai_conversations").get().n;
plan = (body) => {
  const q = JSON.stringify(body.messages);
  if (/racehorses|قطط/.test(q)) return { sse: [{ content: "لم أجد هذا في محاضراتك المرفوعة." }] };
  return { sse: [{ content: "The complement system is part of innate immunity (م1)." }] };
};
const e1 = await call("/api/assistant/eval?n=2", { method: "POST", user: ADMIN });
plan = [];
ok(e1.j.ok && e1.j.indexed === 1 && e1.j.cases.length === 3, "حالة من المحاضرة + سؤالان خارجها");
const lc = e1.j.cases.find((x) => x.kind === "lecture");
ok(lc.pass && lc.sameLecture && lc.samePage && lc.via === "groq" && lc.term === "complement", "حالة المحاضرة: أجاب، واستشهد بالمحاضرة والصفحة الصحيحتين");
ok(e1.j.summary.outside.pass === 2 && e1.j.summary.lecture.pass === 1, "السؤالان الخارجيان: رفض صريح بلا اختراع");
ok(DB._db.prepare("SELECT COUNT(*) AS n FROM ai_quota WHERE user_id = 9").get().n === quotaBefore && DB._db.prepare("SELECT COUNT(*) AS n FROM ai_conversations").get().n === convBefore, "الفحص لا يخصم حصة ولا يحفظ محادثات");
plan = () => ({ sse: [{ content: "Complement is a hormone of the thyroid gland." }] });
const e2 = await call("/api/assistant/eval?n=1", { method: "POST", user: ADMIN });
plan = [];
ok(!e2.j.cases.find((x) => x.kind === "lecture").pass && e2.j.summary.outside.pass === 0, "جواب بلا مصدر، أو اختراع خارج المحاضرات ← يُعدّ فشلاً");

console.log("ASSISTANT STUDY OK: " + n + " checks");
