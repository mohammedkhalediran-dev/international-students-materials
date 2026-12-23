// functions/_lib/agent.js — «وكيل» المساعد الذكي: النموذج يقرّر خطوة بخطوة أي أداة يستعمل على المنصة، ثم يجيب.
// الأدوات: search_lectures (بحث في نصوص كل المحاضرات مع ترتيب أدق)، read_lecture (قراءة صفحات محاضرة)،
//          list_lectures (محاضرات كورس الطالب)، make_quiz (اختبار تفاعلي أو بطاقات، وعلى نمط أسئلة الأساتذة)،
//          search_past_questions (أسئلة السنوات السابقة فقط)، make_study_sheet (ورقة مذاكرة تظهر للطالب مباشرة).
// كل خطوة تُبث للواجهة {step} حتى يرى الطالب ما يفعله الوكيل، والمصادر {sources} تتجمع وتُرقَّم [م1] [م2]…
// يعمل مع أي مزوّد يدعم استدعاء الأدوات بصيغة OpenAI (Gemini، Groq، OpenRouter) ومع Workers AI (llama-3.3-70b).
import { retrieve, readDoc, listDocs, docInfo, keywords, latinCount, SITE_COURSE, GUIDE_HREF } from "./kb.js";
import { COURSE_SEMESTERS } from "./course-semesters.js";
import { listMistakes } from "./assistant-study.js";

export const MAX_STEPS = 4;
// وضع «مصادري فقط»: لا ويكيبيديا. وضع «المعرفة الطبية»: الأدوات كلها (الاختبارات والخطط تُطلب صراحةً)
export const toolsFor = (kmode) => (kmode === "source" ? AGENT_TOOLS.filter((t) => t.function.name !== "search_web") : AGENT_TOOLS);

const fn = (name, description, properties, required = []) => ({ type: "function", function: { name, description, parameters: { type: "object", properties, required } } });
export const AGENT_TOOLS = [
  fn("search_lectures", "Search the full text of every lecture file uploaded to Medixa (slides are mostly English). Write the query as English medical keywords. Returns numbered excerpts [مN] with a lecture ref (L1, L2…) and page.",
    { query: { type: "string", description: "English keywords, e.g. 'loop of Henle sodium reabsorption'" }, course: { type: "string", description: "Optional course id to restrict the search" } }, ["query"]),
  fn("read_lecture", "Read the text of one lecture (by its ref from search_lectures or list_lectures), optionally only some pages. Use it before detailed explanations, summaries or when excerpts are not enough.",
    { lecture: { type: "string", description: "Lecture ref like L2" }, from_page: { type: "integer" }, to_page: { type: "integer" } }, ["lecture"]),
  fn("list_lectures", "List the lectures available on Medixa for the student's courses (or one course), with their refs.",
    { course: { type: "string", description: "Optional course id" } }),
  fn("make_quiz", "Create an interactive quiz (multiple-choice) or flashcards from one lecture and show it to the student directly. Use when the student asks to be tested, quizzed or wants review cards. style 'past' writes NEW questions in the style and level of the professor's past exam questions for that course.",
    { lecture: { type: "string", description: "Lecture ref like L2" }, kind: { type: "string", enum: ["quiz", "cards"] }, count: { type: "integer", description: "3 to 10" }, style: { type: "string", enum: ["normal", "past"] } }, ["lecture"]),
  fn("search_past_questions", "Search only the professors' past exam questions (أسئلة السنوات السابقة) uploaded to Medixa. Use for 'what do they usually ask', exam preparation and question patterns.",
    { query: { type: "string", description: "English keywords" }, course: { type: "string", description: "Optional course id" } }, ["query"]),
  fn("make_study_sheet", "Write a complete study sheet for a lecture (or a page range) and show it to the student directly: each key English term as a heading, Arabic-letter pronunciation, a simple Arabic explanation and a memory trick, then high-yield points. Use for 'summarize', 'لخّص', 'ورقة مذاكرة', 'explain the whole lecture'.",
    { lecture: { type: "string", description: "Lecture ref like L2" }, from_page: { type: "integer" }, to_page: { type: "integer" } }, ["lecture"]),
  fn("make_study_plan", "Teacher mode: gather every lecture of one course (pages, and how often its topic appears in the professors' past exams) to build a study plan that covers the WHOLE course until the exam. Then write the plan yourself as a day-by-day table.",
    { course: { type: "string", description: "Course id (from list_lectures or the platform data)" }, days: { type: "integer", description: "Days available, if the student said so" } }, ["course"]),
  fn("search_web", "Free general reference (Wikipedia, English) for medical facts that are NOT in the student's uploaded lectures. Use only after search_lectures found nothing relevant. Returns short article summaries with their titles.",
    { query: { type: "string", description: "English medical keywords" } }, ["query"]),
  fn("review_mistakes", "Show the student, as an interactive quiz, the multiple-choice questions they answered wrongly before (their weak points), so they can review them. Use for 'راجع أخطائي', 'review my mistakes', 'what am I weak in'.",
    { course: { type: "string", description: "Optional course id" } })
];

