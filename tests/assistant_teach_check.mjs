// node --no-warnings tests/assistant_teach_check.mjs — «شرحه سطحي» (محمد 23 ديسمبر): طلب الشرح يُطلب له العمق لكل نقطة
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createMockD1 } from "./mock_d1.mjs";
import { handleAssistant, resetCooling, teachRule, kmodeRule, EXPLAIN_RE, extraParams } from "../functions/_lib/assistant.js";

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

ok(["اشرح لي الصفحة 1", "اعد الشرح", "ليش يقل الترشيح؟", "explain page 3", "why does GFR fall?", "وضّح آلية الرينين"].every((q) => EXPLAIN_RE.test(q)) && !["هلو", "ما هو معدل الترشيح الطبيعي", "كم عدد المحاضرات"].some((q) => EXPLAIN_RE.test(q)), "يعرف طلب الشرح");
const tr = teachRule("ar");
ok(/paraphrase of the slide lines is not enough/.test(tr) && /mechanism/.test(tr) && /clinical link/.test(tr) && /commonly confused/.test(tr) && /exam asks/.test(tr) && /memory trick/.test(tr) && /«الآلية:»/.test(tr) && /أسئلة امتحان محتملة/.test(tr), "قاعدة العمق: الآلية، والسريري، وما يُخلط به، والامتحان، وحيلة الحفظ، وثلاثة أسئلة");
ok(/«Mechanism:»/.test(teachRule("en")) && /Likely exam questions/.test(teachRule("en")), "وبالإنجليزية");
const kb = kmodeRule("both", "ar", { sources: true, teach: true });
ok(/point by point/.test(kb) && /labeled explanation lines/.test(kb) && /never cite them/.test(kb) && !/only what the excerpts say/.test(kb), "مع المحاضرة: كل نقطة من الملف ثم شرحها تحتها، والاستشهاد على كلام المحاضرة فقط");
ok(/only what the excerpts say/.test(kmodeRule("both", "ar", { sources: true })), "السؤال العادي بلا تغيير");
ok(extraParams({ name: "gemini", model: "gemini-flash-lite-latest" }, {}).reasoning_effort === "low" && extraParams({ name: "gemini", model: "gemini-flash-lite-latest" }, { AI_EFFORT: "medium" }).reasoning_effort === "medium", "تفكير متوسط لطلب الشرح فقط");

// ---- المعالج
const DB = createMockD1();
for (const f of ["0001_init", "0013_ai_chat", "0027_ai_conversations", "0039_ai_cooldown", "0040_ai_usage", "0042_ai_limits", "0043_ai_limit_requests"]) DB._db.exec(readFileSync(new URL("../migrations/" + f + ".sql", import.meta.url), "utf8"));
const enc = new TextEncoder();
let sent = [];
const fetchMock = async (url, init) => {
  const body = JSON.parse(init.body); sent.push(body);
  return new Response(new ReadableStream({ start(c) { c.enqueue(enc.encode("data: " + JSON.stringify({ model: body.model, choices: [{ delta: { content: "**Glomerular filtration**\nشرح (ص 1)" } }] }) + "\n\n")); c.enqueue(enc.encode("data: [DONE]\n\n")); c.close(); } }), { status: 200, headers: { "content-type": "text/event-stream" } });
};
const env = { DB, ASSISTANT_SKILLS: "0", GEMINI_API_KEY: "g", AI_PROVIDERS: "gemini", DAILY_QUOTA_UNITS: "30" };
let t = Date.UTC(2026, 11, 23, 23);
const ask = async (body, role = "admin", e = env) => {
  const req = new Request("https://m.test/api/assistant/ask", { method: "POST", headers: { "content-type": "application/json", origin: "https://m.test" }, body: JSON.stringify({ stream: true, explain: "ar", ...body }) });
  const res = await handleAssistant(req, e, { currentUser: async () => ({ id: role === "admin" ? 1 : 2, role }), now: () => (t += 1000), fetch: fetchMock });
  await new Response(res.body).text();
  return sent[sent.length - 1];
};
const pages = [{ p: 1, t: "Glomerular filtration and tubular reabsorption are closely linked. A 10% fall in reabsorption would raise urine volume 13-fold." }];
resetCooling();
let b = await ask({ question: "اشرح لي الصفحة 1", pages, courseName: "Physiology of Kidney", lectureTitle: "Renal Tubular Reabsorption and Secretion" });
const sys = b.messages[0].content;
ok(/Teaching depth/.test(sys) && /point by point/.test(sys) && /\[ص 1\] Glomerular filtration/.test(sys), "«اشرح لي الصفحة 1» مع ملف المحاضرة: قاعدة العمق ونص الصفحة في التعليمات");
ok(b.max_tokens >= 6000 && b.reasoning_effort === "medium", "خرج أطول (6000) وتفكير متوسط");
const meta = JSON.parse(DB._db.prepare("SELECT meta FROM ai_messages WHERE role='assistant' ORDER BY id DESC LIMIT 1").get().meta || "{}");
ok(meta.teach === 1, "المحادثة تحفظ أنه طلب شرح، لقياس الأثر لاحقاً");
b = await ask({ question: "A diabetic patient has pH 7.17. Best description? A) Metabolic acidosis B) Respiratory acidosis C) Mixed D) Normal" });
ok(!/Teaching depth/.test(b.messages[0].content) && b.reasoning_effort === "low" && b.max_tokens === 4096, "سؤال الاختيار بلا تغيير");
b = await ask({ question: "هلو" });
ok(!/Teaching depth/.test(b.messages[0].content), "التحية بلا تغيير");
b = await ask({ question: "اشرح لي الصفحة 1", pages }, "student");
ok(!/Teaching depth/.test(b.messages[0].content) && b.reasoning_effort === "low", "الطلاب بلا تغيير حتى يُفتح لهم v14");
b = await ask({ question: "اشرح لي الصفحة 1", pages }, "admin", { ...env, ASSISTANT_TEACH: "0" });
ok(!/Teaching depth/.test(b.messages[0].content), "ويُطفأ بـ ASSISTANT_TEACH=0 بلا نشر جديد");

// ---- الواجهة: «اعد الشرح» يرسل صفحات السؤال السابق
const src = readFileSync(new URL("../site/js/ai-chat.js", import.meta.url), "utf8");
ok(/loose = mode === "ask" && !pageNamed\(q\) && !pickHit\(pg, q\)/.test(src) && /else if \(loose && lastPick && lastPick\.url === file\.url\) got = lastPick\.pages/.test(src) && /conv = null; history = \[\]; lastPick = null;/.test(src) && /dropCurrent\(\); lastPick = null;/.test(src), "متابعة بلا رقم صفحة ولا كلمة من الملف تعيد صفحات السؤال السابق، وتُنسى عند محادثة جديدة");

console.log("ASSISTANT TEACH OK: " + n + " checks");
