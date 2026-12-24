// node --no-warnings tests/assistant_stored_check.mjs — السؤال العادي عن محاضرة لها شرح مخزّن يُبنى على ذلك الشرح
// («شرحه سطحي»، محمد 23 ديسمبر 2026: الشرح المخزّن عميق، والسؤال الحر كان يعيد صياغة الشريحة فقط)
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { createMockD1 } from "./mock_d1.mjs";
import { handleAssistant, resetCooling, STORED_NOTE } from "../functions/_lib/assistant.js";

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

// ---- الخادم: الشرح المخزّن يدخل التعليمات بعد نص الملف
const DB = createMockD1();
for (const f of ["0013_ai_chat", "0027_ai_conversations", "0039_ai_cooldown", "0040_ai_usage", "0042_ai_limits", "0043_ai_limit_requests"]) DB.applyLoose(f);
const enc = new TextEncoder();
let sent = [];
const fetchMock = async (url, init) => { const body = JSON.parse(init.body); sent.push(body); return new Response(new ReadableStream({ start(c) { c.enqueue(enc.encode("data: " + JSON.stringify({ choices: [{ delta: { content: "جواب (ص 6)" } }] }) + "\n\n")); c.enqueue(enc.encode("data: [DONE]\n\n")); c.close(); } }), { status: 200, headers: { "content-type": "text/event-stream" } }); };
const env = { DB, GEMINI_API_KEY: "g", AI_PROVIDERS: "gemini", DAILY_QUOTA_UNITS: "30", ASSISTANT_V14_USERS: "2" }; // لحسابات بعينها أولاً
let t = Date.UTC(2026, 11, 24, 6);
const ask = async (body, role = "student", e = env) => {
  const req = new Request("https://m.test/api/assistant/ask", { method: "POST", headers: { "content-type": "application/json", origin: "https://m.test" }, body: JSON.stringify({ stream: true, explain: "ar", ...body }) });
  const res = await handleAssistant(req, e, { currentUser: async () => ({ id: role === "admin" ? 1 : 2, role }), now: () => (t += 1000), fetch: fetchMock });
  await new Response(res.body).text();
  return sent[sent.length - 1];
};
const pages = [{ p: 6, t: "Tubular reabsorption is quantitatively large and highly selective." }];
const stored = "[ص 6] Reabsorption — Large and selective\nالشرح: الكلية ترشح 180 لتراً وتعيد امتصاص 99%.\nلماذا: لأن تغيّراً صغيراً في الامتصاص يغيّر البول كثيراً.\nحيلة الحفظ: 180 داخل، 1.5 خارج.";
resetCooling();
let b = await ask({ question: "ليش لازم يكون الامتصاص كبير؟", pages, stored, courseName: "Physiology of Kidney" });
let sys = b.messages[0].content;
ok(sys.includes(STORED_NOTE) && sys.includes("حيلة الحفظ: 180 داخل") && sys.indexOf("Lecture file text") < sys.indexOf(STORED_NOTE), "السؤال العادي مع صفحات الملف: الشرح المخزّن في التعليمات بعد نص الملف");
ok(b.messages[b.messages.length - 1].content === "ليش لازم يكون الامتصاص كبير؟", "والسؤال كما هو");
b = await ask({ question: "ليش لازم يكون الامتصاص كبير؟", pages, stored }, "student", { ...env, ASSISTANT_V14_USERS: "" });
ok(!b.messages[0].content.includes(STORED_NOTE) && b.messages[0].content.includes("Lecture file text"), "طالب خارج القائمة: لا تغيير عليه");
b = await ask({ question: "ليش لازم يكون الامتصاص كبير؟", pages, stored }, "student", { ...env, ASSISTANT_V14_USERS: "", ASSISTANT_V14: "1" });
ok(b.messages[0].content.includes(STORED_NOTE), "وبـ ASSISTANT_V14=1 يصل الطلاب كلهم");
b = await ask({ question: "ليش لازم يكون الامتصاص كبير؟", stored });
ok(!b.messages[0].content.includes(STORED_NOTE), "بلا صفحات ملف لا يُقبل الشرح المخزّن");
b = await ask({ question: "ليش لازم يكون الامتصاص كبير؟", pages, stored }, "student", { ...env, ASSISTANT_STORED: "0" });
ok(!b.messages[0].content.includes(STORED_NOTE), "ويُطفأ بـ ASSISTANT_STORED=0 بلا نشر جديد");
b = await ask({ question: "سؤال", pages, stored: "ڤ".repeat(9000) });
ok(b.messages[0].content.split("ڤ").length - 1 <= 5000 && b.messages[0].content.split("ڤ").length - 1 >= 4900, "مقصوص إلى 5000 حرف");

