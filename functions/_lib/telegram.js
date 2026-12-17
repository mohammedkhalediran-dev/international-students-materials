// functions/_lib/telegram.js — بوت تلغرام ينقل ملفات المحاضرات (PDF) من مجموعة تلغرام إلى المنصة تلقائياً.
// الإعداد: سرّ TELEGRAM_BOT_TOKEN في Cloudflare (يضعه محمد بنفسه)، ثم زر «تفعيل» في telegram-admin.html.
// لا يحتاج البوت أن يكون مشرفاً في المجموعة: عضو عادي مع إيقاف وضع الخصوصية من BotFather (/setprivacy ← Disable).
// أو يُعاد توجيه الملفات (Forward) إلى البوت في الخاص من حساب مربوط.
//
// المسارات (تحت /api/telegram/):
//   POST hook        يستقبل التحديثات من تلغرام؛ يُتحقق منه بترويسة X-Telegram-Bot-Api-Secret-Token (مشتقة من الرمز)
//   GET  status      حالة البوت والمجموعات والحسابات المربوطة (للمشرف)
//   POST setup       يضبط الـwebhook وينشئ رابط ربط حساب تلغرام لمدة 15 دقيقة (للمشرف)
//   POST remove      يحذف مجموعة أو حساباً مربوطاً (للمشرف)
// التخزين في KV (LECTURES): tg/config، tg/link، tg/seen/<file_unique_id>، tg/pend/<id>.
import N from "../../site/js/upload-names.js";
import { COURSE_SEMESTERS } from "./course-semesters.js";
import { loadCustomSubjects } from "./custom-subjects.js";
import { saveFileBytes, deleteEntry, readManifest, LIMITS } from "../../netlify/lib/core.mjs";
import { kvStore } from "./kvstore.js";
import { currentUser } from "./auth.js";
import { lectureNotice, notify } from "./push.js";

const API = "https://api.telegram.org";
const enc = new TextEncoder();
const hex = (u8) => Array.from(u8, (b) => b.toString(16).padStart(2, "0")).join("");
export async function hookSecret(token) {
  return hex(new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode("medixa-telegram-hook:" + token)))).slice(0, 48);
}
function sameText(a, b) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const rid = (n = 10) => hex(crypto.getRandomValues(new Uint8Array(n))).slice(0, n);
const mb = (n) => (n / 1048576).toFixed(1);

/* ---------- مطابقة المادة من اسم الملف والتعليق ---------- */
const STOP = new Set(("the of and in to for a an on with principles principle introduction intro basic basics medical medicine general " +
  "lecture lec lect session week part dr prof doctor pdf slides slide final new file chapter ch i ii iii " +
  "مبادئ مقدمه اساسيات الطبيه الطبي العامه محاضره المحاضره الدكتور الدكتوره د ملف").split(" "));
