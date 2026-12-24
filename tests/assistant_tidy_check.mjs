// node --no-warnings tests/assistant_tidy_check.mjs — نقاط الضعف التي رأيناها في محادثات محمد (23 ديسمبر 2026)، قبل وبعد لكل منها
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createMockD1 } from "./mock_d1.mjs";
import { tidyAnswer, kmodeRule, FORMAT_V12, REDO_RE, handleAssistant, resetCooling } from "../functions/_lib/assistant.js";

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

// 1) صورة: كان يبدأ بـ«لم أجد هذا في محاضراتك» قبل وصف الصورة
ok(/describe and explain what it shows directly/.test(kmodeRule("both", "ar", { sources: false, image: true })) && !/describe and explain/.test(kmodeRule("both", "ar", { sources: false })), "سؤال الصورة: بلا سطر المحاضرات");

// 3) نقطة فارغة وقسم محاضرات حشو في سؤال عام بلا مصادر
let before = "B\n\n**من محاضراتك في ميدكسا**\n- لا توجد ملفات محاضرات لهذا السؤال.\n\n**من المعرفة الطبية العامة**\n- \n**potassium**\nالبوتاسيوم يدخل الخلايا مع الأنسولين.";
let after = tidyAnswer(before, { question: "x A) a B) b C) c D) d", mcq: true, noSources: true });
ok(after === "B\n\n**potassium**\nالبوتاسيوم يدخل الخلايا مع الأنسولين.", "بلا مصادر: لا قسم محاضرات فارغ ولا نقطة فارغة ولا عنوان وحيد\n" + after);
ok(tidyAnswer(before, { noSources: false }).includes("**من محاضراتك في ميدكسا**"), "ومع مصادر يبقى القسم كما هو");
ok(!/^\s*-\s*$/m.test(tidyAnswer("**Term**\n- \nشرح", {})), "النقطة الفارغة تُحذف دائماً");

// 4) حرف الجواب بعد العناوين
before = "**من المعرفة الطبية العامة**\n\nD) 25\n\n**Number needed to treat**\nواحد على فرق الخطر.";
after = tidyAnswer(before, { question: "How many? A) 4 B) 10 C) 17 D) 25 E) 40", mcq: true, noSources: true });
ok(after.startsWith("D) 25"), "حرف الجواب أولاً\n" + after);
ok(tidyAnswer("**B) Metabolic acidosis**\n\nشرح", { mcq: true }).startsWith("**B)"), "إن كان أولاً يبقى");
ok(tidyAnswer("شرح بلا اختيار\n\nD) نقطة", { mcq: false }).startsWith("شرح"), "سؤال غير اختيار: لا يُنقل شيء");