const LABELS = { search_web: "يبحث في مرجع عام (ويكيبيديا)", search_lectures: "يبحث في المحاضرات", read_lecture: "يقرأ المحاضرة", list_lectures: "يعرض محاضرات كورسك", make_quiz: "يصنع اختباراً", search_past_questions: "يبحث في أسئلة الأساتذة السابقة", make_study_sheet: "يكتب ورقة مذاكرة", make_study_plan: "يبني خطة تعلّم", review_mistakes: "يراجع أخطاءك السابقة" };
const clip = (s, n) => String(s == null ? "" : s).slice(0, n);
const cname = (id) => (COURSE_SEMESTERS[id] && COURSE_SEMESTERS[id].name) || id;

/* ---------- سجل المصادر ومراجع المحاضرات ---------- */
export function makeRegistry() {
  const sources = [], sIdx = new Map(), docs = [], dIdx = new Map();
  const reg = {
    ref(docId) { if (!dIdx.has(docId)) { docs.push(docId); dIdx.set(docId, "L" + docs.length); } return dIdx.get(docId); },
    docOf(ref) { const m = /^L?(\d+)$/i.exec(String(ref || "").trim()); return m ? docs[Number(m[1]) - 1] || null : null; },
    add(x) {
      const key = x.docId + "#" + (x.page == null ? "" : x.page);
      if (!sIdx.has(key)) { sources.push(x); sIdx.set(key, sources.length); }
      return sIdx.get(key);
    },
    cards() {
      return sources.map((x, i) => {
        const site = x.courseId === SITE_COURSE;
        return {
          n: i + 1, site, courseId: x.courseId, course: site ? "دليل Medixa" : cname(x.courseId),
          number: site ? null : (Number.isInteger(x.number) ? x.number : null), title: clip(x.title, 120), page: site ? null : x.page,
          href: site ? (GUIDE_HREF[x.page] || "index.html") : "course.html?id=" + encodeURIComponent(x.courseId) + (Number.isInteger(x.number) && x.number > 0 ? "#lec-" + x.number : "")
        };
      });
    },
    get size() { return sources.length; }
  };
  return reg;
}

const head = (reg, x) => {
  const site = x.courseId === SITE_COURSE;
  return site ? "دليل Medixa" : reg.ref(x.docId) + " · " + cname(x.courseId) + (Number.isInteger(x.number) ? " — lecture " + x.number : "") + (x.title ? ": " + clip(x.title, 100) : "");
};
export function formatResults(reg, found, maxText = 700) {
  return found.map((x) => "[م" + reg.add(x) + "] " + head(reg, x) + (x.page ? " (p." + x.page + ")" : "") + "\n" + clip(x.text, maxText)).join("\n\n");
}

const w0File = (items) => { const f = items.map((x) => x.file).filter(Boolean); return f.length && f.every((x) => x === f[0]) ? f[0] : null; };

