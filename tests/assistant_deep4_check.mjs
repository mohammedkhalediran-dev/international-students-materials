// node tests/assistant_deep4_check.mjs — المحرك الرابع للشرح العميق وأداة القياس: الأسطر العامة تُكشف وتُراجع، والطالب لا يرى تغييراً
import assert from "node:assert/strict";
import { weakLines, applyRefine, finish4, flagNumbers4, deepRules4, deepV4On, cacheKey } from "../functions/_lib/deep-explain.js";
import { readFileSync } from "node:fs";
import { createMockD1 } from "./mock_d1.mjs";
import { handleAssistant } from "../functions/_lib/assistant.js";
import { SRC_SET, DEPTH_SET, gradeSrc, gradeDepth, ABSENT_RE } from "../functions/_lib/assistant-quality.js";
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

// من الجواب الحقيقي للصفحة 6 (25 ديسمبر، المحرك الثالث)
const REAL = ["## الأفكار", "### Testis Functions", "> Reproductive functions (produce sperm) (ص 6)",
  "**ما هو؟** العضو التناسلي الذكري الأساسي.",
  "**لماذا؟** لضمان القدرة على الإنجاب والتكاثر وظهور الصفات الجنسية الذكرية (إضافة).",
  "**كيف؟** الهرمون اللوتيني يحفّز خلايا لايديغ، فتصنع التستوستيرون من الكوليسترول. (إضافة)",
  "### Testicular Lobules", "**لماذا؟** لتوفير البنية المكانية والبيئة الكيميائية اللازمة لعمل خلايا الإنتاج والهرمونات (إضافة).",
  "## الربط", "- نسيجياً: يتألف غلافها الخارجي من نسيج ضام كثيف.", "حيلة الحفظ: الغمدية تحيط.",
  "## أسئلة", "1. A 28-year-old male presents with a scrotal mass.", "A) Tunica albuginea",
  "## كلمات صعبة", "- Tunica albuginea: غلاف أبيض."].join("\n");
const weak = weakLines(REAL);
ok(weak.length === 2 && /لضمان/.test(weak[0].line) && /لتوفير/.test(weak[1].line), "two generic lines found, the causal one kept: " + weak.length);
ok(weakLines("**لماذا؟** لتقليل الاحتكاك، لأن الخصية تتحرك داخل الصفن مع كل خطوة وتغيّر حرارة. (إضافة)").length === 0, "a goal with a real cause is not weak");
const fx = applyRefine(REAL, weak, "1| **لماذا؟** النخامية تفرز الهرمون اللوتيني فيأمر خلايا لايديغ بصنع التستوستيرون، ومن دونه يتوقف نضج النطف. (إضافة)\n2| احذف\nكلام زائد");
ok(fx.changed === 2 && /\*\*لماذا؟\*\* النخامية تفرز/.test(fx.text) && !/لتوفير البنية/.test(fx.text), "rewritten in place, and the line with no real cause removed");
ok((fx.text.match(/\(إضافة\)/g) || []).length === 2 && !/كلام زائد/.test(fx.text), "one mark a line, nothing extra added");
ok(applyRefine(REAL, weak, "1| Testosterone is made by Leydig cells under LH control in the testis").changed === 0, "a reply that starts in English is not used");
ok(applyRefine(REAL, weak, "").text === REAL, "empty review keeps the first answer");
const fin = finish4(REAL);
ok(/\nTunica albuginea\nغلاف أبيض\./.test(fin), "a hard word stands on its own line");
ok(/نسيج ضام كثيف\. \(إضافة\)/.test(fin) && !/تحيط\. \(إضافة\)/.test(fin), "links get the addition mark, the memory trick does not");
ok(!/28-year-old male presents with a scrotal mass\..*إضافة/.test(flagNumbers4(fin, "250 lobules", "ar")), "the patient's age is not flagged");
ok(/رقم ليس في المحاضرة/.test(flagNumbers4("## الأفكار\nعددها 777 خلية\n## أسئلة\nA 28-year-old", "250", "ar")), "an odd number in the explanation still is");
ok(/Type II alveolar cells/.test(deepRules4("ar")) && !/اللوتيني/.test(deepRules4("ar")), "worked example from another organ (the test page is not given away)");
ok(deepV4On({}) && !deepV4On({ ASSISTANT_DEEP_V4: "0" }), "off switch");
const kb = { explain: "ar", kmode: "both", pages: [{ p: 6, t: "x" }], around: [], section: "", course: "c", lecture: "l" };
ok((await cacheKey(kb)) !== (await cacheKey({ ...kb, ver: "4" })), "the new engine never reads or overwrites the students' cached explanations");
// أداة القياس
ok(SRC_SET.length === 20 && SRC_SET.filter((x) => x.none).length === 4 && new Set(SRC_SET.map((x) => x.id)).size === 20, "20 questions, 4 with no answer in the lectures");
const s1 = SRC_SET[0], src = [{ courseId: "anatomy-urogenital", number: 2, page: 6 }];
ok(gradeSrc(s1, { text: "نحو 250 فصيصاً، وفي كل منها 1-4 أنابيب", sources: src }).correct, "right answer, right page");
ok(!gradeSrc(s1, { text: "نحو 250 فصيصاً، وفي كل منها 1-4 أنابيب", sources: [{ ...src[0], page: 9 }] }).correct, "right answer, wrong page fails");
ok(!gradeSrc(SRC_SET[16], { text: "The normal count is 15 million per mL.", sources: [] }).correct && ABSENT_RE.test("Your lecture does not mention a number."), "an absent answer must be said");
ok(DEPTH_SET.length === 6 && !gradeDepth(DEPTH_SET[0], { text: "الهرمون اللوتيني ولايديغ وعقم" }, 1).correct, "depth fails while a generic line remains");

