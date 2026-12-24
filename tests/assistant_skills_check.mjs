// node --no-warnings tests/assistant_skills_check.mjs — مهارات التدريس: الجزء أ مع كل سؤال، وضع واحد، مطابقة الاقتباس، ومفتاح الإيقاف.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createMockD1 } from "./mock_d1.mjs";
import { handleAssistant } from "../functions/_lib/assistant.js";
import { partA, pickSkill, skillBlock, makeQuoteChecker, MODE_TEXT, stickySkill } from "../functions/_lib/skills.js";

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

// ---- اختيار الوضع
ok(pickSkill("اشرح لي الصفحة 3") === 1 && pickSkill("explain this page") === 1 && pickSkill("ما معنى المناعة الفطرية") === 1, "طلب الشرح ← الوضع 1");
ok(pickSkill("ما هي الكلية؟") === 0 && pickSkill("why is GFR low?") === 0, "السؤال العادي: الجزء أ وحده");
ok(pickSkill("كمل", [{ role: "user", content: "اشرح الصفحة 2" }, { role: "assistant", content: "…" }]) === 1, "«كمل» تبقي الوضع");
ok(/(^|\n)15\. /.test(partA("ar")) && /تحته الشرح بالعربية/.test(partA("ar")) && /chose English/.test(partA("en")), "الجزء أ بلغة الطالب");
ok(/طريقة هذه المادة: من يهاجم/.test(skillBlock(1, { course: "Medical Immunology" })) && !skillBlock(0), "سطر المادة مع الوضع 1 وحده");

// ---- مطابقة الاقتباس
const pages = [{ p: 1, t: "The kidneys also eliminate most toxins and other foreign substances that are produced by the body or ingested." }, { p: 2, t: "The complement system is part of innate immu-\nnity and lyses bacteria." }];
const q = makeQuoteChecker({ pages, strict: true });
ok(q.text("> The kidneys also eliminate most toxins and other foreign substances that are produced by the body or ingested.") .startsWith("> The kidneys"), "الاقتباس الحرفي يبقى");
ok(q.text(">  The complement system is part of innate immunity and   lyses bacteria. (ص 2)") === "> The complement system is part of innate immunity and   lyses bacteria. (ص 2)", "الفراغات وقطع الأسطر لا تهم");
ok(q.text("> The kidneys remove all toxins from the body.").startsWith("⚠️ صياغة ليست بنص الملف:"), "صياغة مغيّرة لا تُعرض اقتباساً");
ok(q.text("> The complement system is part of innate immunity (ص 1)").includes("(ص 2)"), "رقم صفحة خاطئ يُصحَّح");
ok(q.text("The kidneys remove every single toxin that enters the human body daily.").startsWith("⚠️"), "جملة إنجليزية طويلة بلا اقتباس وليست في الملف تُعلَّم");
ok(q.text("Complement system") === "Complement system" && q.text("المناعة الفطرية تهاجم البكتيريا.") === "المناعة الفطرية تهاجم البكتيريا.", "المصطلح والعربية كما هما");
const s = makeQuoteChecker({ pages }); let out = s.push("> The kidneys also elim"); ok(out === "", "السطر الناقص ينتظر");
out += s.push("inate most toxins\nok"); out += s.flush(); ok(out === "> The kidneys also eliminate most toxins\nok", "البث سطراً سطراً: " + JSON.stringify(out));