export function norm(s) {
  return String(s || "").toLowerCase()
    .replace(/[أإآٱ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/[ًٌٍَُِّْـ]/g, "")
    .replace(/[^a-z\u0600-\u06ff]+/g, " ").trim();
}
const words = (s) => norm(s).split(" ").filter((w) => w.length > 1 && !STOP.has(w));
const stem = (w) => (w.length > 6 ? w.slice(0, 6) : w);

/* candidates: [{id, names:[...] }]. يعيد {id, confident, ranked} */
export function matchCourse(text, candidates) {
  const have = new Set(words(text).map(stem));
  const toks = candidates.map((c) => new Set(c.names.flatMap(words).map(stem)));
  const df = {};
  toks.forEach((t) => t.forEach((w) => { df[w] = (df[w] || 0) + 1; }));
  const ranked = candidates.map((c, i) => {
    let score = 0;
    toks[i].forEach((w) => { if (have.has(w)) score += 1 / df[w]; });
    return { id: c.id, score };
  }).sort((a, b) => b.score - a.score);
  const best = ranked[0] || { score: 0 }, second = ranked[1] || { score: 0 };
  const confident = best.score >= 1 && second.score <= best.score * 0.6;
  return { id: confident ? best.id : null, confident, ranked };
}

async function subjectList(env, sem) {
  await loadCustomSubjects(env).catch(() => {});
  const edits = {};
  try {
    const { results } = await env.DB.prepare("SELECT course_id, name_ar, name_en, hidden FROM subject_edits").all();
    for (const r of results || []) edits[r.course_id] = r;
  } catch { /* الجدول غير موجود بعد */ }
  const all = Object.keys(COURSE_SEMESTERS).filter((id) => !(edits[id] && edits[id].hidden > 0)).map((id) => {
    const c = COURSE_SEMESTERS[id], e = edits[id] || {};
    return {
      id, semester: c.semester, label: e.name_ar || c.name,
      names: [c.name, c.en || "", id.replace(/-/g, " "), e.name_ar || "", e.name_en || "", ...(c.prof || [])]
    };
  });
  const inSem = all.filter((c) => c.semester === sem);
  return inSem.length ? inSem : all;
}

/* ---------- واجهة تلغرام ---------- */
async function tg(env, method, body, f) {
  try {
    const r = await f(`${API}/bot${env.TELEGRAM_BOT_TOKEN}/${method}`, {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body || {})
    });
    return await r.json();
  } catch { return { ok: false }; }
}
async function download(env, fileId, f) {
  const meta = await tg(env, "getFile", { file_id: fileId }, f);
  if (!meta.ok || !meta.result || !meta.result.file_path) throw new Error("get_file");
  const r = await f(`${API}/file/bot${env.TELEGRAM_BOT_TOKEN}/${meta.result.file_path}`);
  if (!r.ok) throw new Error("download");
  return new Uint8Array(await r.arrayBuffer());
}

/* ---------- الإعداد المحفوظ ---------- */
const CFG = "tg/config";
async function readCfg(store) {
  const c = await store.get(CFG, { type: "json" }).catch(() => null);
  return { owners: [], chats: [], sem: 3, ...(c || {}) };
}
const saveCfg = (store, c) => store.set(CFG, JSON.stringify(c));
const isOwner = (cfg, id) => cfg.owners.some((o) => o.id === id);
const toOwners = (env, cfg, text, markup, f) => Promise.all(cfg.owners.map((o) =>
  tg(env, "sendMessage", { chat_id: o.id, text, ...(markup ? { reply_markup: { inline_keyboard: markup } } : {}) }, f)));

