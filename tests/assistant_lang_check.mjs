// node --no-warnings tests/assistant_lang_check.mjs — ما يصل إلى النموذج: لغة الشرح (الإنجليزية افتراضياً، والعربية لمن يختارها)،
// المسار القديم (ASSISTANT_V12=0): ما زال طريق الرجوع للطلاب إن أُطفئ المساعد الجديد
// صورة صفحة ← بلا بحث بكلمات السؤال ولا مصادر لا علاقة لها، «كمل» و«اريد مصطلحات» ← متابعة للموضوع نفسه،
// بيانات المنصة لسؤال عنها فقط، وسبب كل انتقال إلى مزوّد احتياطي يُحفظ مع الجواب.
// يعيد حالة المستخدم في 22 ديسمبر: صورة صفحة كتب معها «اشرح بالانكلزي» فجاء الجواب عربياً من نموذج احتياطي.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createMockD1 } from "./mock_d1.mjs";
import { handleAssistant, answerRules, replyLangOf, isFollowUp, systemPrompt, EN_ASK, resetCooling } from "../functions/_lib/assistant.js";

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const DB = createMockD1();
for (const f of ["0013_ai_chat", "0025_assistant_kb", "0027_ai_conversations", "0028_kb_meta", "0030_kb_vec", "0031_ai_conv_pin", "0036_ai_eval_runs"]) DB._db.exec(readFileSync(new URL("../migrations/" + f + ".sql", import.meta.url), "utf8"));

// ---- لغة الجواب
for (const s of ["اشرح بالانكلزي", "اشرح بالإنجليزية", "اشرح بالانجليزي", "شرح انجلش", "explain in English", "باللغة الانكليزية"]) ok(EN_ASK.test(s) && replyLangOf(s, "ar") === "en", "طلب صريح بالإنجليزية يُفهم بكل كتابة: " + s);
ok(replyLangOf("اشرح بالانكلزي مع ترجمة عربي", "ar") === "bi", "«بالانكلزي مع ترجمة عربي» ← إنجليزي وتحته الترجمة");
ok(replyLangOf("ما وظيفة الكلية؟", "en") === "en" && replyLangOf("ما وظيفة الكلية؟", undefined) === "en", "الإنجليزية افتراضياً حتى لسؤال مكتوب بالعربية");
ok(replyLangOf("ما وظيفة الكلية؟", "ar") === "ar", "من اختار العربية يأخذ الشرح العربي");
ok(replyLangOf("What does the loop of Henle do?", "ar") === "en", "اختار العربية وكتب بالإنجليزية ← إنجليزي");
ok(replyLangOf("اشرحها بالعربي", "en") === "ar", "«بالعربي» صراحة ← عربي");
ok(replyLangOf("اريد مصطلحات انكليزية طبية مو بس عربي", "ar") === "ar", "«مصطلحات انكليزية» مع اختيار العربية ← شرح عربي بالمصطلحات");
const H = [{ role: "user", content: "اشرحلي بشكل عميق جدا هذا السكرين" }, { role: "assistant", content: "Kidney functions:\n- Why we need kidneys\n- Regul\n…" }];
ok(isFollowUp("اريد مصطلحات انكليزية طبية مو بس عربي اربط كل شي سوى", H) && isFollowUp("كمل شرح", H) && isFollowUp("continue", H), "طلبات المتابعة تُعرف");
ok(!isFollowUp("ما وظيفة الكلية؟", H) && !isFollowUp("كمل شرح", []), "سؤال جديد، أو «كمل» بلا جواب سابق ← ليس متابعة");
ok(!systemPrompt("quiz", { lang: "en", hasPages: true }).includes(answerRules("en")), "الاختبار JSON بلا قواعد الكتابة");
ok(/why» in English/.test(systemPrompt("quiz", { lang: "en", hasPages: true })) && /why» in Arabic/.test(systemPrompt("quiz", { lang: "ar", hasPages: true })), "سبب الإجابة في الاختبار بلغة الشرح");

