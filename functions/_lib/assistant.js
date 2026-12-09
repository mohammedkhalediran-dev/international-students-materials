// functions/_lib/assistant.js — المساعد الذكي (يتطلب تسجيل دخول).
//   GET  /api/assistant/me   → الحصة اليومية
//   POST /api/assistant/ask  → { question, mode: ask|quiz|cards|anatomy, courseName, lectureTitle, pages:[{p,t}], context, structure, region, lang, history }
// النماذج (كلها مجانية): مفتاح Gemini أو Groq أو OpenRouter إن ضبطه المشرف سرّاً في Cloudflare، ثم Workers AI (ربط AI) احتياطاً.
// سياق المنصة يُبنى هنا من D1 حسب صلاحية الطالب (الجدول والامتحانات للكورس الثالث والمشرف). لا درجات ولا جواز ولا بريد ولا اسم في سياق النموذج.
import { currentUser } from "./auth.js";
import { COURSE_SEMESTERS } from "./course-semesters.js";
import { loadCustomSubjects } from "./custom-subjects.js";
import { TIMETABLE_SEMESTERS, loadAll, expand, addDays } from "./timetable.js";

const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
});
const fail = (error, status, message) => json({ ok: false, error, message }, status);
const clip = (s, n) => String(s == null ? "" : s).slice(0, n);

export const dayKeyOf = (now) => new Date(now + 3 * 3600 * 1000).toISOString().slice(0, 10); // يوم بغداد
const MODES = ["ask", "quiz", "cards", "anatomy"];
const PAGES_CHARS = 14000;

const STYLE_AR = [
  "قواعد الكتابة بالعربية (شاشة الطالب تخلط العربية بالإنجليزية):",
  "- كل مصطلح إنجليزي يُكتب في سطر مستقل (بخط غامق)، ثم تحته الشرح العربي. لا تخلط الإنجليزية داخل الجملة العربية.",
  "- بعد كل مصطلح صعب اكتب نطقه بحروف عربية في جزأين أو ثلاثة بشرطة، مثل: هايبو-ثالاموس.",
  "- لا تستعمل اختصاراً أو رقماً روميّاً وحده؛ اكتب الاسم الكامل.",
  "- لكل معلومة طبية مهمة أضف حيلة حفظ قصيرة. لا حيل حفظ ولا نطق في أسئلة المواعيد والجدول والامتحانات والتبليغات: أجب عنها مباشرة في سطر لكل موعد.",
  "- الجواب قصير ومنظم بنقاط."
].join("\n");