/* ---------- تنفيذ الأدوات ---------- */
async function exec(name, args, c) {
  const { env, reg } = c;
  const okCourse = (id) => (id && COURSE_SEMESTERS[id] ? [id] : null);
  if (name === "search_lectures") {
    const q = clip(args.query, 300);
    let words = keywords(q);
    if (latinCount(words) < 1 && c.englishTerms) words = [...(await c.englishTerms(env, q)), ...words];
    if (!words.length) return { out: "No usable keywords. Try English medical terms." };
    const scope = okCourse(args.course) || c.courses;
    const r = await retrieve(env, { query: q, words, courses: scope, expand: c.englishTerms || null });
    const found = r.items;
    const warn = r.weak ? "\n(weak match: these excerpts may not answer the question. If they don't, answer from your own knowledge and don't cite them.)" : "";
    return { out: found.length ? formatResults(reg, found) + warn : "No lecture text matched. Try other English keywords once; if still nothing, answer from your own knowledge.", info: found.length + " نتائج" + (r.corrected ? " · بعد إعادة البحث" : "") };
  }
  if (name === "search_web") {
    const got = await searchWeb(clip(args.query, 200), c.fetchImpl).catch(() => []);
    if (!got.length) return { out: "Nothing found on Wikipedia. Answer from your own knowledge if you are sure, or say you don't know.", info: "لا نتائج" };
    return {
      out: "Wikipedia (general reference, not the student's lectures):\n" + got.map((g) => "• " + g.title + ": " + g.text).join("\n") +
        "\nUse this only for what the lectures don't cover. Say that this part is from Wikipedia (<title>) and give no [مN] number for it.",
      info: got.length + " مقالات"
    };
  }
  if (name === "search_past_questions") {
    const q = clip(args.query, 300);
    let words = keywords(q);
    if (latinCount(words) < 1 && c.englishTerms) words = [...(await c.englishTerms(env, q)), ...words];
    if (!words.length) return { out: "No usable keywords." };
    const scope = okCourse(args.course) || c.courses;
    const found = (await retrieve(env, { query: q, words, courses: scope, utype: "exam" })).items;
    return { out: found.length ? "Past exam questions:\n" + formatResults(reg, found) : "No past exam questions matched (they may not be uploaded for this course). Say so plainly.", info: found.length + " نتائج" };
  }
  if (name === "make_study_sheet") {
    const docId = reg.docOf(args.lecture);
    if (!docId) return { out: "Unknown lecture ref. Find the lecture first with search_lectures or list_lectures." };
    if (c.sheetShown[docId]) return { out: "Already shown to the student." };
    const d = await docInfo(env, docId);
    const from = Number.isInteger(args.from_page) && args.from_page > 0 ? args.from_page : null;
    const to = Number.isInteger(args.to_page) && args.to_page >= (from || 1) ? args.to_page : null;
    const r = d ? await readDoc(env, docId, from, to, 14000) : { text: "" };
    if (!r.text) return { out: "This lecture has no readable text, so no study sheet can be made from it." };
    const gen = await c.runChain(env, [{ role: "system", content: c.sheetPrompt + "\n\nنص ملف المحاضرة:\n" + r.text }, { role: "user", content: "اكتب ورقة المذاكرة لهذه المحاضرة كاملة" + (from ? " من الصفحة " + from + (to ? " إلى " + to : "") : "") + "." }], 3500, c.fetchImpl);
    const text = String(gen.text || "").trim();
    if (!text) return { out: "Study sheet generation failed; tell the student to try again." };
    c.sheetShown[docId] = true;
    const n = reg.add({ docId, courseId: d.course_id, number: d.number, title: d.title, page: from });
    c.emit({ sheet: { text, source: reg.cards()[n - 1] } });
    return { out: "Shown a full study sheet from [م" + n + "] to the student. Do not repeat it; reply with one or two short lines (what it covers, and offer a quiz on it).", info: (d.number ? "محاضرة " + d.number : clip(d.title, 40)) };
  }
  if (name === "read_lecture") {
    const docId = reg.docOf(args.lecture);
    if (!docId) return { out: "Unknown lecture ref. Use a ref (L1, L2…) returned by search_lectures or list_lectures." };
    const d = await docInfo(env, docId);
    if (!d) return { out: "Lecture not found." };
    const from = Number.isInteger(args.from_page) && args.from_page > 0 ? args.from_page : null;
    const to = Number.isInteger(args.to_page) && args.to_page >= (from || 1) ? args.to_page : null;
    const r = await readDoc(env, docId, from, to, 9000);
    if (!r.text) return { out: "This lecture has no readable text (scanned images) or the pages are out of range." };
    const n = reg.add({ docId, courseId: d.course_id, number: d.number, title: d.title, page: from });
    return {
      out: "[م" + n + "] " + head(reg, { docId, courseId: d.course_id, number: d.number, title: d.title }) + (from ? " pages " + from + "-" + (to || "end") : "") + "\n" + r.text + (r.truncated ? "\n[…truncated: read later pages with from_page]" : ""),
      info: (d.number ? "محاضرة " + d.number + " · " : "") + clip(d.title, 60)
    };
  }
  if (name === "list_lectures") {
    const rows = (await listDocs(env, okCourse(args.course) || c.courses)).filter((r) => r.status === "indexed");
    if (!rows.length) return { out: "No indexed lectures yet for these courses." };
    return { out: rows.map((r) => reg.ref(r.doc_id) + " · " + cname(r.course_id) + " (" + r.course_id + ")" + (Number.isInteger(r.number) ? " — lecture " + r.number : "") + (r.title ? ": " + clip(r.title, 90) : "") + (r.utype === "exam" ? " [past exam questions]" : "")).join("\n"), info: rows.length + " ملفاً" };
  }
  if (name === "make_study_plan") {
    const course = okCourse(args.course);
    if (!course) return { out: "Unknown course id. Call list_lectures first and use the course id shown in parentheses." };
    const all = (await listDocs(env, course, 120)).filter((r) => r.status === "indexed");
    const lectures = all.filter((r) => r.utype !== "exam" && r.utype !== "quiz");
    if (!lectures.length) return { out: "No indexed lectures for this course yet." };
    const exams = all.filter((r) => r.utype === "exam").length;
    // وزن كل محاضرة في أسئلة الأساتذة: كم مقطعاً من ملفات الأسئلة يذكر كلمات عنوانها
    const hits = await Promise.all(lectures.map(async (r) => {
      const w = keywords(r.title).filter((x) => /^[a-z]/.test(x)).slice(0, 5);
      if (!exams || !w.length) return 0;
      try {
        const m = w.map((x) => '"' + x + '"').join(" OR ");
        const row = await env.DB.prepare("SELECT COUNT(*) AS n FROM kb_fts WHERE kb_fts MATCH ? AND course_id = ? AND doc_id IN (SELECT doc_id FROM kb_meta WHERE utype = 'exam')").bind(m, course[0]).first();
        return Number((row && row.n) || 0);
      } catch { return 0; }
    }));
    const days = Number.isInteger(args.days) && args.days > 0 && args.days <= 120 ? args.days : null;
    // نقاط ضعف الطالب في هذه المادة: أسئلة أخطأ فيها ولم يتقنها بعد
    const weak = c.userId ? await listMistakes(env, c.userId, { course: course[0], limit: 8 }).catch(() => []) : [];
    const lines = lectures.map((r, i) => reg.ref(r.doc_id) + " · lecture " + (Number.isInteger(r.number) ? r.number : "?") + (r.title ? ": " + clip(r.title, 80) : "") + " — " + (r.pages || "?") + " pages — past-exam mentions: " + hits[i]);
    return {
      out: "Course: " + cname(course[0]) + " (" + course[0] + "), " + lectures.length + " lectures, " + exams + " past-exam files.\n" + lines.join("\n") +
        "\n\nWrite the plan now: " + (days ? days + " days" : "from today until this course's exam date in the platform data (if no date, 14 days)") +
        (weak.length ? ". The student's weak points (questions they got wrong, not yet mastered):\n" + weak.map((w) => "- " + clip(w.q, 160) + (w.page ? " (p." + w.page + ")" : "") + " — missed " + w.misses + "x").join("\n") + "\nAdd short review sessions for these early in the plan, and a final 'review my mistakes' step" : "") +
        ". Rules: cover EVERY lecture above (past questions show emphasis but will not all repeat); give more time and earlier review to lectures with more past-exam mentions and more pages; one light review day every 4-5 days; the last day is a mock exam (make_quiz style past). Output a markdown table | اليوم | المحاضرات | المهمة | then 3 short tips. Names of lectures in English as in the list.",
      info: lectures.length + " محاضرة"
    };
  }
  if (name === "review_mistakes") {
    if (!c.userId) return { out: "Not available." };
    if (c.quizShown["mistakes"]) return { out: "Already shown to the student." };
    const items = await listMistakes(env, c.userId, { course: okCourse(args.course) ? args.course : null, limit: 8 }).catch(() => []);
    if (!items.length) return { out: "The student has no unmastered mistakes saved" + (args.course ? " in this course" : "") + ". Tell them so in one line and offer a new quiz.", info: "لا أخطاء محفوظة" };
    c.quizShown["mistakes"] = true;
    c.emit({ quiz: { mode: "quiz", review: true, items: items.map((w) => ({ mid: w.mid, q: w.q, options: w.options, correct: w.correct, why: w.why, page: w.page, course: w.course })), file: w0File(items) } });
    return { out: "Shown " + items.length + " questions the student got wrong before, as a quiz. Each counts as mastered after two correct answers. Encourage them briefly; do not repeat the questions.", info: items.length + " أسئلة" };
  }
  if (name === "make_quiz") {
    const docId = reg.docOf(args.lecture);
    if (!docId) return { out: "Unknown lecture ref. Find the lecture first with search_lectures or list_lectures." };
    const kind = args.kind === "cards" ? "cards" : "quiz";
    if (c.quizShown[docId + kind]) return { out: "Already shown to the student." };
    const d = await docInfo(env, docId);
    const r = d ? await readDoc(env, docId, null, null, 12000) : { text: "" };
    if (!r.text) return { out: "This lecture has no readable text, so no quiz can be made from it." };
    const count = Math.min(10, Math.max(3, Number.isInteger(args.count) ? args.count : kind === "cards" ? 8 : 5));
    let ask = kind === "cards" ? "اصنع " + count + " بطاقات مراجعة." : "اصنع " + count + " أسئلة اختيار من متعدد.";
    let past = "";
    if (args.style === "past" && kind === "quiz") {
      const exams = (await listDocs(env, [d.course_id], 6, "exam")).filter((x) => x.status === "indexed");
      for (const x of exams) { if (past.length > 5000) break; past += (await readDoc(env, x.doc_id, null, null, 5000 - past.length)).text + "\n"; }
      if (past.trim()) ask += " اكتب أسئلة جديدة (لا تنسخ) على نمط «أسئلة الأساتذة السابقة» أدناه ومستواها وطريقة صياغتها، ومحتواها من نص المحاضرة.";
    }
    const gen = await c.runChain(env, [{ role: "system", content: c.systemPrompt(kind, { hasPages: true, lang: c.lang }) + "\n\nنص ملف المحاضرة:\n" + r.text + (past.trim() ? "\n\nأسئلة الأساتذة السابقة لهذه المادة (للنمط فقط):\n" + past.slice(0, 5000) : "") }, { role: "user", content: ask }], 3000, c.fetchImpl);
    const items = c.parseItems(gen.text, kind);
    if (!items.length) return { out: "Quiz generation failed; tell the student to try again." };
    c.quizShown[docId + kind] = true;
    const n = reg.add({ docId, courseId: d.course_id, number: d.number, title: d.title, page: null });
    c.emit({ quiz: { mode: kind, items, file: docId.startsWith("u:") ? "api/file/" + docId.slice(2) : null, source: reg.cards()[n - 1] } });
    return { out: "Shown " + items.length + (kind === "cards" ? " flashcards" : " interactive questions") + (past.trim() ? " in the style of the professor's past questions" : "") + " to the student from [م" + n + "]. Do not repeat them; reply with one short encouraging line in the student's language.", info: items.length + (kind === "cards" ? " بطاقات" : " أسئلة") + (past.trim() ? " · نمط الأساتذة" : "") };
  }
  return { out: "Unknown tool." };
}