// ---- المعالج مع مزوّد وهمي
let t = Date.UTC(2026, 11, 22, 17);
const enc = new TextEncoder();
const sseOf = (chunks, finish) => new ReadableStream({ start(c) {
  for (const ch of chunks) c.enqueue(enc.encode("data: " + JSON.stringify({ choices: [{ delta: { content: ch } }] }) + "\n\n"));
  if (finish) c.enqueue(enc.encode("data: " + JSON.stringify({ choices: [{ delta: {}, finish_reason: finish }] }) + "\n\n"));
  c.enqueue(enc.encode("data: [DONE]\n\n")); c.close();
} });
let sent = [], plan = [];
const fetchMock = async (url, init) => {
  const body = JSON.parse(init.body); sent.push({ url, body });
  const step = plan.shift() || { status: 500 };
  if (step.status) return new Response(step.body || "{}", { status: step.status });
  return new Response(sseOf(step.sse, step.finish), { status: 200, headers: { "content-type": "text/event-stream" } });
};
const ask = async (body, env) => {
  const req = new Request("https://m.test/api/assistant/ask", { method: "POST", headers: { "content-type": "application/json", origin: "https://m.test" }, body: JSON.stringify({ stream: true, ...body }) });
  const res = await handleAssistant(req, { ASSISTANT_V12: "0", ...env }, { currentUser: async () => ({ id: 1, role: "student" }), now: () => (t += 60000), fetch: fetchMock });
  return (await new Response(res.body).text()).split("\n\n").filter((l) => l.startsWith("data:")).map((l) => JSON.parse(l.replace(/^data: /, "")));
};
const sys = (i = 0) => sent[i].body.messages[0].content;
const userText = (i = 0) => { const m = sent[i].body.messages.at(-1); return Array.isArray(m.content) ? m.content[0].text : m.content; };
const env = { DB, ASSISTANT_SKILLS: "0", GROQ_API_KEY: "k", GROQ_MODEL: "meta-llama/llama-4-scout-17b-16e-instruct", DAILY_QUOTA_UNITS: "50" };
const lastMeta = () => JSON.parse(DB._db.prepare("SELECT meta FROM ai_messages WHERE role='assistant' ORDER BY id DESC LIMIT 1").get().meta || "{}");

// 1) سؤال عربي بلا اختيار ← جواب إنجليزي، والقاعدة في آخر التعليمات وفي رسالة الطالب نفسها
plan = [{ sse: ["The nephron is the functional unit of the kidney."] }]; sent = [];
await ask({ question: "ما هي الكلية ووظيفتها؟" }, env);
ok(sys().endsWith(answerRules("en")) && !sys().includes(answerRules("ar")), "الإنجليزية افتراضياً: قواعدها آخر التعليمات");
ok(/\(Answer in English\.\)$/.test(userText()), "«Answer in English» في رسالة الطالب نفسها (تلتزم بها النماذج الصغيرة أكثر)");
ok(/Use your own medical knowledge fully/.test(sys()) && /never a limit on the answer/.test(sys()), "مدرّس كامل يستعمل معرفته، والمحاضرات سياق لا قيد");
ok(!/Platform data/.test(sys()) && /^Today: /m.test(sys()), "سؤال طبي ← بلا كتلة بيانات المنصة الطويلة");
ok(sent[0].body.max_tokens === 2500 && !sent[0].body.tools, "حدّ أكبر للجواب، وجواب مباشر بطلب واحد بلا وكيل");

// 2) من اختار العربية: شكل المصطلح في سطر وتحته الشرح
plan = [{ sse: ["**Nephron**\nالوحدة الوظيفية للكلية."] }]; sent = [];
await ask({ question: "ما هي الكلية ووظيفتها؟", explain: "ar" }, env);
ok(sys().endsWith(answerRules("ar")) && /سطر مستقل/.test(sys()) && userText() === "ما هي الكلية ووظيفتها؟", "لغة الشرح العربية ← شكل طلب 47 كما هو");