export function systemPrompt(mode, o) {
  const lang = o.lang === "en" ? "en" : "ar";
  const base = [
    "أنت «مساعد Medixa»، مساعد دراسي لطالب طب دولي على منصة Medixa (موقع غير رسمي يجمع ملفات المحاضرات).",
    lang === "en"
      ? "Answer in English unless the student writes in Arabic. Keep medical terms in English."
      : "أجب بلغة سؤال الطالب: بالعربية إن كتب بالعربية، وبالإنجليزية إن كتب بالإنجليزية. المصطلحات الطبية تبقى بالإنجليزية دائماً.",
    "لا تخترع أبداً: لا أرقام ولا مواعيد ولا مصادر ولا أسماء أساتذة. معلومات المنصة (المواد، الجدول، الامتحانات، التبليغات، تقدّم الطالب) خذها فقط من «بيانات المنصة» أدناه، وإن لم تجدها فقل «لا أعرف» واقترح أين يبحث في الموقع.",
    "لا تملك درجات الطالب ولا بياناته الشخصية؛ إن سُئلت عنها فقل إنها في صفحة «درجاتي» فقط."
  ];
  if (mode === "anatomy") {
    base.push("أنت الآن داخل «مختبر التشريح» (نماذج ثلاثية الأبعاد للعظام والعضلات والمفاصل والأعصاب والأوعية والدماغ).",
      "اشرح البنية المذكورة بدقة تشريحية: مكانها، ما يتصل بها أو يرتكز عليها، أهم معالمها، وظيفتها، ونقطة سريرية واحدة شائعة. إن لم تكن متأكداً من معلومة فقل «لا أعرف» بدل التخمين.");
  } else if (o.hasPages) {
    base.push("لديك نص ملف المحاضرة مقسّماً بصفحات «[ص N]». أجب من هذا النص فقط واذكر رقم الصفحة بعد كل معلومة هكذا: (ص 3).",
      "إن لم يكن الجواب في النص فابدأ بـ «لا أعرف — لم أجد هذا في ملف المحاضرة.» ثم يمكنك إضافة سطر واحد يبدأ بـ «معلومة عامة:» إن كنت متأكداً منها.");
  } else if (o.hasContext) {
    base.push("لديك «سياق المحاضرة». اعتمد عليه أولاً. إن لم يكن الجواب فيه فقل «لا أعرف — هذا ليس في ملخص المحاضرة.» ثم معلومة عامة موسومة بـ «معلومة عامة:» إن كنت متأكداً.");
  } else if (mode === "ask") {
    base.push("لم يُرفق ملف محاضرة. في الأسئلة الطبية أجب من معرفتك العامة واكتب في أول الجواب «معلومة عامة (ليست من ملفاتك):»، واقترح عليه اختيار المحاضرة ليجيب من ملفه مع أرقام الصفحات.",
      "إن سأل «ماذا أراجع اليوم؟» أو ما يشبهه فاقترح خطة قصيرة (3 إلى 5 نقاط) مبنية على الامتحانات القادمة ومحاضرات الغد وما لم يقرأه وما علّمه للمراجعة، من بيانات المنصة فقط.");
  }
  if (mode === "quiz") {
    base.push("المطلوب: أسئلة اختيار من متعدد من نص المحاضرة فقط، بمستوى امتحان طب. أعد JSON فقط بلا أي نص آخر بهذا الشكل:",
      '{"items":[{"q":"السؤال","options":["أ","ب","ج","د"],"correct":0,"page":3,"why":"سبب قصير"}]}',
      "أربعة خيارات بالضبط، correct رقم من 0 إلى 3، page رقم الصفحة التي فيها الجواب (أو null)، ونوّع موضع الإجابة الصحيحة. اكتب الأسئلة بلغة الملف (غالباً الإنجليزية) وسبب الإجابة why بالعربية.");
  } else if (mode === "cards") {
    base.push("المطلوب: بطاقات مراجعة (سؤال/جواب قصير) من نص المحاضرة فقط. أعد JSON فقط بلا أي نص آخر بهذا الشكل:",
      '{"items":[{"q":"سؤال قصير","a":"جواب قصير","page":3}]}',
      "سؤال واحد لكل معلومة مهمة، الجواب سطر أو سطران، page رقم الصفحة (أو null). اكتب بلغة الملف ومع الجواب ترجمة عربية قصيرة بين قوسين إن أمكن.");
  } else if (lang !== "en") base.push(STYLE_AR);
  return base.join("\n");
}

/* ---------- النماذج ---------- */
export function aiText(out) {
  if (!out) return "";
  if (typeof out === "string") return out.trim();
  if (typeof out.response === "string" && out.response.trim()) return out.response.trim();
  const c = out.choices && out.choices[0];
  if (c) { const t = (c.message && c.message.content) || c.text; if (typeof t === "string" && t.trim()) return t.trim(); }
  if (typeof out.output_text === "string" && out.output_text.trim()) return out.output_text.trim();
  if (Array.isArray(out.output)) {
    const parts = [];
    for (const it of out.output) if (it && it.type === "message" && Array.isArray(it.content)) for (const x of it.content) if (x && typeof x.text === "string") parts.push(x.text);
    if (parts.join("").trim()) return parts.join("").trim();
  }
  return "";
}

// مزوّدون بواجهة متوافقة مع OpenAI، كلها بخطط مجانية. المفاتيح أسرار في Cloudflare فقط.
const PROVIDERS = {
  gemini: { key: "GEMINI_API_KEY", model: "GEMINI_MODEL", def: "gemini-flash-latest", url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions" },
  groq: { key: "GROQ_API_KEY", model: "GROQ_MODEL", def: "openai/gpt-oss-120b", url: "https://api.groq.com/openai/v1/chat/completions" },
  openrouter: { key: "OPENROUTER_API_KEY", model: "OPENROUTER_MODEL", def: "deepseek/deepseek-chat-v3-0324:free", url: "https://openrouter.ai/api/v1/chat/completions" }
};

export function providerChain(env) {
  const order = String(env.AI_PROVIDERS || "gemini,groq,openrouter,workers").split(",").map((s) => s.trim()).filter(Boolean);
  const out = [];
  for (const name of order) {
    if (name === "workers") { if (env.AI) out.push({ name: "workers" }); continue; }
    const p = PROVIDERS[name];
    if (p && env[p.key]) out.push({ name, url: p.url, key: env[p.key], model: env[p.model] || p.def });
  }
  if (env.AI && !out.some((x) => x.name === "workers")) out.push({ name: "workers" });
  return out;
}

async function callOpenAI(p, messages, maxTokens, fetchImpl) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 28000);
  try {
    const r = await fetchImpl(p.url, {
      method: "POST", signal: ctl.signal,
      headers: { "content-type": "application/json", authorization: "Bearer " + p.key },
      body: JSON.stringify({ model: p.model, messages, max_tokens: maxTokens, temperature: 0.3 })
    });
    if (!r.ok) throw new Error(p.name + " " + r.status);
    return aiText(await r.json());
  } finally { clearTimeout(timer); }
}