/* ---------- خطوة واحدة مع مزوّد ---------- */
async function readSse(body, onData) {
  const reader = body.getReader(), dec = new TextDecoder();
  let buf = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) return;
    buf += dec.decode(value, { stream: true });
    let i;
    while ((i = buf.indexOf("\n")) !== -1) {
      const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
      if (!line.startsWith("data:")) continue;
      const data = line.slice(5).trim();
      if (data === "[DONE]") return;
      try { onData(JSON.parse(data)); } catch { /* سطر ناقص */ }
    }
  }
}

const parseArgs = (a) => { if (a && typeof a === "object") return a; try { return JSON.parse(a || "{}") || {}; } catch { return {}; } };

// Workers AI لا يفهم رسائل role:"tool": نحوّل نتائج الأدوات إلى رسالة نصية.
function plainMessages(msgs) {
  return msgs.map((m) => {
    if (m.role === "tool") return { role: "user", content: "Tool result:\n" + m.content };
    if (m.role === "assistant" && m.tool_calls) return { role: "assistant", content: (m.content || "") + "\n[called " + m.tool_calls.map((t) => t.function.name + " " + t.function.arguments).join("; ") + "]" };
    return { role: m.role, content: m.content };
  });
}

export async function chatStep(p, c, msgs, tools, onDelta) {
  const { env } = c;
  let content = "";
  const calls = [];
  if (p.name === "workers") {
    const run = c.aiRun || ((e, m, i) => e.AI.run(m, i));
    const out = await run(c.env, env.CF_AI_TOOL_MODEL || "@cf/meta/llama-3.3-70b-instruct-fp8-fast", {
      messages: plainMessages(msgs), max_tokens: 1800, ...(tools ? { tools: tools.map((t) => t.function) } : {})
    });
    for (const t of (out && out.tool_calls) || []) calls.push({ id: "w" + calls.length, name: t.name || (t.function && t.function.name), args: parseArgs(t.arguments || (t.function && t.function.arguments)) });
    content = c.aiText(out) || "";
    if (!calls.length && content) onDelta(content);
    return { content, calls };
  }
  const ctl = new AbortController();
  let idle = setTimeout(() => ctl.abort(), 12000);
  const total = setTimeout(() => ctl.abort(), 90000);
  try {
    const extra = { stream: true, ...(tools ? { tools, tool_choice: "auto" } : {}) };
    const r = c.providerFetch ? await c.providerFetch(p, c.fetchImpl, msgs, 1800, env, extra, ctl.signal)
      : await c.fetchImpl(p.url, { method: "POST", signal: ctl.signal, headers: { "content-type": "application/json", authorization: "Bearer " + p.key }, body: JSON.stringify({ model: p.model, messages: msgs, max_tokens: 1800, temperature: 0.3, ...c.extraParams(p, env), ...extra }) });
    if (!r.ok) throw new Error(p.name + " " + r.status);
    const acc = [];
    const take = (list) => {
      (list || []).forEach((t, k) => {
        const i = Number.isInteger(t.index) ? t.index : k;
        const a = acc[i] || (acc[i] = { id: "", name: "", args: "" });
        if (t.id) a.id = t.id;
        if (t.function && t.function.name) a.name = t.function.name;
        if (t.function && t.function.arguments != null) a.args += typeof t.function.arguments === "string" ? t.function.arguments : JSON.stringify(t.function.arguments);
      });
    };
    if (/event-stream/.test(r.headers.get("content-type") || "") && r.body) {
      await readSse(r.body, (o) => {
        clearTimeout(idle); idle = setTimeout(() => ctl.abort(), 20000);
        const ch = o.choices && o.choices[0];
        if (!ch || !ch.delta) return;
        if (typeof ch.delta.content === "string" && ch.delta.content) { content += ch.delta.content; onDelta(ch.delta.content); }
        if (ch.delta.tool_calls) take(ch.delta.tool_calls);
      });
    } else {
      const j = await r.json();
      const m = j && j.choices && j.choices[0] && j.choices[0].message;
      if (m && typeof m.content === "string") { content = m.content; if (content && !(m.tool_calls && m.tool_calls.length)) onDelta(content); }
      if (m && m.tool_calls) take(m.tool_calls);
    }
    acc.filter((a) => a && a.name).forEach((a, k) => calls.push({ id: a.id || "c" + k, name: a.name, args: parseArgs(a.args) }));
    return { content, calls };
  } finally { clearTimeout(idle); clearTimeout(total); }
}

