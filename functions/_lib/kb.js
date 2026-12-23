// functions/_lib/kb.js — «ذاكرة» المساعد الذكي: فهرس بحث (D1 FTS5) لنص كل محاضرة مرفوعة ولدليل الموقع.
// كيف «يتعلّم» وحده (ليس تدريباً للنموذج): كل محاضرة تُرفع أو تُعدَّل أو تُحذف تنعكس على الفهرس تلقائياً،
//   - بعد الرفع/التعديل/الحذف مباشرة (functions/api/[[path]].js)،
//   - ومع كل سؤال للمساعد (مرة كل دقيقتين على الأكثر) يُفهرس ملفاً واحداً ينتظر،
//   - والمشرف يرى الحالة ويسرّع الفهرسة: GET /api/assistant/kb وPOST /api/assistant/kb/sync.
// النص يُستخرج على الخادم من ملف PDF نفسه (Workers AI toMarkdown، مجاني للـPDF) فلا يستطيع طالب حقن نص مزيّف.
// لا مفاتيح ولا خدمات جديدة: يكفي ربط AI (Workers AI) وD1 الموجودان.
import { readManifest, handle } from "../../netlify/lib/core.mjs";
import { kvStore } from "./kvstore.js";

export const SITE_COURSE = "_site";
const GUIDE_ID = "guide:site";
const THROTTLE_MS = 2 * 60 * 1000;
const CHUNK = 1100;            // حجم المقطع المفهرس (حرف)
const MAX_DOC_CHARS = 400000;  // سقف نص الملف الواحد
const MAX_TRIES = 3;

/* ---------- دليل الموقع: ما يعرفه المساعد عن ميزات المنصة ---------- */
export const SITE_GUIDE = [
  ["الرئيسية والمواد", "الرئيسية (index.html): بطاقة لكل كورس، والمواد الدراسية مع بحث وتصفية، وأحدث المحاضرات، وأدوات الطالب. اضغط بطاقة الكورس لتفتح صفحته (semester.html) ثم المادة.", "index.html"],
  ["صفحة المادة وعارض الملف", "صفحة المادة (course.html): قائمة المحاضرات بأرقامها، وكل محاضرة ملفاتها. اضغط الملف ليفتح في العارض داخل الصفحة. زر «✦ اسأل المساعد عن الملف» يجيب من الملف المفتوح مع رقم الصفحة. علامة «قرأتها» و«للمراجعة» تحفظ تقدّمك.", "index.html#semesters"],
  ["قارئ PDF والكتابة", "قارئ PDF: الكتابة بالقلم والتظليل والملاحظات تُحفظ في حسابك وتتزامن بين الأجهزة. حدّد نصاً ثم «ترجمة» (إنجليزي↔عربي) أو «اشرح» (مختصر أو مفصّل). أدوات الدراسة: بطاقات مراجعة وأسئلة وإخفاء أجزاء للحفظ.", "index.html#semesters"],
  ["وضع الدراسة", "وضع الدراسة (study.html): يشرح المحاضرة موضوعاً موضوعاً: المصطلح الإنجليزي ونطقه بالعربية والشرح وحيلة حفظ وأسئلة اختيار من متعدد. يظهر زر «ذاكرها خطوة بخطوة» للمحاضرات التي لها محتوى دراسة. عند 70% تُعلَّم المحاضرة مقروءة.", "index.html#semesters"],
  ["أحدث المحاضرات والمفضلة والأساتذة", "أحدث المحاضرات: workspace.html?view=lectures. المفضلة: نجمة على المادة ثم workspace.html?view=favorites. الأساتذة: workspace.html?view=professors.", "workspace.html?view=lectures"],
  ["مخطط الدراسة وبنك الأسئلة", "مخطط الدراسة (workspace.html?view=planner): جلسات ومهام بتاريخ ووقت. بنك الأسئلة (workspace.html?view=questions) ونتائج التدريب (workspace.html?view=results).", "workspace.html?view=planner"],
  ["الجدول والامتحانات", "الجدول الجامعي الأسبوعي (timetable.html) والتقويم والامتحانات (exams.html) لكورس الطالب: المواعيد والقاعات والتعديلات والإلغاء. يظهر في الرئيسية أيضاً.", "exams.html"],
  ["درجاتي", "درجاتي الجامعية (grades.html): كل طالب يرى درجاته فقط بعد ربط حسابه في الملف الشخصي. المساعد لا يرى الدرجات.", "grades.html"],
  ["الدردشة والرسائل الخاصة", "الدردشة (chat.html): غرفة لكل كورس وغرفة عامة، بشكل تلغرام: ✓ أُرسلت و✓✓ شوهدت. الرسائل الخاصة (dm.html): «محادثة جديدة» لمراسلة أي طالب.", "chat.html"],
  ["مختبر التشريح والتدريب", "مختبر التشريح (anatomy/): نماذج ثلاثية الأبعاد للعظام والعضلات والمفاصل والأعصاب والأوعية والدماغ، وزر «✦ اسأل المساعد» يشرح البنية الظاهرة ويختبرك عليها. يعمل بلا إنترنت بعد التحميل الأول.", "index.html#tools"],
  ["دفتري", "دفتري (dafter.html): دفاتر ملاحظات لكل مادة مع معاينة صفحات المحاضرات.", "dafter.html"],
  ["الحساب والملف الشخصي", "الدخول بحساب Google أو بالبريد/اسم المستخدم وكلمة المرور (login.html). الملف الشخصي (profile.html): الاسم كما في الجامعة والصورة واختيار الكورس، وحذف الحساب نهائياً. نسيت كلمة المرور؟ المشرف يعطيك كلمة مؤقتة.", "profile.html"],
  ["الإعدادات واللغة والعمل بلا إنترنت", "اللغة (عربي، فارسی، English) والوضع الليلي من الرأس أو workspace.html?view=settings. الموقع يحفظ الصفحات والملفات المفتوحة ليعمل مع إنترنت ضعيف.", "workspace.html?view=settings"],
  ["الإبلاغ عن مشكلة والمساعدة", "«الإبلاغ عن مشكلة» في أسفل القائمة الجانبية يرسل بلاغك للمشرف وترى رده في «بلاغاتي». المساعدة: workspace.html?view=help.", "workspace.html?view=help"],
  ["رفع المحاضرات", "رفع المحاضرات (upload.html) للمشرف وممثل الكورس والرافعين فقط: ملفات PDF حتى 20 ميغا أو روابط، ورقم المحاضرة وعنوانها. ما يُرفع يتعلمه المساعد تلقائياً خلال دقائق.", "upload.html"],
  ["المساعد الذكي", "المساعد الذكي يعرف مواد كورسك وجدولك وامتحاناتك وتقدّمك، ويبحث في نصوص كل المحاضرات المرفوعة ويذكر المحاضرة والصفحة. اختر محاضرة ليجيب من ملفها فقط، أو اطلب «اختبرني» و«بطاقات مراجعة». له حصة يومية من الأسئلة.", "index.html"]
];
export const GUIDE_HREF = Object.fromEntries(SITE_GUIDE.map((g, i) => [i + 1, g[2]]));