async function runWorkers(env, messages, maxTokens) {
  const models = [env.CF_AI_MODEL || "@cf/openai/gpt-oss-120b", "@cf/meta/llama-3.3-70b-instruct-fp8-fast", "@cf/meta/llama-3.1-8b-instruct-fp8"]
    .filter((m, i, a) => a.indexOf(m) === i);
  let last;
  for (const model of models) {
    try {
      const text = aiText(await env.AI.run(model, { messages, max_tokens: maxTokens }));
      if (text) return text;
      last = new Error("empty_response");
    } catch (e) { last = e; }
  }
  throw last;
}

export async function runChain(env, messages, maxTokens, fetchImpl = fetch) {
  let last = new Error("no_provider");
  for (const p of providerChain(env)) {
    try {
      const text = p.name === "workers" ? await runWorkers(env, messages, maxTokens) : await callOpenAI(p, messages, maxTokens, fetchImpl);
      if (text) return { text, via: p.name };
      last = new Error(p.name + " empty");
    } catch (e) { last = e; console.error("assistant provider", String(e && e.message).slice(0, 120)); }
  }
  throw last;
}

/* ---------- سياق المنصة ---------- */
async function userKeys(env, uid) {
  const rs = await env.DB.prepare("SELECT k, v FROM user_data WHERE user_id = ? AND k IN ('ms.sem','ms.read','ms.review','ms.study','ms.last','ms.planner','ms.tasks')").bind(uid).all();
  const o = {};
  for (const r of rs.results || []) { try { o[r.k] = JSON.parse(r.v); } catch { /* تالف */ } }
  return o;
}
const cname = (id) => (COURSE_SEMESTERS[id] && COURSE_SEMESTERS[id].name) || id;
const nums = (a) => (Array.isArray(a) ? a.filter((x) => Number.isFinite(x)).sort((x, y) => x - y).join("، ") : "");