/* ---------- الحلقة ---------- */
// c: { env, messages, fetchImpl, emit, courses, englishTerms, runChain, systemPrompt, sheetPrompt, parseItems, aiText, extraParams, providerChain, reg }
// مرجع عام مجاني بلا مفتاح: ويكيبيديا الإنجليزية (بحث ثم ملخص أول مقالتين أو ثلاث)
export async function searchWeb(q, fetchImpl = fetch) {
  if (!q || !q.trim()) return [];
  const H = { "user-agent": "Medixa-Assistant/1.0", accept: "application/json" };
  const get = (u, ms = 5000) => Promise.race([fetchImpl(u, { headers: H }), new Promise((_, bad) => setTimeout(() => bad(new Error("timeout")), ms))]);
  const r = await get("https://en.wikipedia.org/w/api.php?action=query&list=search&format=json&srlimit=3&srsearch=" + encodeURIComponent(q));
  if (!r.ok) return [];
  const titles = (((await r.json()).query || {}).search || []).map((x) => x.title).slice(0, 3);
  if (!titles.length) return [];
  const e = await get("https://en.wikipedia.org/w/api.php?action=query&prop=extracts&exintro=1&explaintext=1&exchars=1200&format=json&titles=" + encodeURIComponent(titles.join("|")));
  if (!e.ok) return [];
  const pages = Object.values(((await e.json()).query || {}).pages || {});
  return titles.map((t) => pages.find((p) => p.title === t)).filter((p) => p && p.extract).map((p) => ({ title: p.title, text: clip(p.extract.replace(/\s+/g, " "), 1200) }));
}

