// node --no-warnings tests/assistant_session_check.mjs — جلسة مذاكرة يقودها المساعد (طلب محمد 23 ديسمبر: «كلاهما»، وكيل الدراسة أولاً)
// الواجهة تقسم ملف المحاضرة أجزاء؛ كل جزء طلب واحد يرجع شرحه وسؤالين عنه. للمشرف ومن في ASSISTANT_V14_USERS قبل الطلاب.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createMockD1 } from "./mock_d1.mjs";
import { handleAssistant, sessionPrompt, parseSession, resetCooling } from "../functions/_lib/assistant.js";
import { fixArabic, mixedLines } from "../functions/_lib/glossary-ar.js";

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

// ---- تقسيم الملف أجزاء (في الواجهة): صفحات متجاورة حتى نحو 4500 حرف، أربع على الأكثر، والصفحات بلا نص تُتخطى
const src = readFileSync(new URL("../site/js/ai-chat.js", import.meta.url), "utf8");
const fnSrc = /\/\* session-parts:[\s\S]*?\*\/\s*(function sessionParts[\s\S]*?)\/\* \/session-parts \*\//.exec(src)[1];
const sessionParts = new Function(fnSrc + "; return sessionParts;")();
const pg = (p, len) => ({ p, t: "x".repeat(len) });
let parts = sessionParts([pg(1, 1000), pg(2, 10), pg(3, 1000), pg(4, 1000), pg(5, 1000), pg(6, 1000), pg(7, 4000), pg(8, 9000)]);
ok(parts.length === 4 && parts[0].map((x) => x.p).join() === "1,3,4,5" && parts[1].map((x) => x.p).join() === "6" && parts[2].map((x) => x.p).join() === "7" && parts[3][0].t.length === 4500, "أجزاء متتالية: أربع صفحات أو نحو 4500 حرف، والصفحة القصيرة تُتخطى");
ok(!sessionParts([pg(1, 5), pg(2, 0)]).length && !sessionParts([]).length && sessionParts(Array.from({ length: 300 }, (_, i) => pg(i + 1, 4000))).length === 40, "ملف بلا نص: لا جلسة، وأقصى الأجزاء 40");

// ---- تعليمات الجلسة
const pr = sessionPrompt({ explain: "ar", part: 2, of: 5, course: "Physiology", lecture: "Kidney 2", missed: ["What is the filtration fraction?"] });
ok(/part 2 of 5/.test(pr) && /"explain"/.test(pr) && /exactly 2 multiple-choice/.test(pr) && /\(ص 3\)/.test(pr), "جزء N من M: شرح بالصفحات ثم سؤالان");
ok(/explain in Arabic/.test(pr) && /An Arabic line never contains an English word/.test(pr) && /questions in English/.test(pr) && /filtration fraction/.test(pr), "شرح بالعربية لمن اختارها والأسئلة بالإنجليزية، ويعود إلى ما أخطأ فيه");
ok(/in English \(the exam language\)/.test(sessionPrompt({ explain: "en", part: 1, of: 1 })) && !/got these questions wrong/.test(sessionPrompt({ explain: "en", part: 1, of: 1 })), "بالإنجليزية افتراضياً، وبلا أخطاء لا سطر عنها");
const good = '{"title":"GFR","explain":"**GFR**\\n- 125 mL/min (ص 2)","items":[{"q":"Normal GFR?","options":["60","125","180","20"],"correct":1,"page":2,"why":"p.2"},{"q":"FF?","options":["5%","10%","20%","50%"],"correct":2,"page":2,"why":"p.2"}]}';
let ps = parseSession("```json\n" + good + "\n```");
ok(ps.title === "GFR" && /125 mL\/min/.test(ps.explain) && ps.items.length === 2 && ps.items[1].correct === 2, "يقرأ الشرح والسؤالين");
ok(!parseSession("not json").explain && !parseSession('{"explain":"x","items":[{"q":"a","options":["1","2"],"correct":0}]}').items.length, "جواب ناقص لا يمر");