// ---- الخادم: ما يصل إلى النموذج
const DB = createMockD1();
for (const f of ["0013_ai_chat", "0025_assistant_kb", "0027_ai_conversations", "0028_kb_meta", "0030_kb_vec", "0032_ai_study"]) DB._db.exec(readFileSync(new URL("../migrations/" + f + ".sql", import.meta.url), "utf8"));
const env = { DB, GEMINI_API_KEY: "g", AI_PROVIDERS: "gemini", DAILY_QUOTA_UNITS: "90" };
const sent = []; let reply = "ok";
const fetchMock = async (url, init) => { const b = JSON.parse(init.body); sent.push(b); return new Response(JSON.stringify({ choices: [{ message: { content: reply } }] }), { headers: { "content-type": "application/json" } }); };
const enc = new TextEncoder(); let t = Date.UTC(2026, 11, 24, 8);
const streamMock = async (url, init) => { sent.push(JSON.parse(init.body)); return new Response(new ReadableStream({ start(c) { for (const d of reply.match(/[\s\S]{1,7}/g)) c.enqueue(enc.encode("data: " + JSON.stringify({ choices: [{ delta: { content: d } }] }) + "\n\n")); c.enqueue(enc.encode("data: [DONE]\n\n")); c.close(); } }), { headers: { "content-type": "text/event-stream" } }); };
const call = async (body, e = env, fetch = fetchMock) => handleAssistant(new Request("https://x/api/assistant/ask", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }), e, { currentUser: async () => ({ id: 5, role: "student" }), now: () => (t += 1000), fetch });
const sys = () => sent.at(-1).messages[0].content;
const page = [{ p: 1, t: pages[0].t }];
reply = "> The kidneys also eliminate most toxins\n> Kidneys clean everything.";
let r = await (await call({ question: "اشرح لي الصفحة 1", pages: page })).json();
ok(/أنت مدرّس طب في ميدكسا/.test(sys()) && /الوضع: اشرح صفحة/.test(sys()) && /17\. نص الملف/.test(sys()), "الجزء أ والوضع 1");
ok(!/Teach like an expert medical tutor|Format:\n|Teaching depth|Knowledge mode: Medixa sources \+/.test(sys()), "القواعد المكررة حلّت محلها لا فوقها");
ok((sys().match(/الوضع: /g) || []).length === 1 && !/الجزء ج|المصادر\n/.test(sys()), "وضع واحد، ولا يُرسل الملف كله");
ok(/explain in Arabic/.test(sys()), "العربية افتراضياً");
ok(r.answer === "> The kidneys also eliminate most toxins\n⚠️ صياغة ليست بنص الملف: Kidneys clean everything.", "الجواب يُدقَّق قبل عرضه: " + r.answer);
await call({ question: "ما وظيفة الكلية؟", pages: page });
ok(/أنت مدرّس طب/.test(sys()) && !/الوضع: /.test(sys()), "سؤال عادي: الجزء أ وحده");
await call({ question: "اشرح الصفحة 1", pages: page, explain: "en" });
ok(/chose English/.test(sys()) && /explain in English/.test(sys()), "من اختار الإنجليزية يبقى عليها");
await call({ question: "هلو" });
ok(!/أنت مدرّس طب/.test(sys()), "التحية بلا التعليمات الطويلة");
// البث
reply = "> Kidneys clean everything.\nالشرح.";
const res = await call({ question: "اشرح الصفحة 1", pages: page, stream: true }, env, streamMock);
const text = await res.text();
const ev = text.split("\n\n").filter((x) => x.startsWith("data: ")).map((x) => JSON.parse(x.slice(6)));
let shown = ""; for (const e of ev) { if (e.reset) shown = ""; if (e.d) shown += e.d; }
ok(shown.startsWith("⚠️ صياغة ليست بنص الملف: Kidneys clean everything.") && !ev.some((e) => e.d && e.d.startsWith("> Kidneys")), "لا يُبثّ اقتباس غير مطابق: " + shown);
// مفتاح الإيقاف
await call({ question: "اشرح لي الصفحة 1", pages: page }, { ...env, ASSISTANT_SKILLS: "0" });
ok(!/أنت مدرّس طب/.test(sys()) && /Teach like an expert medical tutor/.test(sys()), "ASSISTANT_SKILLS=0 يعيد التعليمات السابقة");

// ---- الأوضاع 2 إلى 5
ok(pickSkill("بسّط لي أكثر") === 2 && pickSkill("اشرح أبسط") === 2 && pickSkill("اختبرني من المحاضرة") === 3 && pickSkill("متى موعد الاختبار؟") === 0, "بسّط واختبرني، لا موعد الاختبار");
ok(pickSkill("A diabetic patient? A) x B) y C) z D) w") === 4 && pickSkill("أعطني تلميح") === 4 && pickSkill("صحح إجاباتي: 1-B 2-C") === 5 && pickSkill("هل هذا صحيح؟") === 0, "حل السؤال والتصحيح");
ok(pickSkill("1-B 2-C 3-A", [{ role: "assistant", content: "1. q\nA) a\nB) b" }]) === 5 && pickSkill("B", [{ role: "assistant", content: "Q\nA) a\nB) b" }]) === 5 && pickSkill("B", []) === 0, "حروف الأجوبة بعد الأسئلة");
ok(Object.values(MODE_TEXT).every((x) => x.startsWith("الوضع: ")), "كل وضع معنون");
reply = JSON.stringify({ items: [{ q: "Q?", options: ["a", "b", "c", "d"], correct: 1, page: 1, why: "w", hints: ["h1", "h2", "h3"] }] });
const quiz = await (await call({ question: "", mode: "quiz", pages: page })).json();
ok(/two graded hints/.test(sys()) && quiz.items[0].hints.join() === "h1,h2", "الاختبار: تلميحان متدرجان");
await call({ question: "", mode: "quiz", pages: page }, { ...env, ASSISTANT_SKILLS: "0" });
ok(!/graded hints/.test(sys()), "الإيقاف يشمل الاختبار");

