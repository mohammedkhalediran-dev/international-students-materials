// node --no-warnings tests/assistant_agent_check.mjs — وكيل المساعد: أدوات المنصة خطوة بخطوة، الاختبار التفاعلي، ذاكرة المحادثات، الترتيب الأدق.
// المسار القديم (ASSISTANT_V12=0): ما زال طريق الرجوع للطلاب إن أُطفئ المساعد الجديد
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createMockD1 } from "./mock_d1.mjs";
import { handleAssistant } from "../functions/_lib/assistant.js";
import { syncKb, rerank } from "../functions/_lib/kb.js";

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const DB = createMockD1();
for (const f of ["0013_ai_chat", "0025_assistant_kb", "0027_ai_conversations", "0028_kb_meta", "0030_kb_vec", "0031_ai_conv_pin"]) DB._db.exec(readFileSync(new URL("../migrations/" + f + ".sql", import.meta.url), "utf8"));
DB._db.prepare("INSERT INTO user_data(user_id,k,v,t) VALUES(1,'ms.sem','3',1)").run();
const U1 = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", U2 = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const texts = {
  [U1]: "### Page 1\nThe complement system is part of innate immunity.\n### Page 2\nThe classical pathway starts with C1q binding antibodies. The membrane attack complex lyses bacteria.",
  [U2]: "### Page 1\nThe nephron filters blood. The loop of Henle concentrates urine."
};
const deps = {
  manifest: async () => [
    { id: U1, courseId: "medical-immunology", number: 5, title: "Complement", size: 10, kind: "file" },
    { id: U2, courseId: "medical-immunology", number: 6, title: "Kidney basics", size: 11, kind: "file" }
  ],
  file: async (id) => new TextEncoder().encode(texts[id]).buffer,
  toText: async (_, buf) => new TextDecoder().decode(buf)
};
let t = Date.UTC(2026, 11, 21, 10);
await syncKb({ DB }, { now: t, deps, maxDocs: 5 });