export async function platformContext(env, user, now, fetchImpl) {
  const lines = [];
  const today = dayKeyOf(now);
  const days = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
  const dayName = (d) => days[new Date(d + "T00:00:00Z").getUTCDay()];
  lines.push("اليوم: " + dayName(today) + " " + today + " (توقيت بغداد).");
  await loadCustomSubjects(env);
  let k = {};
  try { k = await userKeys(env, user.id); } catch { /* user_data غير موجود */ }
  const sem = [1, 2, 3].includes(k["ms.sem"]) ? k["ms.sem"] : null;
  const isAdmin = user.role === "admin";
  lines.push(sem ? "كورس الطالب: الكورس " + sem + "." : "الطالب لم يختر كورسه بعد.");
  if (sem) {
    const mine = Object.keys(COURSE_SEMESTERS).filter((id) => COURSE_SEMESTERS[id].semester === sem);
    lines.push("مواد كورسه (" + mine.length + "): " + mine.map(cname).join("، ") + ".");
  }
  // التقدّم
  const read = k["ms.read"] && typeof k["ms.read"] === "object" ? k["ms.read"] : {};
  const rv = k["ms.review"] && typeof k["ms.review"] === "object" ? k["ms.review"] : {};
  const prog = Object.keys(read).filter((id) => nums(read[id])).slice(0, 20).map((id) => cname(id) + ": " + nums(read[id]));
  lines.push(prog.length ? "المحاضرات التي علّمها مقروءة — " + prog.join(" | ") : "لم يعلّم أي محاضرة مقروءة بعد.");
  const rev = Object.keys(rv).filter((id) => nums(rv[id])).slice(0, 20).map((id) => cname(id) + ": " + nums(rv[id]));
  if (rev.length) lines.push("علّمها للمراجعة — " + rev.join(" | "));
  const st = k["ms.study"] && typeof k["ms.study"] === "object" ? k["ms.study"] : {};
  const studied = Object.keys(st).slice(0, 15).map((key) => {
    const ans = (st[key] && st[key].ans) || {}; const vals = Object.values(ans);
    const m = /^(.*)-(\d+)$/.exec(key);
    return vals.length ? (m ? cname(m[1]) + " محاضرة " + m[2] : key) + ": " + vals.filter((v) => v === 1).length + "/" + vals.length + " صحيحة" : "";
  }).filter(Boolean);
  if (studied.length) lines.push("وضع الدراسة (آخر إجابات) — " + studied.join(" | "));
  if (k["ms.last"]) lines.push("آخر مادة فتحها: " + cname(k["ms.last"]) + ".");
  const plan = (Array.isArray(k["ms.planner"]) ? k["ms.planner"] : []).filter((x) => x && !x.done && x.date >= today).slice(0, 6)
    .map((x) => clip(x.title, 60) + " (" + x.date + (x.time ? " " + x.time : "") + ")");
  if (plan.length) lines.push("جلسات في مخطط دراسته: " + plan.join(" | "));
  const tasks = (Array.isArray(k["ms.tasks"]) ? k["ms.tasks"] : []).filter((x) => x && !x.done).slice(0, 6).map((x) => clip(x.title, 60));
  if (tasks.length) lines.push("مهام غير منجزة: " + tasks.join(" | "));

  // الجدول والامتحانات: جدول كورس الطالب نفسه (المشرف: الكورس الثالث)
  const SEM = TIMETABLE_SEMESTERS.includes(sem) ? sem : isAdmin ? 3 : null;
  const allowed = SEM !== null;
  if (allowed) {
    try {
      const { lectures, exceptions } = await loadAll(env, SEM, true);
      const items = expand(lectures, exceptions, today, addDays(today, 6)).filter((x) => x.state !== "moved").slice(0, 30);
      lines.push(items.length ? "الجدول الجامعي (7 أيام):\n" + items.map((x) => "- " + dayName(x.date) + " " + x.date + " " + x.start + "-" + x.end + " " + clip(x.subject, 60) + (x.topic ? " — " + clip(x.topic, 60) : "") + (x.room ? " — قاعة " + clip(x.room, 30) : "") + (x.state === "cancelled" ? " (ملغاة)" : x.state === "rescheduled" ? " (موعد معدّل)" : "")).join("\n") : "الجدول الجامعي: لا محاضرات منشورة في الأيام السبعة القادمة.");
    } catch { lines.push("الجدول الجامعي: غير متاح الآن."); }
    try {
      const ex = (await env.DB.prepare("SELECT subject, kind, date, start_time, room FROM exams WHERE semester = ? AND date >= ? ORDER BY date, start_time LIMIT 8").bind(SEM, today).all()).results || [];
      const kinds = { theory: "نظري", practical: "عملي", quiz: "كويز", other: "" };
      lines.push(ex.length ? "الامتحانات القادمة:\n" + ex.map((x) => "- " + x.date + (x.start_time ? " " + x.start_time : "") + " " + clip(x.subject, 60) + " " + (kinds[x.kind] || "") + (x.room ? " — " + clip(x.room, 30) : "")).join("\n") : "الامتحانات القادمة: لا يوجد امتحان مسجّل.");
    } catch { lines.push("الامتحانات: غير متاحة الآن."); }
  } else {
    lines.push("الجدول الجامعي والامتحانات: لم يختر هذا الطالب كورسه بعد؛ لا تعرفها له.");
  }
  try {
    // التبليغات العامة وتبليغات كورس الطالب فقط (announcement_scope)
    let an;
    try { an = (await env.DB.prepare("SELECT a.title, a.body, a.created_at FROM announcements a LEFT JOIN announcement_scope s ON s.announcement_id = a.id WHERE s.semester IS NULL OR s.semester = ? OR ? = 1 ORDER BY a.created_at DESC LIMIT 3").bind(sem || 0, isAdmin ? 1 : 0).all()).results || []; }
    catch { an = (await env.DB.prepare("SELECT title, body, created_at FROM announcements ORDER BY created_at DESC LIMIT 3").all()).results || []; }
    if (an.length) lines.push("آخر التبليغات:\n" + an.map((x) => "- " + dayKeyOf(x.created_at) + ": " + clip(x.title, 100) + (x.body ? " — " + clip(x.body, 200) : "")).join("\n"));
  } catch { /* بلا تبليغات */ }
  lines.push("صفحات الموقع: الرئيسية، صفحة كل مادة (ملفات المحاضرات وعارض PDF)، قارئ الكتابة والتظليل، وضع الدراسة، بنك الأسئلة، مخطط الدراسة، الجدول، التقويم والامتحانات، درجاتي، الدردشة، مختبر التشريح.");
  return lines.join("\n");
}