const hashStr = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
const GUIDE_SIG = "g-" + hashStr(JSON.stringify(SITE_GUIDE));

/* ---------- الاعتماديات (قابلة للاستبدال في الفحوص) ---------- */
export function defaultDeps(env) {
  const deps = {};
  if (env.LECTURES) {
    const store = kvStore(env.LECTURES);
    deps.manifest = () => readManifest({ store });
    deps.file = async (id) => {
      const res = await handle(new Request("https://kb.local/api/file/" + id), { store, env: (k) => env[k], ip: "", now: () => Date.now() });
      if (!res.ok) throw new Error("file " + res.status);
      return res.arrayBuffer();
    };
  }
  if (env.AI && typeof env.AI.toMarkdown === "function") {
    deps.toText = async (name, buf) => {
      const doc = { name, blob: new Blob([buf], { type: "application/pdf" }) };
      let out;
      try { out = await env.AI.toMarkdown(doc, { conversionOptions: { pdf: { metadata: false } } }); }
      catch { out = await env.AI.toMarkdown(doc); }
      const r = Array.isArray(out) ? out[0] : out;
      if (!r || r.format === "error") throw new Error("convert " + String((r && r.error) || "failed").slice(0, 80));
      return String(r.data || "");
    };
  }
  // ملف بلا طبقة نص (صفحات مصوّرة): قراءة الصفحات بـ Gemini المجاني، طلب واحد لكل ملف. مغلق افتراضياً: KB_OCR=1 يفتحه.
  if (env.GEMINI_API_KEY && String(env.KB_OCR || "0").trim() === "1") deps.ocr = (buf) => geminiOcr(env, buf);
  return deps;
}

export const OCR_MAX_BYTES = 14 * 1024 * 1024; // الطلب المباشر حتى 20 ميغا، والترميز يزيد الحجم الثلث
export const OCR_PROMPT = "Transcribe this lecture PDF page by page. Before each page write a line exactly like: ## Page N (N = the page number in the file, starting at 1). Then write all text on that page in its original language (English, Persian or Arabic), including text inside images, tables, labels and diagrams. Write tables as plain rows. Do not translate, summarize, explain or add anything. If a page has no text, write only its heading.";
// ترميز سريع (وقت المعالج محدود في Cloudflare): toBase64 الأصلي إن وُجد، وإلا أجزاء كبيرة بدل حرف حرف
const pdfB64 = (u) => { if (typeof u.toBase64 === "function") return u.toBase64(); let s = ""; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
export async function geminiOcr(env, buf, fetchImpl = fetch) {
  if (buf.byteLength > OCR_MAX_BYTES) throw new Error("too_big_for_ocr");
  const model = env.KB_OCR_MODEL || "gemini-flash-lite-latest", t0 = Date.now();
  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), Number(env.KB_OCR_MS) || 120000);
  let res, ok = false, tin = 0, tout = 0;
  try {
    res = await fetchImpl("https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent", {
      method: "POST", signal: ctl.signal,
      headers: { "content-type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY },
      body: JSON.stringify({ contents: [{ role: "user", parts: [{ inline_data: { mime_type: "application/pdf", data: pdfB64(new Uint8Array(buf)) } }, { text: OCR_PROMPT }] }], generationConfig: { temperature: 0, maxOutputTokens: 60000 } })
    });
    if (!res.ok) throw new Error("ocr HTTP " + res.status);
    const j = await res.json();
    tin = Number(j.usageMetadata && j.usageMetadata.promptTokenCount) || 0; tout = Number(j.usageMetadata && j.usageMetadata.candidatesTokenCount) || 0;
    const text = ((((j.candidates || [])[0] || {}).content || {}).parts || []).map((p) => p.text || "").join("");
    ok = true;
    return text;
  } finally {
    clearTimeout(timer);
    // يُحسب من حصة Gemini اليومية مثل أي طلب (يظهر في عرض العقد للمشرف)
    try { await env.DB.prepare("INSERT INTO ai_usage (day, provider, model, requests, errors, ms_total, tokens_in, tokens_out, neurons) VALUES (?,?,?,1,?,?,?,?,0) ON CONFLICT(day, provider, model) DO UPDATE SET requests = requests + 1, errors = errors + excluded.errors, ms_total = ms_total + excluded.ms_total, tokens_in = tokens_in + excluded.tokens_in, tokens_out = tokens_out + excluded.tokens_out").bind(new Date().toISOString().slice(0, 10), "gemini", "ocr:" + model, ok ? 0 : 1, Date.now() - t0, tin, tout).run(); } catch { /* الجدول لم يُنشأ */ }
  }
}

/* ---------- قراءة الملفات المصوّرة بيد المشرف ----------
   المشرف يختار الملف، فيُرفع الملف إلى Gemini (Files API، مجاني) ويُقرأ بطلب واحد، وينتظر النص في kb_ocr.
   لا يدخل الفهرس (ولا يراه الطلاب) إلا حين يحفظه المشرف بعد المراجعة. «استبعد» يخرجه، و«أوقف الكل» يخرج كل ما قُرئ.
   لا يجري في الخلفية: كل قراءة طلب من المشرف ينتظره (لا حد 30 ثانية ولا إعادة تلقائية تستهلك الحصة). */