/* ---------- معالجة التحديثات ---------- */
export async function processUpdate(update, env, ctx) {
  const f = ctx.fetch || fetch;
  const store = kvStore(env.LECTURES);
  const cfg = await readCfg(store);
  if (update.callback_query) return onCallback(update.callback_query, env, store, cfg, ctx);
  const m = update.message || update.channel_post;
  if (!m || !m.chat) return;
  const priv = m.chat.type === "private";
  const from = m.from || {};
  const text = String(m.text || "").trim();

  if (text.startsWith("/")) {
    const [cmdRaw, arg = ""] = text.split(/\s+/, 2);
    const cmd = cmdRaw.replace(/@\w+$/, "").toLowerCase();
    if (priv && cmd === "/start") {
      const link = await store.get("tg/link", { type: "json" }).catch(() => null);
      if (arg && link && link.code && sameText(link.code, arg) && link.exp > ctx.now()) {
        if (!isOwner(cfg, from.id)) cfg.owners.push({ id: from.id, name: String(from.first_name || from.username || "").slice(0, 60) });
        await saveCfg(store, cfg);
        await store.delete("tg/link");
        return tg(env, "sendMessage", { chat_id: m.chat.id, text: "تم ربط حسابك بمنصة Medixa ✅\n\n• أعد توجيه (Forward) أي ملف PDF إليّ هنا فأرفعه إلى مادته.\n• أو أضفني عضواً في مجموعة المحاضرات ثم اكتب فيها: /watch 3 (رقم الكورس).\n• الكورس الافتراضي للملفات المرسلة هنا: /sem 3" }, f);
      }
      return tg(env, "sendMessage", { chat_id: m.chat.id, text: isOwner(cfg, from.id) ? "أرسل أو أعد توجيه ملف PDF وسأرفعه إلى المنصة." : "هذا البوت خاص بمنصة Medixa." }, f);
    }
    if (!isOwner(cfg, from.id)) return;
    const sem = [1, 2, 3].includes(Number(arg)) ? Number(arg) : 3;
    if (!priv && cmd === "/watch") {
      cfg.chats = cfg.chats.filter((c) => c.id !== m.chat.id).concat([{ id: m.chat.id, title: String(m.chat.title || "").slice(0, 80), sem }]);
      await saveCfg(store, cfg);
      const me = await tg(env, "getMe", {}, f);
      const blind = me.ok && me.result && me.result.can_read_all_group_messages === false;
      return toOwners(env, cfg, `صرت أتابع مجموعة «${m.chat.title || ""}» (الكورس ${sem}). كل ملف PDF يُنشر فيها يُرفع تلقائياً.` +
        (blind ? "\n\n⚠️ لا أستطيع رؤية ملفات المجموعة الآن: في BotFather اكتب /setprivacy واختر البوت ثم Disable، ثم أخرجني من المجموعة وأضفني من جديد." : ""), null, f);
    }
    if (!priv && cmd === "/unwatch") {
      cfg.chats = cfg.chats.filter((c) => c.id !== m.chat.id);
      await saveCfg(store, cfg);
      return toOwners(env, cfg, `توقفت عن متابعة «${m.chat.title || ""}».`, null, f);
    }
    if (priv && cmd === "/sem") {
      cfg.sem = sem; await saveCfg(store, cfg);
      return tg(env, "sendMessage", { chat_id: m.chat.id, text: `الملفات التي ترسلها هنا تُعتبر من الكورس ${sem}.` }, f);
    }
    return;
  }

  const doc = m.document;
  if (!doc) return;
  const watched = cfg.chats.find((c) => c.id === m.chat.id);
  if (priv ? !isOwner(cfg, from.id) : !watched) return;
  const reply = (t) => (priv ? tg(env, "sendMessage", { chat_id: m.chat.id, text: t, reply_to_message_id: m.message_id }, f) : toOwners(env, cfg, t, null, f));
  const name = String(doc.file_name || "lecture.pdf");
  if (!(doc.mime_type === "application/pdf" || /\.pdf$/i.test(name))) { if (priv) await reply("أرفع ملفات PDF فقط."); return; }
  if (doc.file_size && doc.file_size > LIMITS.file) return reply(`«${name}» حجمه ${mb(doc.file_size)} ميغا، والحد 20 ميغا. ارفعه مضغوطاً من صفحة الرفع.`);
  const seen = await store.get("tg/seen/" + doc.file_unique_id, { type: "json" }).catch(() => null);
  if (seen) { if (priv) await reply("هذا الملف رُفع سابقاً."); return; }

  const caption = String(m.caption || "");
  const sem = watched ? watched.sem : cfg.sem;
  const list = await subjectList(env, sem);
  const hit = matchCourse(name + " " + caption, list);
  const s = N.suggest(name);
  const fromCap = N.lectureNumber(caption);
  const number = s.number || (fromCap ? fromCap.number : null);
  const p = {
    file_id: doc.file_id, uid: doc.file_unique_id, name, caption: caption.slice(0, 300), sem,
    type: s.type === "exam" ? "exam" : "lecture", number, title: s.title || N.suggestTitle(caption.split("\n")[0] || ""),
    who: "Telegram" + (from.first_name ? ": " + String(from.first_name).slice(0, 40) : ""),
    courseId: hit.id, order: hit.ranked.map((r) => r.id)
  };
  if (p.courseId && (p.number || p.type === "exam")) return publish(p, env, store, cfg, ctx, null);
  return askCourse(p, env, store, cfg, ctx, list);
}

function courseKeyboard(pid, p, list) {
  const byId = Object.fromEntries(list.map((c) => [c.id, c]));
  const ids = p.order.filter((id) => byId[id]);
  p.ids = ids;
  const rows = ids.map((id, i) => [{ text: byId[id].label, callback_data: `c:${pid}:${i}` }]);
  rows.push([{ text: "✖ تجاهل الملف", callback_data: `x:${pid}` }]);
  return rows;
}
function numberKeyboard(pid) {
  const rows = [];
  for (let r = 0; r < 5; r++) rows.push([1, 2, 3, 4, 5, 6].map((k) => r * 6 + k).map((n) => ({ text: String(n), callback_data: `n:${pid}:${n}` })));
  rows.push([{ text: "أسئلة سنوات سابقة (للمادة كلها)", callback_data: `n:${pid}:0` }]);
  rows.push([{ text: "✖ تجاهل الملف", callback_data: `x:${pid}` }]);
  return rows;
}
const courseName = (id) => (COURSE_SEMESTERS[id] || {}).name || id;