// ---- الأوضاع 6 إلى 10
ok(pickSkill("قارن بين T وB") === 6 && pickSkill("ما الفرق بين الاثنين") === 6 && pickSkill("سوي لي بطاقات") === 7 && pickSkill("أعطني حالة سريرية") === 8 && pickSkill("في حالة الجفاف ماذا يحدث") === 0 && pickSkill("لخص المحاضرة") === 9 && pickSkill("وضع الامتحان") === 9 && pickSkill("ادرس معي") === 10, "اختيار 6-10");
ok(stickySkill("التنفس", 10) === 10 && stickySkill("خلاص يكفي", 10) === 0 && stickySkill("لماذا؟", 8) === 0 && stickySkill("نعم", 3) === 0, "استمرار الجلسة والحالة");
reply = "سؤال توقع: لماذا؟";
await (await call({ question: "ادرس معي هذه المحاضرة", pages: page, stream: true }, env, streamMock)).text();
const conv = DB._db.prepare("SELECT conv_id FROM ai_messages ORDER BY id DESC LIMIT 1").get().conv_id;
ok(/الوضع: جلسة دراسة/.test(sys()), "جلسة دراسة");
await call({ question: "لأن الكلى ترشح الدم", pages: page, conversation: conv });
ok(/الوضع: جلسة دراسة/.test(sys()), "رد الطالب يبقي الجلسة");
reply = JSON.stringify({ items: [{ q: "Q", a: "A\nع", page: 1 }] });
await call({ question: "", mode: "cards", pages: page });
ok(/no duplicate cards/.test(sys()) && /Arabic on a new line/.test(sys()) && !/in brackets after the answer/.test(sys()), "البطاقات: قواعد الوضع 7 تحل محل القديم");

// ---- الأوضاع 11 إلى 16
ok(pickSkill("ابدأ") === 11 && pickSkill("خريطة المادة") === 12 && pickSkill("سوي خطة مذاكرة") === 12 && pickSkill("ما خطة العلاج؟") === 0, "ابدأ والخريطة");
ok(pickSkill("أين وصلت؟") === 16 && pickSkill("الكلمات الصعبة") === 14 && pickSkill("اريد مصطلحات بالإنجليزي") === 0, "التقدم والكلمات");
ok(pickSkill("اليوم يوم الامتحان") === 15 && pickSkill("متى يوم الامتحان؟") === 0 && pickSkill("راجعني") === 13 && pickSkill("ماذا أراجع اليوم؟") === 0, "يوم الامتحان والمراجعة");
ok(stickySkill("ابدأ", 12) === 10 && stickySkill("المناعة", 11) === 11 && stickySkill("متأكد", 13) === 13, "استمرار 11 و13، وابدأ بعد الخريطة");
ok(Object.keys(MODE_TEXT).length === 16, "الأوضاع الستة عشر");
await call({ question: "أين وصلت؟" });
ok(/الوضع: أين وصلت/.test(sys()) && /من الأرقام المرسلة من الموقع فقط/.test(sys()) && /Platform data/.test(sys()), "التقدم من بيانات الموقع");

DB._db.prepare("INSERT INTO ai_mistakes(user_id, qkey, item, file, course, misses, rights, resolved, created_at, updated_at) VALUES(5,'k',?, '', '', 3, 0, 0, 1, 1)").run(JSON.stringify({ q: "Which cell is innate?", options: ["NK", "B", "T", "Plasma"], correct: 0 }));
DB._db.prepare("INSERT INTO ai_mistakes(user_id, qkey, item, file, course, misses, rights, resolved, created_at, updated_at) VALUES(6,'z',?, '', '', 3, 0, 0, 1, 1)").run(JSON.stringify({ q: "OTHER STUDENT", options: ["a", "b", "c", "d"], correct: 0 }));
await call({ question: "راجعني" });
ok(/Which cell is innate\?/.test(sys()) && !/OTHER STUDENT/.test(sys()), "المراجعة من أخطاء الطالب وحده");

console.log("ASSISTANT SKILLS OK: " + n + " checks");