// ---- المعالج
const DB = createMockD1();
for (const f of ["0001_init", "0013_ai_chat", "0027_ai_conversations", "0039_ai_cooldown", "0040_ai_usage", "0042_ai_limits", "0043_ai_limit_requests"]) DB._db.exec(readFileSync(new URL("../migrations/" + f + ".sql", import.meta.url), "utf8"));
const enc = new TextEncoder();
let sent = [], reply = good;
const fetchMock = async (url, init) => {
  sent.push(JSON.parse(init.body));
  return new Response(new ReadableStream({ start(c) { for (const ch of [reply.slice(0, 40), reply.slice(40)]) c.enqueue(enc.encode("data: " + JSON.stringify({ model: "gemini-flash-lite-latest", choices: [{ delta: { content: ch } }] }) + "\n\n")); c.enqueue(enc.encode("data: [DONE]\n\n")); c.close(); } }), { status: 200, headers: { "content-type": "text/event-stream" } });
};
const env = { DB, GEMINI_API_KEY: "g", AI_PROVIDERS: "gemini", DAILY_QUOTA_UNITS: "30" };
const t = Date.UTC(2026, 11, 23, 22);
const call = async (role, body, uid = role === "admin" ? 1 : 2) => {
  const req = new Request("https://m.test/api/assistant/ask", { method: "POST", headers: { "content-type": "application/json", origin: "https://m.test" }, body: JSON.stringify(body) });
  const res = await handleAssistant(req, env, { currentUser: async () => ({ id: uid, role }), now: () => t, fetch: fetchMock });
  return { s: res.status, j: await res.json() };
};
const pages = [{ p: 2, t: "Normal GFR, both kidneys: about 125 mL/min. Filtration fraction about 20%." }];
const used = (uid) => (DB._db.prepare("SELECT used FROM ai_quota WHERE user_id = ?").get(uid) || { used: 0 }).used;
resetCooling();
let r = await call("student", { mode: "session", pages, part: { n: 1, of: 3 } });
ok(r.s === 403 && r.j.error === "not_allowed" && !sent.length && used(2) === 0, "الطالب لا يصله وضع الجلسة بعد، ولا يُخصم منه شيء");
r = await call("admin", { mode: "session", pages: [], part: { n: 1, of: 3 } });
ok(r.s === 400 && r.j.error === "no_lecture", "بلا نص محاضرة: لا جلسة");
r = await call("admin", { mode: "session", pages, part: { n: 2, of: 3 }, explain: "ar", courseName: "Physiology", lectureTitle: "Kidney 2", missed: ["What is GFR?"] });
ok(r.s === 200 && r.j.ok && r.j.mode === "session" && /125/.test(r.j.explain) && r.j.items.length === 2 && r.j.title === "GFR", "جزء واحد: شرح وسؤالان");
ok(sent.length === 1 && sent[0].stream === true && /part 2 of 3/.test(sent[0].messages[0].content) && /\[ص 2\] Normal GFR/.test(sent[0].messages[0].content) && /What is GFR\?/.test(sent[0].messages[0].content), "طلب واحد للجزء، فيه رقمه ونص صفحاته وما أخطأ فيه");
ok(used(1) === 1 && r.j.quota && r.j.quota.limit, "الجزء يُحسب سؤالاً واحداً من حصة اليوم");
const u = DB._db.prepare("SELECT provider, requests FROM ai_usage").all();
ok(u.length === 1 && u[0].provider === "gemini" && u[0].requests === 1, "ويُعدّ في استهلاك المزوّد اليومي، فتسري عليه حدود الحصة المجانية");
reply = "Sorry, I can't."; sent = [];
r = await call("admin", { mode: "session", pages, part: { n: 1, of: 1 } });
ok(r.s === 502 && used(1) === 1, "جواب غير صالح: خطأ، والسؤال يُرد إلى حصته");