export async function runAgent(c) {
  c.quizShown = c.quizShown || {};
  c.sheetShown = c.sheetShown || {};
  let last = new Error("no_provider");
  for (const p of c.providerChain(c.env)) {
    let shown = false;
    try {
      const msgs = c.messages.slice();
      for (let step = 0; step <= MAX_STEPS; step++) {
        // وكيل بطيء (مزوّد مزدحم): نتوقف ونجيب مباشرة بدل أن ينتظر الطالب دقائق
        if (c.deadline && Date.now() > c.deadline) throw new Error("agent_slow");
        let streamed = "";
        const res = await chatStep(p, c, msgs, step < MAX_STEPS ? toolsFor(c.kmode) : null, (d) => { streamed += d; shown = true; c.emit({ d }); });
        if (!res.calls.length) {
          if (!res.content.trim()) throw new Error(p.name + " empty");
          return { text: res.content, via: p.name, steps: step };
        }
        if (streamed) { c.emit({ reset: 1 }); shown = false; } // كلام قبل الأداة لا يبقى في الجواب
        const todo = res.calls.slice(0, 3);
        msgs.push({ role: "assistant", ...(res.content ? { content: res.content } : {}), tool_calls: todo.map((t) => ({ id: t.id, type: "function", function: { name: t.name, arguments: JSON.stringify(t.args) } })) });
        // الأدوات المستقلة تعمل معاً (أسرع)، والنتائج تعود للنموذج بترتيب طلبها
        const outs = await Promise.all(todo.map(async (t) => {
          const label = LABELS[t.name] || t.name;
          const what = clip(t.args.query || t.args.lecture || t.args.course || "", 80);
          c.emit({ step: { tool: t.name, label, what, state: "run" } });
          let r;
          try { r = await exec(t.name, t.args, c); } catch (e) { r = { out: "Tool error: " + clip(e && e.message, 80) }; }
          c.emit({ step: { tool: t.name, label, what, state: "done", info: r.info || "" } });
          return r;
        }));
        if (c.reg.size) c.emit({ sources: c.reg.cards() });
        // Groq المجاني: 8 آلاف كلمة في الدقيقة لكل الطلبات، فنتائج الأدوات أقصر عنده
        todo.forEach((t, k) => msgs.push({ role: "tool", tool_call_id: t.id, content: clip(outs[k].out, p.name === "groq" ? 4000 : 12000) }));
      }
      throw new Error("too_many_steps");
    } catch (e) {
      last = e;
      console.error("agent", p.name, String(e && e.message).slice(0, 120));
      if (shown) c.emit({ reset: 1 });
    }
  }
  throw last;
}