async function askCourse(p, env, store, cfg, ctx, list) {
  const pid = rid();
  const kb = courseKeyboard(pid, p, list);
  await store.set("tg/pend/" + pid, JSON.stringify(p));
  return toOwners(env, cfg, `📄 ${p.name}\nلم أعرف المادة. اختر مادته:`, kb, ctx.fetch || fetch);
}

async function publish(p, env, store, cfg, ctx, edit) {
  const f = ctx.fetch || fetch;
  const deps = { store, now: ctx.now };
  let entry;
  try {
    const bytes = await download(env, p.file_id, f);
    const number = p.type === "exam" ? 0 : p.number;
    const title = number > 0 ? (p.title || "Lecture " + number) : "";
    const taken = (await readManifest(deps)).filter((e) => e.courseId === p.courseId && e.number === number && e.type === p.type).map((e) => e.label);
    entry = await saveFileBytes(deps, {
      bytes, courseId: p.courseId, number, type: p.type, title, filename: p.name, who: p.who,
      label: N.uniqueLabel(N.suggestLabel(p.name, p.type), taken)
    });
  } catch (e) {
    const t = `⚠️ لم أستطع رفع «${p.name}» (${(e && e.message) || "خطأ"}). جرّب من صفحة الرفع.`;
    return edit ? tg(env, "editMessageText", { ...edit, text: t }, f) : toOwners(env, cfg, t, null, f);
  }
  await store.set("tg/seen/" + p.uid, JSON.stringify({ id: entry.id, p }));
  if (ctx.waitUntil) ctx.waitUntil(lectureNotice(store, entry).then((msg) => msg && notify(env, msg)).catch(() => null));
  const what = entry.number > 0 ? `المحاضرة ${entry.number}: ${entry.title}` : "أسئلة السنوات السابقة";
  const text = `✅ نُشر «${p.name}»\nالمادة: ${courseName(entry.courseId)}\n${what}`;
  const kb = [[{ text: "↩ تراجع (حذف)", callback_data: `u:${p.uid}` }, { text: "مادة أخرى", callback_data: `m:${p.uid}` }]];
  return edit ? tg(env, "editMessageText", { ...edit, text, reply_markup: { inline_keyboard: kb } }, f) : toOwners(env, cfg, text, kb, f);
}

async function onCallback(q, env, store, cfg, ctx) {
  const f = ctx.fetch || fetch;
  await tg(env, "answerCallbackQuery", { callback_query_id: q.id }, f);
  if (!q.from || !isOwner(cfg, q.from.id) || !q.message) return;
  const edit = { chat_id: q.message.chat.id, message_id: q.message.message_id };
  const [kind, key, val] = String(q.data || "").split(":");
  const say = (text, kb) => tg(env, "editMessageText", { ...edit, text, ...(kb ? { reply_markup: { inline_keyboard: kb } } : {}) }, f);

  if (kind === "u" || kind === "m") { // تراجع عن ملف منشور، أو نقله لمادة أخرى
    const seen = await store.get("tg/seen/" + key, { type: "json" }).catch(() => null);
    if (!seen) return say("هذا الملف لم يعد موجوداً.");
    await deleteEntry({ store, now: ctx.now }, seen.id);
    await store.delete("tg/seen/" + key);
    if (kind === "u") return say(`↩ حُذف «${seen.p.name}» من المنصة.`);
    const p = { ...seen.p, courseId: null };
    const list = await subjectList(env, p.sem);
    const pid = rid();
    const kb = courseKeyboard(pid, p, list);
    await store.set("tg/pend/" + pid, JSON.stringify(p));
    return say(`📄 ${p.name}\nاختر المادة الصحيحة:`, kb);
  }
  const pkey = "tg/pend/" + key;
  const p = await store.get(pkey, { type: "json" }).catch(() => null);
  if (!p) return say("انتهت صلاحية هذا الطلب أو عولج من قبل.");
  if (kind === "x") { await store.delete(pkey); return say(`تم تجاهل «${p.name}».`); }
  if (kind === "c") {
    const id = (p.ids || [])[Number(val)];
    if (!id) return;
    p.courseId = id;
    if (!p.number && p.type !== "exam") {
      await store.set(pkey, JSON.stringify(p));
      return say(`📄 ${p.name}\nالمادة: ${courseName(id)}\nما رقم المحاضرة؟`, numberKeyboard(key));
    }
  } else if (kind === "n") {
    const n = Number(val);
    if (!Number.isInteger(n) || n < 0 || n > 999 || !p.courseId) return;
    if (n === 0) p.type = "exam"; else { p.number = n; p.type = "lecture"; }
  } else return;
  await store.delete(pkey);
  return publish(p, env, store, cfg, ctx, edit);
}