export const OCR_FILE_MAX_BYTES = 45 * 1024 * 1024; // حد PDF في Files API 50 ميغا
export const PDF_PAGE_TOKENS = 545; // ما قيس فعلاً على ملفات ميدكسا (ملفا 88 و19 صفحة): Gemini يحسب الصفحة نحو 545 كلمة رمزية، لا 258
const GAPI = "https://generativelanguage.googleapis.com";
export async function geminiOcrFile(env, buf, fetchImpl = fetch, sleep = (ms) => new Promise((r) => setTimeout(r, ms))) {
  if (!env.GEMINI_API_KEY) throw new Error("no_gemini_key");
  if (buf.byteLength > OCR_FILE_MAX_BYTES) throw new Error("too_big_for_ocr");
  const key = { "x-goog-api-key": env.GEMINI_API_KEY };
  const model = env.KB_OCR_MODEL || "gemini-flash-lite-latest", t0 = Date.now();
  let ok = false, tin = 0, tout = 0, name = null, finish = null;
  try {
    const start = await fetchImpl(GAPI + "/upload/v1beta/files", { method: "POST", headers: { ...key, "X-Goog-Upload-Protocol": "resumable", "X-Goog-Upload-Command": "start", "X-Goog-Upload-Header-Content-Length": String(buf.byteLength), "X-Goog-Upload-Header-Content-Type": "application/pdf", "content-type": "application/json" }, body: JSON.stringify({ file: { display_name: "lecture" } }) });
    const up = start.ok && start.headers.get("x-goog-upload-url");
    if (!up) throw new Error("ocr upload start HTTP " + start.status);
    const fin = await fetchImpl(up, { method: "POST", headers: { ...key, "X-Goog-Upload-Offset": "0", "X-Goog-Upload-Command": "upload, finalize" }, body: buf });
    if (!fin.ok) throw new Error("ocr upload HTTP " + fin.status);
    let file = ((await fin.json()) || {}).file || {};
    name = file.name || null;
    for (let i = 0; file.state === "PROCESSING" && i < 20; i++) { await sleep(2000); const g = await fetchImpl(GAPI + "/v1beta/" + name, { headers: key }); if (g.ok) file = await g.json(); }
    if (!file.uri || file.state === "FAILED" || file.state === "PROCESSING") throw new Error("ocr file " + (file.state || "no_uri"));
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), Number(env.KB_OCR_MS) || 240000);
    let res;
    try {
      res = await fetchImpl(GAPI + "/v1beta/models/" + model + ":generateContent", { method: "POST", signal: ctl.signal, headers: { ...key, "content-type": "application/json" },
        body: JSON.stringify({ contents: [{ role: "user", parts: [{ file_data: { mime_type: "application/pdf", file_uri: file.uri } }, { text: OCR_PROMPT }] }], generationConfig: { temperature: 0, maxOutputTokens: 60000 } }) });
    } finally { clearTimeout(timer); }
    if (!res.ok) throw new Error("ocr HTTP " + res.status);
    const j = await res.json();
    tin = Number(j.usageMetadata && j.usageMetadata.promptTokenCount) || 0; tout = Number(j.usageMetadata && j.usageMetadata.candidatesTokenCount) || 0;
    const c = (j.candidates || [])[0] || {};
    finish = c.finishReason || null;
    const text = ((c.content || {}).parts || []).map((p) => p.text || "").join("");
    ok = true;
    return { text, model, tin, tout, finish, ms: Date.now() - t0 };
  } finally {
    if (name) { try { await fetchImpl(GAPI + "/v1beta/" + name, { method: "DELETE", headers: key }); } catch { /* يُحذف وحده بعد 48 ساعة */ } }
    try { await env.DB.prepare("INSERT INTO ai_usage (day, provider, model, requests, errors, ms_total, tokens_in, tokens_out, neurons) VALUES (?,?,?,1,?,?,?,?,0) ON CONFLICT(day, provider, model) DO UPDATE SET requests = requests + 1, errors = errors + excluded.errors, ms_total = ms_total + excluded.ms_total, tokens_in = tokens_in + excluded.tokens_in, tokens_out = tokens_out + excluded.tokens_out").bind(new Date().toISOString().slice(0, 10), "gemini", "ocr:" + model, ok ? 0 : 1, Date.now() - t0, tin, tout).run(); } catch { /* الجدول لم يُنشأ */ }
  }
}

// تقرير الجودة: صفحات الملف (تقدير من حساب Gemini) مقابل الصفحات المقروءة، والصفحات الناقصة أو الفارغة، وعينة من كل صفحة
export function ocrReport(text, tin, finish) {
  const pages = splitPages(text), nums = pages.map((p) => p.p).filter((p) => p != null);
  const est = tin ? Math.max(0, Math.round((tin - estPrompt) / PDF_PAGE_TOKENS)) : null;
  const top = Math.max(est || 0, nums.length ? Math.max(...nums) : 0), have = new Set(nums), missing = [];
  for (let i = 1; i <= top; i++) if (!have.has(i)) missing.push(i);
  const thin = pages.filter((p) => p.t.length < 40).map((p) => p.p);
  const chunks = chunkPages(pages);
  return { filePages: est, pagesRead: pages.length, missing: missing.slice(0, 80), thin: thin.slice(0, 80), chars: pages.reduce((s, p) => s + p.t.length, 0), chunks: chunks.length, truncated: finish === "MAX_TOKENS", finish,
    samples: pages.slice(0, 80).map((p) => ({ p: p.p, n: p.t.length, head: p.t.slice(0, 220) })) };
}
const estPrompt = Math.ceil(OCR_PROMPT.length / 4);

async function docRow(env, id) { return env.DB.prepare("SELECT doc_id, course_id, number, title, kind, status, error, pages FROM kb_docs WHERE doc_id = ?").bind("u:" + id).first(); }

// القائمة للمشرف: الملفات بلا نص، وما قُرئ بالصور (محفوظ أو ينتظر المراجعة أو مستبعد)
export async function ocrList(env) {
  const rows = (await env.DB.prepare("SELECT d.doc_id, d.course_id, d.number, d.title, d.status, d.error, d.pages, o.created_at AS staged_at, o.ms, o.tokens_in, o.tokens_out, o.finish, o.bytes FROM kb_docs d LEFT JOIN kb_ocr o ON o.doc_id = d.doc_id WHERE d.kind='lecture' AND (d.error IN ('no_text','no_text_ocr','ocr','ocr_excluded') OR o.doc_id IS NOT NULL) ORDER BY d.course_id, d.number").all()).results || [];
  const used = await env.DB.prepare("SELECT COALESCE(SUM(requests),0) AS n FROM ai_usage WHERE day = ? AND model LIKE 'ocr:%'").bind(new Date().toISOString().slice(0, 10)).first().catch(() => null);
  return { docs: rows.map((r) => ({ id: r.doc_id.slice(2), courseId: r.course_id, number: r.number, title: r.title, status: r.status, error: r.error, pages: r.pages,
    staged: r.staged_at ? { at: r.staged_at, ms: r.ms, tokensIn: r.tokens_in, tokensOut: r.tokens_out, finish: r.finish, bytes: r.bytes } : null })),
    readsToday: Number((used && used.n) || 0), cap: ocrCap(env), ready: !!env.GEMINI_API_KEY };
}
export const ocrCap = (env) => (Number(env.KB_OCR_DAILY) > 0 ? Number(env.KB_OCR_DAILY) : 12); // قراءات في اليوم، تبقى حصة Gemini للطلاب