// ---- الخادم كله: الطالب كما هو اليوم، والمشرف على المحرك الرابع
const DB = createMockD1();
for (const f of ["0013_ai_chat", "0025_assistant_kb", "0027_ai_conversations", "0028_kb_meta", "0030_kb_vec", "0032_ai_study"]) DB._db.exec(readFileSync(new URL("../migrations/" + f + ".sql", import.meta.url), "utf8"));
const kv = new Map(), env = { DB, GEMINI_API_KEY: "g", AI_PROVIDERS: "gemini", DAILY_QUOTA_UNITS: "90", LECTURES: { get: async (k) => kv.get(k) || null, put: async (k, v) => { kv.set(k, v); } } };
const enc = new TextEncoder(), sent = [];
const DRAFT = REAL + "\n" + "سطر شرح طويل يكمل الجواب حتى يستحق التخزين. ".repeat(12);
const FIX = "1| النخامية تفرز الهرمون اللوتيني فيأمر خلايا لايديغ بصنع التستوستيرون، ومن دونه يتوقف نضج النطف.\n2| خلية لايديغ تلامس الوعاء والأنبوب معاً، فيصل هرمونها إلى النطف بتركيز أعلى بكثير من تركيزه في الدم.";
const stream = (failSecond) => async (url, init) => {
  const b = JSON.parse(init.body); sent.push(b);
  const second = /تراجع شرحاً/.test(JSON.stringify(b.messages));
  if (second && failSecond) return new Response("busy", { status: 503 });
  const text = second ? FIX : DRAFT;
  return new Response(new ReadableStream({ start(c) { for (const d of text.match(/[\s\S]{1,60}/g)) c.enqueue(enc.encode("data: " + JSON.stringify({ choices: [{ delta: { content: d } }] }) + "\n\n")); c.enqueue(enc.encode("data: [DONE]\n\n")); c.close(); } }), { headers: { "content-type": "text/event-stream" } });
};
const PAGE = [{ p: 6, t: "Reproductive functions (produce sperm) Endocrine functions (produce testosterone)" }];
const ask = async (role, e = env, fail = false, extra = {}) => {
  sent.length = 0;
  const res = await handleAssistant(new Request("https://x/api/assistant/ask", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ question: "اشرح لي الصفحة 6", pages: PAGE, stream: true, explain: "ar", ...extra }) }), e, { currentUser: async () => ({ id: role === "admin" ? 1 : 5, role, active: 1, name: "t" }), now: () => Date.UTC(2026, 11, 25, 9), fetch: stream(fail) });
  let shown = ""; for (const x of (await res.text()).split("\n\n")) { if (!x.startsWith("data: ")) continue; const o = JSON.parse(x.slice(6)); if (o.reset) shown = ""; if (o.d) shown += o.d; }
  return shown;
};
const st = await ask("student");
ok(sent.length === 1 && /لضمان القدرة/.test(st) && !/Type II alveolar/.test(sent[0].messages[0].content), "a student gets today's engine: one call, same instructions");
const ad = await ask("admin");
ok(sent.length === 2 && /Type II alveolar/.test(sent[0].messages[0].content), "the admin account gets the worked example and a second review");
ok(/النخامية تفرز الهرمون اللوتيني/.test(ad) && !/لضمان القدرة|لتوفير البنية/.test(ad), "the shown answer has the mechanism, not the generic line");
ok(/flash-lite/.test(sent[0].model), "the model that really answers comes first: " + sent[0].model);
const again = await ask("admin");
ok(sent.length === 0 && again === ad, "written once: the second ask is served from the store");
kv.clear();
ok(/لضمان القدرة/.test(await ask("admin", env, true)), "a failed review keeps the first answer");
kv.clear(); await ask("admin", { ...env, ASSISTANT_DEEP_V4: "0" });
ok(sent.length === 1 && !/Type II alveolar/.test(sent[0].messages[0].content), "ASSISTANT_DEEP_V4=0 goes back to the third engine");
const pic = "data:image/jpeg;base64," + "A".repeat(200);
await ask("admin", env, false, { image: pic }); ok(/الصفحة المطلوبة صورة/.test(sent[0].messages[0].content), "a picture page asks for form and function");
await ask("student", env, false, { image: pic }); ok(!/الصفحة المطلوبة صورة/.test(sent[0].messages[0].content), "students' picture pages unchanged");
console.log("assistant deep v4: " + n + " checks passed");