// 3) سؤال عن المنصة ← بياناتها كاملة
plan = [{ sse: ["Your next exam…"] }]; sent = [];
await ask({ question: "شنو أذاكر اليوم؟" }, env); // «متى امتحاني» صار جواباً مباشراً من ميدكسا (assistant_platform_check)؛ التخطيط ما زال يمر بالنموذج مع بيانات المنصة
ok(/Platform data \(from the site's database\)/.test(sys()), "سؤال عن الامتحانات ← بيانات المنصة");

// 4) صورة صفحة كما أرسلها: «اشرح بالانكلزي» — جواب إنجليزي، بلا بحث بكلمات السؤال، وأطول
plan = [{ sse: ["## Personality traits\n- **Cardinal traits**"], finish: "length" }]; sent = [];
let ev = await ask({ question: "اشرح بالانكلزي", explain: "ar", image: "data:image/png;base64,iVBORw0KGgo=" }, env);
ok(sys().endsWith(answerRules("en")) && /\(Answer in English\.\)$/.test(userText()), "«بالانكلزي» مع صورة ← إنجليزي ولو كانت لغة الشرح العربية");
ok(/The student attached an image/.test(sys()) && !/Lecture excerpts:\n/.test(sys()) && !ev.some((e) => e.sources && e.sources.length), "الصورة موضوع السؤال: لا بحث بكلماته ولا مصادر لا علاقة لها");
ok(sent[0].body.max_tokens === 4000 && ev.find((e) => e.done).cut === 1, "صورة ← 4000، وجواب قطعه الحد يحمل cut (زر «أكمل الجواب»)");
ok(lastMeta().via === "groq" && /llama-4-scout/.test(lastMeta().model) && lastMeta().lang === "en", "يُحفظ أي نموذج أجاب وبأي لغة");

// 5) المتابعة بعد جواب انقطع (لم يُحفظ): تصل مع ما وصل منه، بلا وكيل
const partial = [{ role: "user", content: "اشرحلي بشكل عميق جدا هذا السكرين" }, { role: "assistant", content: "Kidney functions:\n- Why we need kidneys\n- Regul\n…" }];
plan = [{ sse: ["**Kidney**…"] }]; sent = [];
ev = await ask({ question: "كمل شرح", history: partial }, env);
ok(sent.length === 1 && !sent[0].body.tools && /instruction about your previous answer/.test(sys()), "«كمل» ← متابعة للموضوع نفسه بلا وكيل");
ok(sent[0].body.messages.some((m) => m.role === "assistant" && /Regul/.test(m.content)) && sent[0].body.max_tokens === 4000, "الجواب الناقص يصل للنموذج، وحدّ أعلى");

// 6) Gemini يرفض ← سبب الرفض يُحفظ مع الجواب (للتشخيص)، والاحتياطي يجيب
resetCooling();
plan = [{ status: 400, body: '{"error":{"message":"Invalid argument: reasoning_effort"}}' }, { sse: ["From Groq."] }]; sent = [];
await ask({ question: "Explain GFR" }, { ...env, GEMINI_API_KEY: "g" });
const f = lastMeta().fails || [];
ok(f.length === 1 && /^gemini: gemini-flash-latest 400 .*reasoning_effort/.test(f[0]) && lastMeta().via === "groq", "سبب فشل Gemini يُحفظ: " + f[0]);

// 7) «قارن أجوبة المساعد» (المشرف): خمسة أسئلة ثابتة، المتابعة ترى الجواب قبلها، والنتيجة تُحفظ كاملة
resetCooling(); sent = [];
const usedBefore = (DB._db.prepare("SELECT COALESCE(SUM(used),0) AS n FROM ai_quota WHERE user_id = 1").get() || {}).n;
plan = [1, 2, 3, 4, 5].map((i) => ({ sse: ["Answer " + i + " about the kidney."] }));
const er = await handleAssistant(new Request("https://m.test/api/assistant/eval?set=compare", { method: "POST", headers: { origin: "https://m.test" } }), env, { currentUser: async () => ({ id: 1, role: "admin" }), now: () => (t += 60000), fetch: fetchMock });
const ej = await er.json();
ok(ej.ok && ej.cases.length === 5 && sent.length === 5 && ej.cases.every((c) => c.english && c.via === "groq" && /llama-4-scout/.test(c.model)), "خمسة أسئلة، طلب واحد لكل سؤال، ومعها النموذج الذي أجاب");
ok(sent[1].body.messages.some((m) => m.role === "assistant" && m.content === "Answer 1 about the kidney.") && /instruction about your previous answer/.test(sent[1].body.messages[0].content), "سؤال المتابعة يرى الجواب الذي قبله");
const saved = DB._db.prepare("SELECT kind, result FROM ai_eval_runs ORDER BY id DESC LIMIT 1").get();
ok(saved && saved.kind === "compare" && JSON.parse(saved.result).cases[4].text === "Answer 5 about the kidney.", "النتيجة تُحفظ للمقارنة قبل وبعد");
ok(DB._db.prepare("SELECT COALESCE(SUM(used),0) AS n FROM ai_quota WHERE user_id = 1").get().n === usedBefore, "لا يُخصم من حصة المشرف ولا يُحفظ في محادثاته");
const st = await handleAssistant(new Request("https://m.test/api/assistant/eval?set=compare", { method: "POST", headers: { origin: "https://m.test" } }), env, { currentUser: async () => ({ id: 2, role: "student" }), now: () => t, fetch: fetchMock });
ok(st.status === 403, "الطالب لا يشغّل المقارنة");

console.log("PASS assistant language & prompt: " + n + " checks");