// يقرأ ملفاً واحداً ويضعه للمراجعة (لا يدخل الفهرس)
export async function ocrRead(env, deps, id, now = Date.now()) {
  const d = await docRow(env, id);
  if (!d || d.kind !== "lecture") return { error: "not_found" };
  const list = await ocrList(env);
  if (list.readsToday >= list.cap) return { error: "daily_cap", readsToday: list.readsToday, cap: list.cap };
  if (!deps.file) return { error: "no_files" };
  const buf = await deps.file(id);
  const r = await (deps.ocrFile || ((b) => geminiOcrFile(env, b)))(buf);
  await env.DB.prepare("INSERT INTO kb_ocr(doc_id, text, model, bytes, ms, tokens_in, tokens_out, finish, created_at) VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(doc_id) DO UPDATE SET text=excluded.text, model=excluded.model, bytes=excluded.bytes, ms=excluded.ms, tokens_in=excluded.tokens_in, tokens_out=excluded.tokens_out, finish=excluded.finish, created_at=excluded.created_at")
    .bind(d.doc_id, String(r.text || "").slice(0, MAX_DOC_CHARS * 2), r.model || "", buf.byteLength, r.ms || 0, r.tin || 0, r.tout || 0, r.finish || null, now).run();
  return { ok: true, id, title: d.title, courseId: d.course_id, number: d.number, bytes: buf.byteLength, ms: r.ms, tokensIn: r.tin, tokensOut: r.tout, report: ocrReport(r.text, r.tin, r.finish) };
}
// عرض نص صفحة واحدة من النص المنتظر (للمقارنة بالصفحة الأصلية)
export async function ocrPage(env, id, page) {
  const o = await env.DB.prepare("SELECT text, tokens_in, finish FROM kb_ocr WHERE doc_id = ?").bind("u:" + id).first();
  if (!o) return { error: "not_staged" };
  const pg = splitPages(o.text).find((p) => p.p === Number(page));
  return { ok: true, id, page: Number(page), text: pg ? pg.t : null, report: ocrReport(o.text, o.tokens_in, o.finish) };
}
// يحفظ النص المنتظر في الفهرس (يراه الطلاب مع رقم الصفحة)
export async function ocrSave(env, id, { now = Date.now(), embed = true } = {}) {
  const d = await docRow(env, id);
  const o = await env.DB.prepare("SELECT text FROM kb_ocr WHERE doc_id = ?").bind("u:" + id).first();
  if (!d || !o) return { error: "not_staged" };
  const chunks = chunkPages(splitPages(o.text));
  if (!chunks.length) return { error: "no_text" };
  await writeChunks(env, d, chunks);
  const pages = new Set(chunks.map((c) => c.p)).size;
  await env.DB.batch([
    env.DB.prepare("UPDATE kb_docs SET status='indexed', pages=?, error='ocr', tries=0, indexed_at=? WHERE doc_id=?").bind(pages, now, d.doc_id),
    env.DB.prepare("DELETE FROM kb_ocr WHERE doc_id=?").bind(d.doc_id)
  ]);
  const embedded = embed ? await embedPending(env, { max: 96 }) : 0;
  return { ok: true, id, chunks: chunks.length, pages, embedded };
}
// يُخرج الملف من الفهرس ويمنع قراءته تلقائياً (للقراءة الخاطئة)
export async function ocrExclude(env, id) {
  const d = await docRow(env, id);
  if (!d) return { error: "not_found" };
  await writeChunks(env, d, []);
  await env.DB.batch([
    env.DB.prepare("UPDATE kb_docs SET status='empty', pages=0, error='ocr_excluded' WHERE doc_id=?").bind(d.doc_id),
    env.DB.prepare("DELETE FROM kb_ocr WHERE doc_id=?").bind(d.doc_id)
  ]);
  return { ok: true, id };
}
// الإيقاف: يُخرج كل ما قُرئ بالصور من الفهرس ويعيده كما كان (بلا نص)
export async function ocrOff(env) {
  const rows = (await env.DB.prepare("SELECT doc_id, course_id, title FROM kb_docs WHERE kind='lecture' AND error='ocr'").all()).results || [];
  for (const d of rows) await writeChunks(env, d, []);
  await env.DB.batch([
    env.DB.prepare("UPDATE kb_docs SET status='empty', pages=0, error='no_text' WHERE kind='lecture' AND error='ocr'"),
    env.DB.prepare("DELETE FROM kb_ocr")
  ]);
  return { ok: true, removed: rows.length };
}