// ---- مزوّد وهمي: بث SSE بمقاطع، ومنها استدعاءات أدوات مقطّعة
const enc = new TextEncoder();
const sseOf = (chunks) => new ReadableStream({ start(c) { for (const ch of chunks) c.enqueue(enc.encode("data: " + JSON.stringify({ choices: [{ delta: ch }] }) + "\n\n")); c.enqueue(enc.encode("data: [DONE]\n\n")); c.close(); } });
const toolCall = (name, args, id = "call_" + name) => [
  { tool_calls: [{ index: 0, id, type: "function", function: { name, arguments: "" } }] },
  { tool_calls: [{ index: 0, function: { arguments: JSON.stringify(args).slice(0, 10) } }] },
  { tool_calls: [{ index: 0, function: { arguments: JSON.stringify(args).slice(10) } }] }
];
let sent = [], plan = [];
const fetchMock = async (url, init) => {
  const body = JSON.parse(init.body); sent.push({ url, body });
  const step = plan.shift() || { status: 500 };
  if (step.status && step.status !== 200) return new Response("{}", { status: step.status });
  if (step.json) return new Response(JSON.stringify({ choices: [{ message: { content: step.json } }] }), { status: 200 });
  return new Response(sseOf(step.sse), { status: 200, headers: { "content-type": "text/event-stream" } });
};
const users = { 1: { id: 1, role: "student" }, 2: { id: 2, role: "student" } };
const env = { DB, GROQ_API_KEY: "qk", DAILY_QUOTA_UNITS: "50" };
const ask = async (uid, body, e = env) => {
  const req = new Request("https://m.test/api/assistant/ask", { method: "POST", headers: { "content-type": "application/json", origin: "https://m.test" }, body: JSON.stringify({ stream: true, ...body }) });
  const res = await handleAssistant(req, { ASSISTANT_V12: "0", ...e }, { currentUser: async () => users[uid], now: () => t, fetch: fetchMock });
  const txt = await new Response(res.body).text();
  return txt.split("\n\n").filter(Boolean).map((l) => JSON.parse(l.replace(/^data: /, "")));
};
const api = async (uid, path, method = "GET", body = null, origin = "https://m.test") => {
  const res = await handleAssistant(new Request("https://m.test" + path, { method, headers: { origin, "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined }), env, { currentUser: async () => users[uid], now: () => t, fetch: fetchMock });
  return { s: res.status, j: await res.json() };
};
const answer = (ev) => { let s = ""; for (const e of ev) { if (e.reset) s = ""; if (e.d) s += e.d; } return s; };

// ---- بحث ثم قراءة ثم جواب
plan = [
  { sse: [{ content: "دعني أبحث…" }, ...toolCall("search_lectures", { query: "membrane attack complex" })] },
  { sse: toolCall("read_lecture", { lecture: "L1", from_page: 2 }) },
  { sse: [{ content: "معقد الهجوم الغشائي يحلّ البكتيريا " }, { content: "(م1، ص 2)." }] }
];
let ev = await ask(1, { question: "اقرأ لي عن معقد الهجوم الغشائي" });
const steps = ev.filter((e) => e.step);
ok(steps.map((s) => s.step.tool + ":" + s.step.state).join() === "search_lectures:run,search_lectures:done,read_lecture:run,read_lecture:done", "خطوات الوكيل تُبث للواجهة بالترتيب");
ok(answer(ev) === "معقد الهجوم الغشائي يحلّ البكتيريا (م1، ص 2).", "كلام ما قبل الأداة يُمحى والجواب النهائي كاملاً");
ok(sent.length === 3 && sent[0].body.tools.length === 9 && sent[0].body.tool_choice === "auto", "الأدوات التسع تُرسل للنموذج");
const toolMsgs = sent[2].body.messages.filter((m) => m.role === "tool");
ok(toolMsgs.length === 2 && /\[م1\] L1 · المناعة الطبية — lecture 5: Complement \(p\.2\)/.test(toolMsgs[0].content) && /\[p\.2\] The classical pathway/.test(toolMsgs[1].content) && !/\[p\.1\]/.test(toolMsgs[1].content), "نتائج البحث برقم المصدر ومرجع المحاضرة، والقراءة من الصفحة المطلوبة");
const asst = sent[1].body.messages.find((m) => m.role === "assistant" && m.tool_calls);
ok(asst && asst.tool_calls[0].function.arguments === JSON.stringify({ query: "membrane attack complex" }), "استدعاء الأداة المقطّع في البث يُجمَّع صحيحاً");
const done = ev.at(-1);
ok(done.done && done.steps === 2 && done.via === "groq" && /^[0-9a-f-]{36}$/.test(done.conversation), "النهاية: عدد الخطوات ورقم المحادثة");
const lastSources = ev.filter((e) => e.sources).at(-1).sources;
ok(lastSources[0].href === "course.html?id=medical-immunology#lec-5" && lastSources[0].page === 2, "المصادر تتجمع من الأدوات مع روابط المحاضرة");

// ---- ذاكرة المحادثة: السؤال التالي يرى ما قبله من الخادم لا من الواجهة
const conv = done.conversation;
plan = [{ sse: [{ content: "نعم، عبر C5b-9." }] }]; sent = [];
ev = await ask(1, { question: "وما مكوّناته؟", conversation: conv, history: [{ role: "user", content: "مزوّر" }] });
const msgs = sent[0].body.messages;
ok(msgs.some((m) => m.role === "user" && m.content === "اقرأ لي عن معقد الهجوم الغشائي") && msgs.some((m) => m.role === "assistant" && /يحلّ البكتيريا/.test(m.content)) && !msgs.some((m) => m.content === "مزوّر"), "المحادثة المحفوظة هي الذاكرة");
ok(ev.at(-1).conversation === conv, "المحادثة نفسها تستمر");
let r = await api(1, "/api/assistant/conversations");
ok(r.s === 200 && r.j.items.length === 1 && r.j.items[0].title === "اقرأ لي عن معقد الهجوم الغشائي", "قائمة المحادثات بعنوان أول سؤال");
r = await api(1, "/api/assistant/conversations/" + conv);
ok(r.j.messages.length === 4 && r.j.messages[1].sources[0].courseId === "medical-immunology", "المحادثة كاملة مع مصادر كل جواب");
ok((await api(2, "/api/assistant/conversations/" + conv)).s === 404, "طالب آخر لا يرى محادثتي");
plan = [{ sse: [{ content: "جواب" }] }]; sent = [];
await ask(2, { question: "سؤال", conversation: conv });
ok(!sent[0].body.messages.some((m) => /معقد الهجوم/.test(m.content || "")), "لا يستطيع طالب حقن محادثة غيره في ذاكرته");

// ---- اختبار تفاعلي من محاضرة
plan = [
  { sse: toolCall("make_quiz", { lecture: "L1", count: 3 }) },
  { json: '{"items":[{"q":"What forms the MAC?","options":["C1q","C5b-9","IgG","C3a"],"correct":1,"page":2,"why":"C5b-9"}]}' },
  { sse: [{ content: "بالتوفيق!" }] }
]; sent = [];
ev = await ask(1, { question: "اختبرني على complement" });
const quiz = ev.find((e) => e.quiz);
ok(quiz && quiz.quiz.mode === "quiz" && quiz.quiz.items[0].correct === 1 && quiz.quiz.file === "api/file/" + U1, "make_quiz يعرض اختباراً تفاعلياً مع رابط ملفه");
ok(/3 أسئلة اختيار/.test(sent[1].body.messages.at(-1).content) && /\[p\.2\]/.test(sent[1].body.messages[0].content), "الاختبار من نص المحاضرة نفسها وبالعدد المطلوب");
ok(answer(ev) === "بالتوفيق!", "الوكيل لا يكرر الأسئلة");

// ---- مزوّد لا يدعم الأدوات (400) ← التالي
env.GEMINI_API_KEY = "gk";
plan = [{ status: 400 }, { sse: [{ content: "من Groq" }] }]; sent = [];
ev = await ask(1, { question: "neutrophils?" });
ok(answer(ev) === "من Groq" && ev.at(-1).via === "groq" && sent[0].url.includes("generativelanguage"), "Gemini يرفض ← Groq يكمل");
delete env.GEMINI_API_KEY;

// ---- الوكيل يفشل كله ← المسار البسيط (بث بلا أدوات)
plan = [{ status: 500 }, { sse: [{ content: "بلا أدوات" }] }]; sent = [];
ev = await ask(1, { question: "اقرأ لي عن nephron" });
ok(answer(ev) === "بلا أدوات" && sent[0].body.tools && !sent[1].body.tools, "فشل الوكيل ← جواب عادي بدل الخطأ");

// ---- AGENT=0 يوقفه، ومحاضرة مختارة تبقى بلا أدوات
plan = [{ sse: [{ content: "x" }] }]; sent = [];
await ask(1, { question: "nephron?" }, { ...env, AGENT: "0" });
ok(!sent[0].body.tools, "AGENT=0 يوقف الوكيل");
plan = [{ sse: [{ content: "x" }] }]; sent = [];
await ask(1, { question: "nephron?", pages: [{ p: 1, t: "The nephron filters blood" }] });
ok(!sent[0].body.tools && !sent[0].body.messages[0].content.includes("Lecture excerpts:"), "سؤال عن ملف مختار: مباشر بلا أدوات");

// ---- Workers AI وحده: استدعاء الأدوات بصيغته
let wcalls = [];
const AI = {
  async run(model, o) {
    wcalls.push({ model, o });
    if (/reranker/.test(model)) return { response: o.contexts.map((_, i) => ({ id: i, score: i })) }; // يعكس الترتيب
    if (/8b-instruct-fast/.test(model)) return { response: "complement" };
    if (o.tools && !wcalls.some((w) => w.o.tools && w !== wcalls.at(-1))) return { response: null, tool_calls: [{ name: "search_lectures", arguments: { query: "complement pathway" } }] };
    return { response: "جواب من Workers" };
  }
};
plan = []; sent = [];
ev = await ask(1, { question: "اقرأ عن classical pathway" }, { DB, AI, DAILY_QUOTA_UNITS: "50" });
const toolRun = wcalls.filter((w) => /llama-3.3/.test(w.model));
ok(answer(ev) === "جواب من Workers" && toolRun.length === 2 && toolRun[0].o.tools[0].name === "search_lectures", "Workers AI: نموذج الأدوات يبحث ثم يجيب");
ok(!toolRun[1].o.messages.some((m) => m.role === "tool") && toolRun[1].o.messages.some((m) => /Tool result:/.test(m.content)), "نتائج الأدوات تصل Workers AI كرسالة نصية");

// ---- الترتيب الأدق
const items = [{ text: "a" }, { text: "b" }, { text: "c" }];
ok((await rerank({ AI }, "q", items, 2)).map((x) => x.text).join() === "c,b", "نموذج الترتيب يقدّم الأقرب معنى");
ok((await rerank({}, "q", items, 2)).map((x) => x.text).join() === "a,b", "بلا Workers AI: الترتيب الأصلي");

// ---- القائمة الجانبية (ai127): البحث في النصوص، إعادة التسمية، التثبيت
ok((await api(1, "/api/assistant/conversations")).j.items[0].pinned === false, "المحادثة غير مثبّتة افتراضياً");
r = await api(1, "/api/assistant/conversations?q=" + encodeURIComponent("C5b-9"));
ok(r.j.items.length === 1 && /C5b-9/.test(r.j.items[0].hit), "البحث يجد المحادثة من نص الجواب ويعرض المقطع");
ok((await api(1, "/api/assistant/conversations?q=" + encodeURIComponent("لا_يوجد%"))).j.items.length === 0, "بحث بلا نتيجة (ورموز LIKE لا تطابق كل شيء)");
ok((await api(2, "/api/assistant/conversations?q=" + encodeURIComponent("C5b-9"))).j.items.length === 0, "البحث في محادثاتي فقط");
ok((await api(1, "/api/assistant/conversations/" + conv, "PATCH", { title: "  معقد   الهجوم  ", pinned: true })).j.ok, "تعديل الاسم والتثبيت");
r = await api(1, "/api/assistant/conversations");
ok(r.j.items[0].title === "معقد الهجوم" && r.j.items[0].pinned === true, "الاسم الجديد والتثبيت محفوظان");
ok((await api(1, "/api/assistant/conversations/" + conv, "PATCH", { title: "   " })).s === 400, "اسم فارغ مرفوض");
ok((await api(2, "/api/assistant/conversations/" + conv, "PATCH", { title: "سرقة" })).s === 404, "طالب آخر لا يعدّل محادثتي");
ok((await api(1, "/api/assistant/conversations/" + conv, "PATCH", { title: "x" }, "https://evil.test")).s === 403, "تعديل من موقع آخر مرفوض");

// ---- حذف المحادثة
ok((await api(1, "/api/assistant/conversations/" + conv, "DELETE")).j.ok && (await api(1, "/api/assistant/conversations/" + conv)).s === 404, "حذف المحادثة");

console.log("ASSISTANT AGENT OK: " + n + " checks");