/* ---------- المسارات ---------- */
export async function handleTelegram(req, env, opts = {}) {
  const url = new URL(req.url);
  const path = url.pathname.replace(/\/+$/, "");
  if (!path.startsWith("/api/telegram/")) return null;
  const f = opts.fetch || fetch;
  const ctx = { fetch: f, now: opts.now || Date.now, waitUntil: opts.waitUntil };
  if (!env.TELEGRAM_BOT_TOKEN || !env.LECTURES) return json({ ok: false, error: "not_configured" }, 503);

  if (path === "/api/telegram/hook" && req.method === "POST") {
    const got = req.headers.get("x-telegram-bot-api-secret-token") || "";
    if (!sameText(got, await hookSecret(env.TELEGRAM_BOT_TOKEN))) return json({ ok: false }, 401);
    let update; try { update = await req.json(); } catch { return json({ ok: true }); }
    const job = processUpdate(update, env, ctx).catch((e) => console.error("telegram", e));
    if (opts.waitUntil) opts.waitUntil(job); else await job;
    return json({ ok: true });
  }

  const u = await (opts.currentUser || currentUser)(req, env).catch(() => null);
  if (!u || u.role !== "admin") return json({ ok: false, error: "forbidden" }, 403);
  const store = kvStore(env.LECTURES);
  const cfg = await readCfg(store);
  if (req.method === "GET" && path === "/api/telegram/status") {
    const me = await tg(env, "getMe", {}, f);
    const hook = await tg(env, "getWebhookInfo", {}, f);
    const r = me.ok ? me.result : {};
    const h = hook.ok ? hook.result : {};
    return json({
      ok: true, bot: me.ok ? { username: r.username, name: r.first_name, readsGroups: !!r.can_read_all_group_messages } : null,
      webhook: { active: h.url === url.origin + "/api/telegram/hook", pending: h.pending_update_count || 0, lastError: h.last_error_message || "" },
      owners: cfg.owners.map((o) => ({ id: o.id, name: o.name })), chats: cfg.chats, sem: cfg.sem
    });
  }
  if (req.method !== "POST") return json({ ok: false, error: "not_found" }, 404);
  const o = req.headers.get("origin");
  if (o && o !== url.origin) return json({ ok: false, error: "forbidden" }, 403);
  let b = {}; try { b = await req.json(); } catch { b = {}; }
  if (path === "/api/telegram/setup") {
    const set = await tg(env, "setWebhook", {
      url: url.origin + "/api/telegram/hook", secret_token: await hookSecret(env.TELEGRAM_BOT_TOKEN),
      allowed_updates: ["message", "channel_post", "callback_query"], drop_pending_updates: false
    }, f);
    if (!set.ok) return json({ ok: false, error: "telegram", detail: String(set.description || "") }, 502);
    const me = await tg(env, "getMe", {}, f);
    const code = rid(16);
    await store.set("tg/link", JSON.stringify({ code, exp: ctx.now() + 15 * 60 * 1000 }));
    const user = me.ok ? me.result.username : "";
    return json({ ok: true, username: user, link: user ? `https://t.me/${user}?start=${code}` : "", code });
  }
  if (path === "/api/telegram/remove") {
    if (b.chat !== undefined) cfg.chats = cfg.chats.filter((c) => String(c.id) !== String(b.chat));
    if (b.owner !== undefined) cfg.owners = cfg.owners.filter((x) => String(x.id) !== String(b.owner));
    await saveCfg(store, cfg);
    return json({ ok: true });
  }
  return json({ ok: false, error: "not_found" }, 404);
}