/* ---------- تقسيم النص ---------- */
export function splitPages(md) {
  const text = String(md || "").replace(/\r/g, "");
  const re = /^#{1,6}\s*Page\s+(\d+)\s*$/gim;
  const marks = [];
  let m;
  while ((m = re.exec(text))) marks.push({ p: Number(m[1]), at: m.index, end: m.index + m[0].length });
  const clean = (s) => s.replace(/^#{1,6}\s*(Metadata|Contents)\s*$/gim, " ").replace(/^- [A-Za-z]+=.*$/gm, " ").replace(/!\[[^\]]*\]\([^)]*\)/g, " ").replace(/\s+/g, " ").trim();
  if (!marks.length) { const t = clean(text); return t ? [{ p: null, t }] : []; }
  const out = [];
  marks.forEach((k, i) => { const t = clean(text.slice(k.end, i + 1 < marks.length ? marks[i + 1].at : text.length)); if (t) out.push({ p: k.p, t }); });
  return out;
}

export function chunkPages(pages) {
  const out = []; let used = 0;
  for (const pg of pages) {
    let t = pg.t;
    while (t && used < MAX_DOC_CHARS) {
      let cut = t.length <= CHUNK ? t.length : t.lastIndexOf(". ", CHUNK);
      if (cut < CHUNK * 0.5) cut = Math.min(CHUNK, t.length); else if (cut < t.length) cut += 1;
      const piece = t.slice(0, cut).trim();
      if (piece.length > 20) { out.push({ p: pg.p, t: piece }); used += piece.length; }
      t = t.slice(cut).trim();
    }
  }
  return out;
}

/* ---------- كتابة الفهرس ---------- */
async function writeChunks(env, doc, chunks) {
  await dropVectors(env, doc.doc_id);
  const stmts = [env.DB.prepare("DELETE FROM kb_fts WHERE doc_id = ?").bind(doc.doc_id)];
  for (const c of chunks) stmts.push(env.DB.prepare("INSERT INTO kb_fts(body, title, doc_id, course_id, page) VALUES(?,?,?,?,?)").bind(c.t, doc.title || "", doc.doc_id, doc.course_id, c.p));
  for (let i = 0; i < stmts.length; i += 80) await env.DB.batch(stmts.slice(i, i + 80));
}

async function indexGuide(env, now) {
  const cur = await env.DB.prepare("SELECT sig FROM kb_docs WHERE doc_id = ?").bind(GUIDE_ID).first();
  if (cur && cur.sig === GUIDE_SIG) return false;
  const doc = { doc_id: GUIDE_ID, course_id: SITE_COURSE, title: "دليل Medixa" };
  await writeChunks(env, doc, SITE_GUIDE.map((g, i) => ({ p: i + 1, t: g[0] + ": " + g[1] })));
  await env.DB.prepare("INSERT INTO kb_docs(doc_id, course_id, number, title, kind, sig, status, pages, indexed_at) VALUES(?,?,NULL,?,'guide',?,'indexed',?,?) ON CONFLICT(doc_id) DO UPDATE SET sig=excluded.sig, status='indexed', pages=excluded.pages, indexed_at=excluded.indexed_at")
    .bind(GUIDE_ID, SITE_COURSE, doc.title, GUIDE_SIG, SITE_GUIDE.length, now).run();
  return true;
}

const entryTitle = (e) => String(e.title || e.label || "").slice(0, 200);

// يطابق الفهرس مع قائمة المرفوعات: جديد ← ينتظر، عنوان/رقم تغيّر ← يُحدَّث بلا إعادة قراءة، محذوف ← يُزال.
async function reconcile(env, deps) {
  if (!deps.manifest) return { added: 0, removed: 0, updated: 0 };
  const list = (await deps.manifest()).filter((e) => e && e.id && e.kind !== "link" && e.courseId);
  const have = new Map(((await env.DB.prepare("SELECT doc_id, course_id, number, title, sig FROM kb_docs WHERE kind = 'lecture'").all()).results || []).map((r) => [r.doc_id, r]));
  const stmts = []; let added = 0, removed = 0, updated = 0;
  const seen = new Set();
  for (const e of list) {
    const id = "u:" + e.id; seen.add(id);
    const sig = e.id + ":" + (e.size || 0), title = entryTitle(e), num = Number.isInteger(e.number) ? e.number : null;
    const old = have.get(id);
    if (!old || old.sig !== sig) {
      stmts.push(env.DB.prepare("INSERT INTO kb_docs(doc_id, course_id, number, title, kind, sig, status, tries, next_try_at) VALUES(?,?,?,?,'lecture',?,'pending',0,0) ON CONFLICT(doc_id) DO UPDATE SET course_id=excluded.course_id, number=excluded.number, title=excluded.title, sig=excluded.sig, status='pending', tries=0, next_try_at=0, error=NULL").bind(id, e.courseId, num, title, sig));
      added++;
    } else if (old.course_id !== e.courseId || old.number !== num || old.title !== title) {
      stmts.push(env.DB.prepare("UPDATE kb_docs SET course_id=?, number=?, title=? WHERE doc_id=?").bind(e.courseId, num, title, id));
      stmts.push(env.DB.prepare("UPDATE kb_fts SET course_id=?, title=? WHERE doc_id=?").bind(e.courseId, title, id));
      if (old.course_id !== e.courseId) await moveVectors(env, id, e.courseId);
      updated++;
    }
  }
  // نوع الملف (محاضرة/أسئلة سابقة/اختبار) في جدول مستقل؛ قاعدة لم يُطبَّق فيها 0028 تتجاهله
  try {
    const types = new Map(((await env.DB.prepare("SELECT doc_id, utype FROM kb_meta").all()).results || []).map((r) => [r.doc_id, r.utype]));
    for (const e of list) {
      const t = ["exam", "quiz"].includes(e.type) ? e.type : "lecture";
      if (types.get("u:" + e.id) !== t) stmts.push(env.DB.prepare("INSERT INTO kb_meta(doc_id, utype) VALUES(?,?) ON CONFLICT(doc_id) DO UPDATE SET utype=excluded.utype").bind("u:" + e.id, t));
    }
    for (const id of types.keys()) if (!seen.has(id)) stmts.push(env.DB.prepare("DELETE FROM kb_meta WHERE doc_id=?").bind(id));
  } catch { /* 0028 غير مطبَّق */ }
  for (const id of have.keys()) if (!seen.has(id)) {
    await dropVectors(env, id);
    stmts.push(env.DB.prepare("DELETE FROM kb_fts WHERE doc_id=?").bind(id));
    stmts.push(env.DB.prepare("DELETE FROM kb_docs WHERE doc_id=?").bind(id));
    removed++;
  }
  for (let i = 0; i < stmts.length; i += 80) await env.DB.batch(stmts.slice(i, i + 80));
  return { added, removed, updated };
}

async function indexOne(env, deps, doc, now) {
  // نحجز الملف أولاً حتى لا تقرأه نسختان من الخادم معاً
  const got = await env.DB.prepare("UPDATE kb_docs SET status='working', next_try_at=? WHERE doc_id=? AND status IN ('pending','retry')").bind(now + 10 * 60 * 1000, doc.doc_id).run();
  if (got && got.meta && got.meta.changes === 0) return "busy";
  try {
    const buf = await deps.file(doc.doc_id.slice(2));
    let chunks = chunkPages(splitPages(await deps.toText("lecture.pdf", buf)));
    let ocr = false;
    if (!chunks.length && deps.ocr) { chunks = chunkPages(splitPages(await deps.ocr(buf))); ocr = true; } // صفحات مصوّرة بلا نص
    await writeChunks(env, doc, chunks);
    const pages = new Set(chunks.map((c) => c.p)).size;
    await env.DB.prepare("UPDATE kb_docs SET status=?, pages=?, error=?, indexed_at=? WHERE doc_id=?")
      .bind(chunks.length ? "indexed" : "empty", pages, chunks.length ? (ocr ? "ocr" : null) : (ocr ? "no_text_ocr" : "no_text"), now, doc.doc_id).run();
    return chunks.length ? "indexed" : "empty";
  } catch (e) {
    const tries = (doc.tries || 0) + 1;
    await env.DB.prepare("UPDATE kb_docs SET status=?, tries=?, error=?, next_try_at=? WHERE doc_id=?")
      .bind(tries >= MAX_TRIES ? "failed" : "retry", tries, String((e && e.message) || e).slice(0, 120), now + tries * 10 * 60 * 1000, doc.doc_id).run();
    return "failed";
  }
}

// syncKb: يطابق ثم يفهرس حتى maxDocs ملفات. force يتجاوز المهلة (بعد الرفع أو بطلب المشرف).
export async function syncKb(env, { now = Date.now(), deps, force = false, maxDocs = 1 } = {}) {
  if (!env.DB) return { skipped: "no_db" };
  deps = deps || defaultDeps(env);
  try {
    const lock = await env.DB.prepare("UPDATE kb_state SET v=? WHERE k='sync_at' AND v < ?").bind(now, force ? now + 1 : now - THROTTLE_MS).run();
    if (lock && lock.meta && lock.meta.changes === 0) return { skipped: "throttled" };
    await indexGuide(env, now);
    const rec = await reconcile(env, deps);
    // قراءة الصفحات المصوّرة متاحة: الملفات التي لم يُستخرج منها نص تعود للانتظار مرة واحدة
    if (deps.ocr) await env.DB.prepare("UPDATE kb_docs SET status='pending', tries=0, next_try_at=0 WHERE kind='lecture' AND status='empty' AND error='no_text'").run();
    const done = [];
    if (deps.file && deps.toText) {
      const due = (await env.DB.prepare("SELECT doc_id, course_id, number, title, tries FROM kb_docs WHERE status IN ('pending','retry') AND next_try_at <= ? ORDER BY tries, doc_id LIMIT ?").bind(now, maxDocs).all()).results || [];
      for (const d of due) done.push(await indexOne(env, deps, d, now));
    }
    // بصمات المعنى للمقاطع الجديدة (دفعة صغيرة كل مرة حتى يكتمل الفهرس)
    const embedded = await embedPending(env, { max: deps.embedMax || 48, embedFn: deps.embed });
    // ملف علق في «working» (انقطع الخادم) يعود للانتظار بعد مهلته
    await env.DB.prepare("UPDATE kb_docs SET status='retry' WHERE status='working' AND next_try_at <= ?").bind(now).run();
    return { ...rec, indexed: done, embedded };
  } catch (e) {
    console.error("kb sync", String(e && e.message).slice(0, 160));
    return { error: "sync_failed" };
  }
}

export async function kbStatus(env) {
  const rows = (await env.DB.prepare("SELECT status, COUNT(*) AS n FROM kb_docs WHERE kind='lecture' GROUP BY status").all()).results || [];
  const counts = Object.fromEntries(rows.map((r) => [r.status, Number(r.n)]));
  const failed = ((await env.DB.prepare("SELECT doc_id, course_id, number, title, error FROM kb_docs WHERE status IN ('failed','empty') ORDER BY course_id, number LIMIT 50").all()).results || [])
    .map((r) => ({ id: r.doc_id.slice(2), courseId: r.course_id, number: r.number, title: r.title, error: r.error }));
  const chunks = await env.DB.prepare("SELECT COUNT(*) AS n FROM kb_fts").first();
  let vectors = 0;
  try { const v = await env.DB.prepare("SELECT COUNT(*) AS n FROM kb_vec").first(); vectors = Number((v && v.n) || 0); } catch { /* 0030 غير مطبَّق */ }
  return { counts, chunks: Number((chunks && chunks.n) || 0), vectors, failed };
}

export async function hasIndexed(env) {
  try { return !!(await env.DB.prepare("SELECT 1 AS x FROM kb_docs WHERE status='indexed' AND kind='lecture' LIMIT 1").first()); }
  catch { return false; }
}

/* ---------- البحث ---------- */
const STOP_EN = new Set("the and for with that this what which how why when where who are was were does did can could should would about from into your you have has had not but all any its his her their them they then than also more most less very much many some such only just like explain tell give list define describe difference between lecture page please".split(" "));
const STOP_AR = new Set("ما هو هي هل في من على عن إلى الى مع أو او ثم لا لم لن كيف لماذا متى أين اين ماذا الذي التي هذا هذه ذلك تلك كان كانت يكون عند بين كل بعض أي اي اشرح اشرحي لي عن ممكن أريد اريد شو ايش وش المحاضرة محاضرة الصفحة".split(" "));

export function keywords(text) {
  const out = [];
  for (const raw of String(text || "").toLowerCase().normalize("NFKC").match(/[a-z][a-z0-9-]{1,}|[\u0621-\u064a]{3,}/g) || []) {
    const w = raw.replace(/^-+|-+$/g, "");
    if (w.length < 3 || STOP_EN.has(w) || STOP_AR.has(w)) continue;
    if (!out.includes(w)) out.push(w);
  }
  return out.slice(0, 14);
}
export const latinCount = (words) => words.filter((w) => /^[a-z]/.test(w)).length;

// يعيد أفضل المقاطع من كورس الطالب (ودليل الموقع)، مقطعين على الأكثر من الملف نفسه.
export async function searchKb(env, terms, { courses = null, limit = 6, utype = null } = {}) {
  const words = (terms || []).filter(Boolean).slice(0, 14);
  if (!env.DB || !words.length) return [];
  const match = words.map((w) => '"' + w.replace(/"/g, "") + '"' + (w.length >= 4 ? "*" : "")).join(" OR ");
  let where = "kb_fts MATCH ?"; const args = [match];
  if (Array.isArray(courses)) {
    const list = [...courses, SITE_COURSE];
    where += " AND course_id IN (" + list.map(() => "?").join(",") + ")"; args.push(...list);
  }
  if (utype) { where += " AND doc_id IN (SELECT doc_id FROM kb_meta WHERE utype = ?)"; args.push(utype); }
  let rows;
  try { rows = (await env.DB.prepare("SELECT rowid AS rid, doc_id, course_id, page, title, body, bm25(kb_fts, 1.0, 2.5) AS s FROM kb_fts WHERE " + where + " ORDER BY s LIMIT 24").bind(...args).all()).results || []; }
  catch { return []; }
  const per = {}; const out = [];
  for (const r of rows) {
    per[r.doc_id] = (per[r.doc_id] || 0) + 1;
    if (per[r.doc_id] > 2) continue;
    out.push({ rid: Number(r.rid), docId: r.doc_id, courseId: r.course_id, page: r.page == null ? null : Number(r.page), title: r.title, text: r.body });
    if (out.length >= limit) break;
  }
  return addNumbers(env, out);
}
async function addNumbers(env, out) {
  if (!out.length) return out;
  const ids = [...new Set(out.map((x) => x.docId))];
  const meta = new Map((((await env.DB.prepare("SELECT doc_id, number FROM kb_docs WHERE doc_id IN (" + ids.map(() => "?").join(",") + ")").bind(...ids).all()).results) || []).map((r) => [r.doc_id, r.number]));
  for (const x of out) x.number = meta.has(x.docId) ? meta.get(x.docId) : null;
  return out;
}

/* ---------- البحث بالمعنى: bge-m3 متعدد اللغات (سؤال عربي يجد شريحة إنجليزية)، بصمة ثنائية 1024 بت في D1 ----------
   فكرة البحث الهجين من مثال local_hybrid_search_rag في awesome-llm-apps (Apache-2.0)؛ الكود هنا مكتوب من جديد. */
const BITS = 1024;
const embedModel = (env) => env.CF_AI_EMBED_MODEL || "@cf/baai/bge-m3";
const vectorsOn = (env) => !!env.AI && String(env.KB_VECTORS || "1") !== "0";
const b64 = (u8) => { let s = ""; for (let i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]); return btoa(s); };
const unb64 = (str) => { const s = atob(str), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
export function toBits(vec) {
  const u = new Uint8Array(BITS / 8);
  for (let i = 0; i < BITS && i < vec.length; i++) if (vec[i] > 0) u[i >> 3] |= 1 << (i & 7);
  return b64(u);
}
const pop = (x) => { x -= (x >>> 1) & 0x55555555; x = (x & 0x33333333) + ((x >>> 2) & 0x33333333); return Math.imul((x + (x >>> 4)) & 0x0f0f0f0f, 0x01010101) >>> 24; };
// تشابه بين 0 و1 (1 = متطابقتان) من عدد البتات المختلفة
export function bitSim(a, b) {
  const x = new Uint32Array(a.buffer, a.byteOffset, a.length >> 2), y = new Uint32Array(b.buffer, b.byteOffset, b.length >> 2);
  let d = 0; for (let i = 0; i < x.length; i++) d += pop(x[i] ^ y[i]);
  return 1 - d / BITS;
}
async function embedTexts(env, texts, embedFn, ms = 4000) {
  if (embedFn) return embedFn(texts);
  const run = env.AI.run(embedModel(env), { text: texts });
  const out = await Promise.race([run, new Promise((ok) => setTimeout(() => ok(null), ms))]);
  const data = out && (Array.isArray(out.data) ? out.data : Array.isArray(out.response) ? out.response : null);
  return data && data.length === texts.length ? data : null;
}
async function dropVectors(env, docId) {
  try { await env.DB.prepare("DELETE FROM kb_vec WHERE doc_id = ?").bind(docId).run(); } catch { /* 0030 غير مطبَّق */ }
}
async function moveVectors(env, docId, courseId) {
  try { await env.DB.prepare("UPDATE kb_vec SET course_id = ? WHERE doc_id = ?").bind(courseId, docId).run(); } catch { /* 0030 غير مطبَّق */ }
}
// يحسب بصمات المعنى للمقاطع التي ليس لها بصمة بعد (دفعة واحدة صغيرة)
export async function embedPending(env, { max = 48, embedFn = null } = {}) {
  if (!embedFn && !vectorsOn(env)) return 0;
  try {
    const rows = (await env.DB.prepare("SELECT rowid AS rid, doc_id, course_id, title, body FROM kb_fts WHERE rowid NOT IN (SELECT rid FROM kb_vec) LIMIT ?").bind(max).all()).results || [];
    if (!rows.length) return 0;
    const vecs = await embedTexts(env, rows.map((r) => ((r.title ? r.title + ". " : "") + r.body).slice(0, 1600)), embedFn, 20000);
    if (!vecs) return 0;
    const stmts = rows.map((r, i) => env.DB.prepare("INSERT OR REPLACE INTO kb_vec(rid, doc_id, course_id, bits) VALUES(?,?,?,?)").bind(Number(r.rid), r.doc_id, r.course_id, toBits(vecs[i])));
    for (let i = 0; i < stmts.length; i += 80) await env.DB.batch(stmts.slice(i, i + 80));
    return rows.length;
  } catch (e) { console.error("kb embed", String(e && e.message).slice(0, 120)); return 0; }
}
export async function vectorSearch(env, query, { courses = null, limit = 14, utype = null, embedFn = null } = {}) {
  if ((!embedFn && !vectorsOn(env)) || !String(query || "").trim()) return [];
  try {
    const [qv] = (await embedTexts(env, [String(query).slice(0, 600)], embedFn)) || [];
    if (!qv) return [];
    const q = unb64(toBits(qv));
    let sql = "SELECT rid, bits FROM kb_vec WHERE 1=1"; const args = [];
    if (Array.isArray(courses)) { const list = [...courses, SITE_COURSE]; sql += " AND course_id IN (" + list.map(() => "?").join(",") + ")"; args.push(...list); }
    if (utype) { sql += " AND doc_id IN (SELECT doc_id FROM kb_meta WHERE utype = ?)"; args.push(utype); }
    const rows = (await env.DB.prepare(sql + " LIMIT 6000").bind(...args).all()).results || [];
    const top = rows.map((r) => ({ rid: Number(r.rid), sim: bitSim(q, unb64(r.bits)) })).sort((a, b) => b.sim - a.sim).slice(0, limit).filter((x) => x.sim > 0.55);
    if (!top.length) return [];
    const sim = new Map(top.map((x) => [x.rid, x.sim]));
    const got = (await env.DB.prepare("SELECT rowid AS rid, doc_id, course_id, page, title, body FROM kb_fts WHERE rowid IN (" + top.map(() => "?").join(",") + ")").bind(...top.map((x) => x.rid)).all()).results || [];
    const out = got.map((r) => ({ rid: Number(r.rid), docId: r.doc_id, courseId: r.course_id, page: r.page == null ? null : Number(r.page), title: r.title, text: r.body, sim: sim.get(Number(r.rid)) }))
      .sort((a, b) => b.sim - a.sim);
    return addNumbers(env, out);
  } catch (e) { console.error("kb vector", String(e && e.message).slice(0, 120)); return []; }
}

// البحث الهجين: الكلمات (FTS5) والمعنى (bge-m3) معاً، مدمجان بترتيب الرتب المتبادل (RRF)، مقطعان على الأكثر من الملف نفسه.
export async function hybridSearch(env, { terms = [], query = "", courses = null, utype = null, limit = 14, embedFn = null } = {}) {
  const kwP = (async () => {
    let r = Array.isArray(courses) && terms.length ? await searchKb(env, terms, { courses, limit, utype }) : [];
    if (!r.length && terms.length) r = await searchKb(env, terms, { limit, utype });
    return r;
  })();
  const vecP = vectorSearch(env, query, { courses, limit, utype, embedFn });
  const [kw, vec] = await Promise.all([kwP, vecP]);
  if (!vec.length) return kw;
  const score = new Map(), item = new Map();
  [kw, vec].forEach((list) => list.forEach((x, i) => { score.set(x.rid, (score.get(x.rid) || 0) + 1 / (60 + i)); if (!item.has(x.rid)) item.set(x.rid, x); }));
  const per = {}, out = [];
  for (const rid of [...score.keys()].sort((a, b) => score.get(b) - score.get(a))) {
    const x = item.get(rid); per[x.docId] = (per[x.docId] || 0) + 1;
    if (per[x.docId] > 2) continue;
    out.push(x); if (out.length >= limit) break;
  }
  return out;
}

/* ---------- ترتيب أدق، وقراءة محاضرة كاملة، وقائمة المحاضرات (أدوات الوكيل) ---------- */
// نموذج ترتيب صغير على Workers AI يعيد ترتيب نتائج البحث حسب المعنى لا الكلمات فقط (أقل من ثانية ونصف وإلا الترتيب الأصلي).
export async function rerank(env, query, items, topK = 6) {
  if (!env.AI || !items.length || !String(query || "").trim()) return items.slice(0, topK);
  try {
    const run = env.AI.run(env.CF_AI_RERANK_MODEL || "@cf/baai/bge-reranker-base", {
      query: String(query).slice(0, 500),
      contexts: items.map((x) => ({ text: ((x.title ? x.title + ". " : "") + x.text).slice(0, 900) })),
      top_k: Math.min(topK, items.length)
    });
    let timer;
    const out = await Promise.race([run, new Promise((ok) => { timer = setTimeout(() => ok(null), Number(env.KB_RERANK_MS) || 2500); })]).finally(() => clearTimeout(timer));
    const list = Array.isArray(out) ? out : out && Array.isArray(out.response) ? out.response : null;
    if (!list || !list.length) return unranked(items, topK);
    const seen = new Set(), res = [];
    for (const r of list.slice().sort((a, b) => b.score - a.score)) {
      const i = Number(r.id);
      const sc = Number(r.score), p = sc >= 0 && sc <= 1 ? sc : 1 / (1 + Math.exp(-sc)); // قد يعيد النموذج درجة خام: نحوّلها إلى 0..1
      if (Number.isInteger(i) && items[i] && !seen.has(i)) { seen.add(i); res.push(Number.isFinite(p) ? { ...items[i], score: p } : items[i]); }
    }
    for (let i = 0; i < items.length && res.length < topK; i++) if (!seen.has(i)) res.push(items[i]);
    return res.slice(0, topK);
  } catch { return unranked(items, topK); }
}
// الترتيب لم يُجب (تأخر أو خطأ): الترتيب الأصلي مع علامة، حتى يظهر ذلك في الفحص بدل أن يمر صامتاً
const unranked = (items, topK) => { const r = items.slice(0, topK); r.unranked = true; return r; };
// سؤال إنجليزي (أغلبه حروف لاتينية): نموذج الترتيب يقرأ السؤال كاملاً، فهو يفهم الجملة أفضل من كلمات متفرقة.
// سؤال عربي: الكلمات الإنجليزية المستخرجة منه (نموذج الترتيب إنجليزي).
export function rerankQuery(query, words) {
  const q = String(query || "").trim(), letters = q.replace(/[^\p{L}]/gu, ""), latin = letters.replace(/[^a-zA-Z]/g, "");
  if (q && letters.length && latin.length / letters.length >= 0.6) return q.slice(0, 500);
  return words.filter((x) => /^[a-z]/.test(x)).join(" ") || q;
}

/* ---------- استرجاع يصحّح نفسه (فكرة Corrective RAG من awesome-llm-apps، Apache-2.0؛ الكود مكتوب من جديد) ----------
   1) بحث هجين ثم ترتيب. 2) إن كانت أفضل نتيجة ضعيفة الصلة: كلمات بحث إنجليزية جديدة من نموذج صغير وبحث ثانٍ.
   3) إن بقيت ضعيفة: weak = true فيقول المساعد بوضوح إن المحاضرات لا تغطي السؤال بدل أن يخترع. */
export const minScore = (env) => (Number(env.KB_MIN_SCORE) > 0 ? Number(env.KB_MIN_SCORE) : 0.2);
export async function retrieve(env, { query = "", words = [], courses = null, utype = null, topK = 6, expand = null, embedFn = null } = {}) {
  let reranked = true;
  const run = async (w) => { const r = await rerank(env, rerankQuery(query, w), await hybridSearch(env, { terms: w, query, courses, utype, limit: 14, embedFn }), topK); if (r.unranked && r.length) reranked = false; return r; };
  const best = (list) => (list.length ? (list[0].score == null ? 1 : list[0].score) : 0);
  const min = minScore(env);
  let items = await run(words), corrected = false;
  if (expand && best(items) < min) {
    const more = ((await expand(env, query).catch(() => [])) || []).filter((w) => !words.includes(w));
    if (more.length) {
      const again = await run([...more, ...words]);
      if (best(again) > best(items)) { items = again; corrected = true; }
    }
  }
  const weak = best(items) < min;
  // نُبقي المقاطع ذات الصلة فقط؛ وإن كانت كلها ضعيفة نُبقي اثنين ليعرف النموذج ما وُجد
  const kept = items.filter((x) => x.score == null || x.score >= min * 0.5);
  return { items: kept.length ? kept : items.slice(0, 2), weak, corrected, reranked };
}

export async function docInfo(env, docId) {
  return env.DB.prepare("SELECT doc_id, course_id, number, title, status, pages FROM kb_docs WHERE doc_id = ?").bind(docId).first();
}

// نص محاضرة مفهرسة بالترتيب مع أرقام صفحاتها، بين صفحتين اختياريتين.
export async function readDoc(env, docId, from = null, to = null, maxChars = 9000) {
  const rows = (await env.DB.prepare("SELECT page, body FROM kb_fts WHERE doc_id = ? ORDER BY rowid").bind(docId).all()).results || [];
  const out = []; let used = 0, last = null;
  for (const r of rows) {
    const p = r.page == null ? null : Number(r.page);
    if (p != null && ((from && p < from) || (to && p > to))) continue;
    const piece = String(r.body).slice(0, Math.max(0, maxChars - used));
    if (!piece) break;
    out.push((p !== last && p != null ? "[p." + p + "] " : "") + piece);
    used += piece.length; last = p;
    if (used >= maxChars) break;
  }
  return { text: out.join("\n"), truncated: used >= maxChars, chunks: rows.length };
}

export async function listDocs(env, courses = null, limit = 80, utype = null) {
  const build = (withType) => {
    let sql = "SELECT d.doc_id, d.course_id, d.number, d.title, d.status, d.pages" + (withType ? ", COALESCE(m.utype, 'lecture') AS utype FROM kb_docs d LEFT JOIN kb_meta m ON m.doc_id = d.doc_id" : ", 'lecture' AS utype FROM kb_docs d") + " WHERE d.kind = 'lecture'";
    const args = [];
    if (Array.isArray(courses) && courses.length) { sql += " AND d.course_id IN (" + courses.map(() => "?").join(",") + ")"; args.push(...courses); }
    if (utype && withType) { sql += " AND COALESCE(m.utype, 'lecture') = ?"; args.push(utype); }
    return env.DB.prepare(sql + " ORDER BY d.course_id, d.number LIMIT ?").bind(...args, limit).all();
  };
  try { return (await build(true)).results || []; }
  catch { return utype && utype !== "lecture" ? [] : ((await build(false)).results || []); }
}