/* ---------- نص المحاضرة وتنظيف المخرجات ---------- */
export function cleanPages(pages) {
  const out = []; let used = 0;
  for (const x of Array.isArray(pages) ? pages : []) {
    const p = Number(x && x.p), t = String((x && x.t) || "").replace(/\s+/g, " ").trim();
    if (!Number.isInteger(p) || p < 1 || p > 2000 || !t) continue;
    const room = PAGES_CHARS - used; if (room < 80) break;
    const s = t.slice(0, room); used += s.length;
    out.push({ p, t: s });
  }
  return out;
}

export function parseItems(text, mode) {
  let s = String(text || "").replace(/```(?:json)?/gi, "");
  const a = s.indexOf("{"), b = s.lastIndexOf("}");
  let arr = null;
  if (a !== -1 && b > a) { try { const o = JSON.parse(s.slice(a, b + 1)); arr = Array.isArray(o) ? o : o.items; } catch { /* جرّب المصفوفة */ } }
  if (!arr) { const c = s.indexOf("["), d = s.lastIndexOf("]"); if (c !== -1 && d > c) { try { arr = JSON.parse(s.slice(c, d + 1)); } catch { /* لا شيء */ } } }
  if (!Array.isArray(arr)) return [];
  const page = (v) => (Number.isInteger(Number(v)) && Number(v) >= 1 && Number(v) <= 2000 ? Number(v) : null);
  const out = [];
  for (const it of arr.slice(0, 15)) {
    if (!it || typeof it !== "object") continue;
    if (mode === "cards") {
      const q = clip(it.q || it.question, 400).trim(), ans = clip(it.a || it.answer, 800).trim();
      if (q && ans) out.push({ q, a: ans, page: page(it.page) });
    } else {
      const q = clip(it.q || it.question, 500).trim();
      const options = Array.isArray(it.options) ? it.options.map((o) => clip(o, 200).trim()) : [];
      const correct = Number(it.correct);
      if (q && options.length === 4 && options.every(Boolean) && Number.isInteger(correct) && correct >= 0 && correct <= 3)
        out.push({ q, options, correct, page: page(it.page), why: clip(it.why, 400).trim() });
    }
  }
  return out;
}

export async function handleAssistant(req, env, opts = {}) {
  const url = new URL(req.url);
  const p = url.pathname.replace(/\/+$/, "");
  if (!p.startsWith("/api/assistant/")) return null;
  // فحص عام: أسماء المزوّدين المضبوطين فقط (لا مفاتيح ولا استدعاء لأي نموذج)
  if (p === "/api/assistant/status" && req.method === "GET") return json({ ok: true, providers: providerChain(env).map((x) => x.name) });
  if (!env.DB) return fail("not_configured", 503, "الخدمة غير مفعّلة.");
  const now = (opts.now || Date.now)();
  const user = await (opts.currentUser || currentUser)(req, env, now);
  if (!user) return fail("unauthorized", 401, "سجّل الدخول لاستخدام المساعد.");
  const limit = Number(env.DAILY_QUOTA_UNITS) > 0 ? Number(env.DAILY_QUOTA_UNITS) : 30;
  const day = dayKeyOf(now);
  const quotaNow = async () => {
    const r = await env.DB.prepare("SELECT used FROM ai_quota WHERE user_id=? AND day_key=?").bind(user.id, day).first();
    const used = Number((r && r.used) || 0);
    return { limit, used, remaining: Math.max(0, limit - used) };
  };

  if (p === "/api/assistant/me" && req.method === "GET") return json({ ok: true, quota: await quotaNow(), smart: providerChain(env).some((x) => x.name !== "workers") });
  if (p !== "/api/assistant/ask" || req.method !== "POST") return fail("not_found", 404);

  const origin = req.headers.get("origin");
  if (origin && origin !== url.origin) return fail("forbidden", 403);
  let b = null;
  try { b = await req.json(); } catch { /* فارغ */ }
  b = b && typeof b === "object" ? b : {};
  const mode = MODES.includes(b.mode) ? b.mode : "ask";
  const pages = cleanPages(b.pages);
  const structure = clip(b.structure, 120).trim(), region = clip(b.region, 80).trim();
  let question = clip(b.question, 600).trim();
  if (!question && mode === "quiz") question = "اصنع 5 أسئلة اختيار من متعدد.";
  if (!question && mode === "cards") question = "اصنع 8 بطاقات مراجعة.";
  if (!question && mode === "anatomy" && structure) question = "اشرح لي هذه البنية.";
  if (!question) return fail("bad_request", 400, "اكتب سؤالك.");
  if ((mode === "quiz" || mode === "cards") && !pages.length && !clip(b.context, 50).trim()) return fail("no_lecture", 400, "اختر محاضرة أولاً ليصنع المساعد الأسئلة من ملفها.");
  if (!providerChain(env).length) return fail("ai_not_configured", 503, "المساعد الذكي غير مفعّل بعد على الخادم.");

  const globalCap = Number(env.GLOBAL_DAILY_UNITS) > 0 ? Number(env.GLOBAL_DAILY_UNITS) : 0;
  if (globalCap) {
    const g = await env.DB.prepare("SELECT COALESCE(SUM(used),0) AS n FROM ai_quota WHERE day_key=?").bind(day).first();
    if (Number((g && g.n) || 0) >= globalCap) return fail("busy", 429, "المساعد مزدحم حالياً. حاول لاحقاً.");
  }
  // حجز ذرّي لوحدة واحدة: لا يتجاوز الطالب حده بطلبات متوازية
  await env.DB.prepare("INSERT OR IGNORE INTO ai_quota(user_id, day_key, used) VALUES(?,?,0)").bind(user.id, day).run();
  const got = await env.DB.prepare("UPDATE ai_quota SET used = used + 1 WHERE user_id=? AND day_key=? AND used < ?").bind(user.id, day, limit).run();
  if (got && got.meta && got.meta.changes === 0) return fail("quota", 429, "انتهت حصتك اليومية من الأسئلة. عد غداً.");

  const course = clip(b.courseName, 120), lecture = clip(b.lectureTitle, 160), context = clip(b.context, 6000);
  const history = mode === "ask" || mode === "anatomy" ? (Array.isArray(b.history) ? b.history : []).slice(-6)
    .filter((m) => m && (m.role === "user" || m.role === "assistant"))
    .map((m) => ({ role: m.role, content: clip(m.content, 1200) })) : [];
  const parts = [systemPrompt(mode, { lang: b.lang, hasPages: pages.length > 0, hasContext: !!context.trim() })];
  try {
    if (mode === "ask") parts.push("بيانات المنصة:\n" + await platformContext(env, user, now));
    if (mode === "anatomy") parts.push("البنية الظاهرة الآن في المختبر: " + (structure || "غير محددة") + (region ? "\nالمنطقة: " + region : ""));
    if (course) parts.push("المادة: " + course);
    if (lecture) parts.push("المحاضرة: " + lecture);
    if (pages.length) parts.push("نص ملف المحاضرة:\n" + pages.map((x) => "[ص " + x.p + "] " + x.t).join("\n"));
    else if (context) parts.push("سياق المحاضرة:\n" + context);
    const json_ = mode === "quiz" || mode === "cards";
    const r = await runChain(env, [{ role: "system", content: parts.join("\n\n") }, ...history, { role: "user", content: question }], json_ ? 3000 : 1800, opts.fetch || fetch);
    const quota = await quotaNow();
    if (json_) {
      const items = parseItems(r.text, mode);
      if (!items.length) throw new Error("bad_json");
      return json({ ok: true, mode, items, via: r.via, quota });
    }
    return json({ ok: true, mode, answer: r.text, via: r.via, quota });
  } catch (e) {
    console.error("assistant", String(e && e.message).slice(0, 200));
    await env.DB.prepare("UPDATE ai_quota SET used = MAX(0, used - 1) WHERE user_id=? AND day_key=?").bind(user.id, day).run(); // لا نخصم عن فشل
    return fail("ai_failed", 502, "تعذّر الحصول على جواب الآن. حاول بعد قليل.");
  }
}