// 6) تحية في أول الشرح والطالب لم يحيِّ
before = "هلو! أهلاً بك يا زميلي في ميدكسا. إليك شرح الصفحة الأولى.\n\n**glomerular filtration**\nترشيح (ص 1).";
after = tidyAnswer(before, { question: "اشرح لي الصفحة 1" });
ok(after.startsWith("**glomerular filtration**"), "التحية والجملة التمهيدية تُحذفان\n" + after);
ok(tidyAnswer("هلا! كيف أساعدك؟", { question: "هلو", smallTalk: true }) === "هلا! كيف أساعدك؟", "والتحية رداً على تحية تبقى");
ok(/don't greet unless this message is itself a greeting/.test(FORMAT_V12) && /«here is the explanation»/.test(FORMAT_V12), "وفي التعليمات: لا تحية ولا جملة تمهيدية");

// 5) «اعد الشرح» بعد شرح عربي رجع بالإنجليزية
ok(["اعد الشرح", "أعد الشرح", "كمل", "وضحها", "اشرحها مرة ثانية", "explain again"].every((q) => REDO_RE.test(q)) && !["اعد الشرح بالانكليزي", "اعد شرح الصفحة 3", "اشرح الصفحة 1"].some((q) => REDO_RE.test(q)), "يعرف «اعد الشرح» و«كمل» المجردة");

const DB = createMockD1();
for (const f of ["0013_ai_chat", "0027_ai_conversations", "0039_ai_cooldown", "0040_ai_usage", "0042_ai_limits", "0043_ai_limit_requests"]) DB.applyLoose(f);
const enc = new TextEncoder();
let sent = [], reply = "x";
const fetchMock = async (url, init) => { const body = JSON.parse(init.body); sent.push(body); return new Response(new ReadableStream({ start(c) { c.enqueue(enc.encode("data: " + JSON.stringify({ choices: [{ delta: { content: reply } }] }) + "\n\n")); c.enqueue(enc.encode("data: [DONE]\n\n")); c.close(); } }), { status: 200, headers: { "content-type": "text/event-stream" } }); };
const env = { DB, ASSISTANT_SKILLS: "0", GEMINI_API_KEY: "g", AI_PROVIDERS: "gemini", DAILY_QUOTA_UNITS: "30" };
let t = Date.UTC(2026, 11, 24, 6);
const ask = async (body) => {
  const req = new Request("https://m.test/api/assistant/ask", { method: "POST", headers: { "content-type": "application/json", origin: "https://m.test" }, body: JSON.stringify({ stream: true, ...body }) });
  const res = await handleAssistant(req, env, { currentUser: async () => ({ id: 1, role: "admin" }), now: () => (t += 1000), fetch: fetchMock });
  const txt = await new Response(res.body).text();
  return txt.split("\n").filter((l) => l.startsWith("data: ")).map((l) => { try { return JSON.parse(l.slice(6)); } catch { return {}; } });
};
resetCooling();
let b; await ask({ question: "اعد الشرح", explain: "en", history: [{ role: "user", content: "اشرح لي الصفحة 1" }, { role: "assistant", content: "**glomerular filtration**\nالكبيبة ترشح كمية كبيرة من البلازما في كل دقيقة، وهذا أول خطوة في تكوين البول." }] });
b = sent[sent.length - 1];
ok(/explain in Arabic and keep each medical term/.test(b.messages[0].content) && !/explain in English, even when/.test(b.messages[0].content), "«اعد الشرح» بعد شرح عربي: الجواب بالعربية حتى لو كان الاختيار إنجليزياً");
await ask({ question: "اعد الشرح بالانكليزي", explain: "ar", history: [{ role: "user", content: "اشرح" }, { role: "assistant", content: "شرح عربي طويل عن الكبيبة والترشيح" }] });
ok(/The student's explicit request wins/.test(sent[sent.length - 1].messages[0].content) && /explain in Arabic/.test(sent[sent.length - 1].messages[0].content), "ومع طلب لغة صريح لا يتغير اختياره، وتبقى قاعدة «طلب الطالب الصريح يغلب»");

// من البداية للنهاية: الجواب المرتب يصل الطالب ويُحفظ
reply = "**من المعرفة الطبية العامة**\n\nD) 25\n\n**Number needed to treat**\nواحد على فرق الخطر.";
const ev = await ask({ question: "Over 5 years stroke 10% vs 6%. How many to treat? A) 4 B) 10 C) 17 D) 25 E) 40", explain: "ar" });
const last = ev.filter((e) => e.d !== undefined).slice(-1)[0].d;
ok(ev.some((e) => e.reset) && last.startsWith("D) 25"), "البث: يرسل النص المرتب بعد إعادة الضبط");
ok(DB._db.prepare("SELECT content FROM ai_messages WHERE role='assistant' ORDER BY id DESC LIMIT 1").get().content.startsWith("D) 25"), "والمحفوظ هو المرتب");
reply = "**glomerular filtration**\nترشيح.";
const ev2 = await ask({ question: "ما هو الترشيح الكبيبي؟", explain: "ar" });
ok(!ev2.some((e) => e.reset), "جواب سليم: لا إعادة ضبط");

console.log("ASSISTANT TIDY OK: " + n + " checks");