// ---- الواجهة: يبني النص من مواضيع الصفحات المختارة، بكل أسطر العمق
const src = readFileSync(new URL("../site/js/ai-chat.js", import.meta.url), "utf8");
const grab = (name) => { const i = src.indexOf("function " + name + "("); let d = 0, j = src.indexOf("{", i); for (let k = j; k < src.length; k++) { if (src[k] === "{") d++; else if (src[k] === "}" && --d === 0) return src.slice(i, k + 1); } };
const ctx = {}; vm.createContext(ctx); vm.runInContext(grab("pageTopics") + "\n" + grab("storedContext"), ctx);
const W = {}; W.window = W; vm.runInNewContext(readFileSync(new URL("../site/data/study/physiology-kidney-3.js", import.meta.url), "utf8"), W);
const data = W.STUDY["physiology-kidney-3"];
const txt = ctx.storedContext(data, [{ p: 6 }, { p: 14 }]);
ok(/^\[ص 6\]/.test(txt) && /\[ص 14\]/.test(txt) && /لماذا: /.test(txt) && /حيلة الحفظ: /.test(txt) && txt.length <= 5000, "صفحتا 6 و14: مواضيعهما بالآلية وحيلة الحفظ وأرقام الصفحات");
ok(ctx.storedContext(data, [{ p: 99 }]) === "" && ctx.storedContext(data, []) === "", "صفحة بلا شرح مخزّن: لا شيء");
ok(/var stF = file && mode === "ask" && !img && \(isAdmin\(\) \|\| v14On\)/.test(src) && /var stL = loose && \(isAdmin\(\) \|\| v14On\)/.test(src), "في الواجهة أيضاً: لحسابك وحسابات التجربة فقط");
ok(/stored: stored \|\| undefined/.test(src) && /storedLecture\(file\.url\)/.test(src) && /mode === "ask" && !img && \(isAdmin\(\) \|\| v14On\) \? storedLecture/.test(src), "يُرسل مع السؤال العادي فقط، لا مع الصورة ولا الاختبار");

// السؤال العربي بلا رقم صفحة: يجد الموضوع من الشرح المخزّن (نص الملف إنجليزي فلا يطابقه)
const vars = src.slice(src.indexOf("  var ST_STOP"), src.indexOf("  function stNorm")) + src.slice(src.indexOf("  var ST_SYN"), src.indexOf("  function stWords"));
vm.runInContext(vars + grab("stNorm") + grab("stWords") + grab("storedPages"), ctx);
for (const [q, want] of [["ليش لازم يكون إعادة امتصاص الصوديوم كبير بالقطعة القريبة؟", 10], ["شنو وظيفة الخلايا البينية", 16], ["كيف يشتغل الثيازيد", 15], ["متى يظهر الغلوكوز بالبول", 6], ["ليش الماء يتبع الصوديوم", 8], ["ما هو الكليرنس", 19], ["عروة هنلي", 12], ["الخلايا الرئيسية", 16], ["شنو الفرق بين النقل النشط الاولي والثانوي", 3]])
  ok(ctx.storedPages(data, q)[0] === want, "«" + q + "» ← تبدأ من الصفحة " + want + " (جاء " + JSON.stringify(ctx.storedPages(data, q)) + ")");
for (const q of ["اعد الشرح", "كمل", "شكرا", "وضحها اكثر"]) ok(ctx.storedPages(data, q).length === 0, "«" + q + "» متابعة: تبقى صفحات السؤال السابق");
ok(/if \(sp && sp\.length\) got = sp;\s*else if \(loose && lastPick/.test(src), "الصفحات من الشرح المخزّن أولاً، ثم صفحات السؤال السابق");

console.log("ASSISTANT STORED OK: " + n + " checks");