// ---- ترتيب الشرح العربي (عيوب جلسة حقيقية 23 ديسمبر: «الهيبرثلاموس»، و«المهاد» للـ hypothalamus، وإنجليزي داخل السطر العربي، واختصارات وحدها)
const prAr = sessionPrompt({ explain: "ar", part: 1, of: 2 });
ok(/own line in bold/.test(prAr) && /An Arabic line never contains an English word or abbreviation/.test(prAr) && /Thyrotropin-releasing hormone \(TRH\)/.test(prAr) && /Never use an abbreviation or a numeral alone/.test(prAr) && /Pronunciation \(required\)/.test(prAr) && /\(هايبو-ثالاموس\) الوِطاء/.test(prAr) && /heading once/.test(prAr) && /no greeting/.test(prAr), "تعليمات الشرح العربي: سطر للمصطلح، لا إنجليزي داخل العربي، الاسم الكامل، النطق بمقطعين أو ثلاثة، بلا تحية");
ok(/full name the first time/.test(sessionPrompt({ explain: "en", part: 1, of: 1 })), "وبالإنجليزية أيضاً: الاسم الكامل أول مرة");
ok(fixArabic("مقدمة الهيبرثلاموس والغدة النخامية", "Hypothalamus") === "مقدمة الوطاء والغدة النخامية" && fixArabic("وظائف الهايبر-ثالاموس", "") === "وظائف الوطاء", "«الهيبرثلاموس» يُصحَّح");
ok(fixArabic("هرمونات المهاد تُنقل داخل المهاد", "The hypothalamus releases hormones") === "هرمونات الوطاء تُنقل داخل الوطاء", "«المهاد» تُصحَّح حين يتكلم المصدر عن hypothalamus وحده");
ok(fixArabic("المهاد محطة للإحساس", "The thalamus relays sensation; the hypothalamus controls") === "المهاد محطة للإحساس" && fixArabic("تحت المهاد", "hypothalamus") === "تحت المهاد" && fixArabic("هايبو-ثالاموس", "hypothalamus") === "هايبو-ثالاموس", "ولا يمس «المهاد» حين يذكر المصدر thalamus، ولا «تحت المهاد» ولا النطق الصحيح");
ok(mixedLines("**Releasing hormones**\nتُصنع في أجسام الخلايا (ص 4)\nمثل Somatostatin و PIH (ص 8)") === 1, "عدّ السطور العربية التي فيها إنجليزي (رقم الصفحة لا يُحسب)");
// المعالج: الشرح العربي يصل مصحَّحاً، والقائمة المعتمدة في التعليمات
reply = '{"title":"t","explain":"**Hypothalamus**\\nمقدمة الهيبرثلاموس (ص 3)\\nهرمونات المهاد (ص 7)","items":[{"q":"Q1?","options":["a","b","c","d"],"correct":0,"page":3,"why":"w"},{"q":"Q2?","options":["a","b","c","d"],"correct":1,"page":3,"why":"w"}]}'; sent = [];
r = await call("admin", { mode: "session", pages: [{ p: 3, t: "The hypothalamus controls the pituitary gland through releasing hormones." }], part: { n: 1, of: 2 }, explain: "ar" });
ok(r.s === 200 && !/الهيبرثلاموس|(?<!تحت )المهاد/.test(r.j.explain) && /مقدمة الوطاء/.test(r.j.explain) && /الوطاء \(ص 7\)/.test(r.j.explain), "الشرح العربي يصل بلا الخطأين");
ok(/Arabic medical names/.test(sent[0].messages[0].content) && /hypothalamus = الوِطاء/.test(sent[0].messages[0].content), "والأسماء العربية المعتمدة لمصطلحات الصفحات في التعليمات");
console.log("ASSISTANT SESSION OK: " + n + " checks");
