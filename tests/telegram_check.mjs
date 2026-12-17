// node --no-warnings tests/telegram_check.mjs — بوت تلغرام بتلغرام وKV وهميين: الربط، المتابعة، النشر التلقائي، السؤال عند الغموض، التراجع.
import { handleTelegram, hookSecret, matchCourse } from "../functions/_lib/telegram.js";
import { readManifest } from "../netlify/lib/core.mjs";
import { kvStore } from "../functions/_lib/kvstore.js";

let passes = 0; const fails = [];
const chk = (c, m) => { if (c) passes++; else { fails.push(m); console.log("FAIL", m); } };

function fakeKV() {
  const m = new Map();
  const out = (r, type) => {
    if (!r) return null; const v = r.value;
    if (type === "json") return JSON.parse(typeof v === "string" ? v : new TextDecoder().decode(v));
    if (type === "arrayBuffer") return typeof v === "string" ? new TextEncoder().encode(v).buffer : v.slice(0);
    if (type === "stream") return { cancel: async () => {} };
    return typeof v === "string" ? v : new TextDecoder().decode(v);
  };
  return {
    async get(k, t = "text") { return out(m.get(k), t); },
    async getWithMetadata(k, t = "text") { const r = m.get(k); return { value: out(r, t), metadata: r ? r.metadata : null }; },
    async put(k, v, o = {}) { m.set(k, { value: v instanceof Uint8Array ? v.buffer.slice(0) : v, metadata: o.metadata || null }); },
    async delete(k) { m.delete(k); }, map: m
  };
}
const TOKEN = "123:test-token";
const sent = []; const files = {};
const pdf = (n) => { const b = new Uint8Array(n); b.set(new TextEncoder().encode("%PDF-1.4")); return b; };
async function fakeFetch(url, init = {}) {
  const u = String(url);
  if (u.includes("/file/bot")) { const id = u.split("/").pop(); return new Response(files[id]); }
  const method = u.split("/").pop(); const body = init.body ? JSON.parse(init.body) : {};
  sent.push({ method, body });
  const r = { getMe: { username: "medixa_test_bot", first_name: "Medixa", can_read_all_group_messages: true },
    getFile: { file_path: body.file_id }, setWebhook: true, getWebhookInfo: { url: "https://x.test/api/telegram/hook" } }[method];
  return new Response(JSON.stringify({ ok: true, result: r === undefined ? { message_id: 1 } : r }));
}
const kv = fakeKV();
const env = { TELEGRAM_BOT_TOKEN: TOKEN, LECTURES: kv };
const admin = async () => ({ id: 1, role: "admin" });
const student = async () => ({ id: 2, role: "student" });
const later = [];
const opts = (cu = admin) => ({ fetch: fakeFetch, currentUser: cu, waitUntil: (p) => later.push(p) });
const secret = await hookSecret(TOKEN);
const hook = async (update, s = secret) => {
  const r = await handleTelegram(new Request("https://x.test/api/telegram/hook", { method: "POST", headers: { "x-telegram-bot-api-secret-token": s, "content-type": "application/json" }, body: JSON.stringify(update) }), env, opts());
  await Promise.all(later.splice(0)); return r;
};
const last = (method) => [...sent].reverse().find((x) => x.method === method);
const store = kvStore(kv);

// المطابقة
const cands = [{ id: "anatomy-respiratory", names: ["Respiratory anatomy", "تشريح الجهاز التنفسي"] }, { id: "physiology-respiratory", names: ["Respiratory physiology"] }, { id: "biochemistry-hormones", names: ["Biochemistry of hormones", "Dr. Sajjadi"] }];
chk(matchCourse("Lecture 3 respiratory physiology.pdf", cands).id === "physiology-respiratory", "match physiology");
chk(matchCourse("Hormone basic overview", cands).id === "biochemistry-hormones", "match hormones by stem");
chk(matchCourse("respiratory lecture 2", cands).id === null, "ambiguous → null");
chk(matchCourse("lec 5 dr sajjadi", cands).id === "biochemistry-hormones", "match by professor");

// الحماية
chk((await hook({}, "wrong")).status === 401, "bad secret 401");
chk((await handleTelegram(new Request("https://x.test/api/telegram/status"), env, opts(student))).status === 403, "status needs admin");
chk((await handleTelegram(new Request("https://x.test/api/telegram/setup", { method: "POST", headers: { origin: "https://evil.test" } }), env, opts())).status === 403, "setup cross-origin 403");
chk((await handleTelegram(new Request("https://x.test/api/telegram/status"), { LECTURES: kv }, opts())).status === 503, "no token 503");
chk(await handleTelegram(new Request("https://x.test/api/other"), env, opts()) === null, "other paths null");

// التفعيل والربط
const setup = await (await handleTelegram(new Request("https://x.test/api/telegram/setup", { method: "POST", headers: { origin: "https://x.test" } }), env, opts())).json();
chk(setup.ok && setup.link.startsWith("https://t.me/medixa_test_bot?start="), "setup link");
chk(last("setWebhook").body.secret_token === secret && last("setWebhook").body.url === "https://x.test/api/telegram/hook", "webhook set with secret");
await hook({ message: { message_id: 1, chat: { id: 50, type: "private" }, from: { id: 50, first_name: "Stranger" }, text: "/start wrongcode" } });
chk((await store.get("tg/config", { type: "json" }) || { owners: [] }).owners.length === 0, "wrong code not linked");
await hook({ message: { message_id: 2, chat: { id: 7, type: "private" }, from: { id: 7, first_name: "Mohammed" }, text: "/start " + setup.code } });
let cfg = await store.get("tg/config", { type: "json" });
chk(cfg.owners.length === 1 && cfg.owners[0].id === 7, "owner linked");
chk(!(await store.get("tg/link")), "link code consumed");

// مجموعة غير متابعة: يُتجاهل الملف
files.f1 = pdf(3000);
await hook({ message: { message_id: 3, chat: { id: -100, type: "supergroup", title: "Class" }, from: { id: 9, first_name: "Ali" }, document: { file_id: "f1", file_unique_id: "u1", file_name: "Lecture 3 respiratory physiology.pdf", mime_type: "application/pdf", file_size: 3000 } } });
chk((await readManifest({ store })).length === 0, "unwatched group ignored");
// غير المالك لا يستطيع /watch
await hook({ message: { message_id: 4, chat: { id: -100, type: "supergroup", title: "Class" }, from: { id: 9 }, text: "/watch 3" } });
chk((await store.get("tg/config", { type: "json" })).chats.length === 0, "non-owner cannot watch");
await hook({ message: { message_id: 5, chat: { id: -100, type: "supergroup", title: "Class" }, from: { id: 7 }, text: "/watch@medixa_test_bot 3" } });
cfg = await store.get("tg/config", { type: "json" });
chk(cfg.chats.length === 1 && cfg.chats[0].sem === 3, "owner watches group");

// نشر تلقائي
await hook({ message: { message_id: 6, chat: { id: -100, type: "supergroup", title: "Class" }, from: { id: 9, first_name: "Ali" }, document: { file_id: "f1", file_unique_id: "u1", file_name: "Lecture 3 respiratory physiology.pdf", mime_type: "application/pdf", file_size: 3000 } } });
let man = await readManifest({ store });
chk(man.length === 1 && man[0].courseId === "physiology-respiratory" && man[0].number === 3 && man[0].type === "lecture", "auto published: " + JSON.stringify(man[0] || {}));
chk(man[0] && man[0].by === "Telegram: Ali" && man[0].size === 3000, "by + size");
const pub = last("sendMessage");
chk(pub.body.chat_id === 7 && /نُشر/.test(pub.body.text) && pub.body.reply_markup.inline_keyboard[0][0].callback_data === "u:u1", "owner told with undo");
// مكرر
await hook({ message: { message_id: 7, chat: { id: -100, type: "supergroup", title: "Class" }, from: { id: 9 }, document: { file_id: "f1", file_unique_id: "u1", file_name: "x.pdf", mime_type: "application/pdf", file_size: 3000 } } });
chk((await readManifest({ store })).length === 1, "duplicate ignored");
// كبير
await hook({ message: { message_id: 8, chat: { id: -100, type: "supergroup", title: "Class" }, from: { id: 9 }, document: { file_id: "big", file_unique_id: "ub", file_name: "big.pdf", mime_type: "application/pdf", file_size: 25 * 1048576 } } });
chk(/20 ميغا/.test(last("sendMessage").body.text), "too big reported");
// ليس PDF في المجموعة: صمت
const before = sent.length;
await hook({ message: { message_id: 9, chat: { id: -100, type: "supergroup" }, from: { id: 9 }, document: { file_id: "d", file_unique_id: "ud", file_name: "a.docx", mime_type: "application/msword" } } });
chk(sent.length === before, "non-pdf silent in group");

// غامض: يسأل عن المادة ثم الرقم
files.f2 = pdf(5000);
await hook({ message: { message_id: 10, chat: { id: 7, type: "private" }, from: { id: 7 }, document: { file_id: "f2", file_unique_id: "u2", file_name: "notes.pdf", mime_type: "application/pdf", file_size: 5000 } } });
const ask = last("sendMessage");
chk(/اختر مادته/.test(ask.body.text) && ask.body.reply_markup.inline_keyboard.length > 3, "asks for course");
const cb = ask.body.reply_markup.inline_keyboard[0][0].callback_data;
await hook({ callback_query: { id: "q1", from: { id: 9 }, data: cb, message: { message_id: 99, chat: { id: 7 } } } });
chk((await readManifest({ store })).length === 1, "non-owner callback ignored");
await hook({ callback_query: { id: "q2", from: { id: 7 }, data: cb, message: { message_id: 99, chat: { id: 7 } } } });
const askN = last("editMessageText");
chk(/رقم المحاضرة/.test(askN.body.text), "asks number");
const nBtn = askN.body.reply_markup.inline_keyboard[1][1].callback_data; // 8
await hook({ callback_query: { id: "q3", from: { id: 7 }, data: nBtn, message: { message_id: 99, chat: { id: 7 } } } });
man = await readManifest({ store });
chk(man.length === 2 && man[1].number === 8 && man[1].title === "Lecture 8", "published after answers: " + JSON.stringify(man[1] || {}));
chk(/نُشر/.test(last("editMessageText").body.text), "edit shows published");

// تراجع
await hook({ callback_query: { id: "q4", from: { id: 7 }, data: "u:u1", message: { message_id: 98, chat: { id: 7 } } } });
man = await readManifest({ store });
chk(man.length === 1 && man[0].number === 8, "undo removed entry");
chk(![...kv.map.keys()].some((k) => k.startsWith("chunks/") && !k.includes(man[0].id)), "undo removed chunks");
// نقل إلى مادة أخرى
await hook({ callback_query: { id: "q5", from: { id: 7 }, data: "m:u2", message: { message_id: 97, chat: { id: 7 } } } });
chk((await readManifest({ store })).length === 0 && /المادة الصحيحة/.test(last("editMessageText").body.text), "move asks course again");

// الحالة والحذف
const st = await (await handleTelegram(new Request("https://x.test/api/telegram/status"), env, opts())).json();
chk(st.ok && st.bot.username === "medixa_test_bot" && st.webhook.active && st.owners.length === 1 && st.chats.length === 1, "status");
await handleTelegram(new Request("https://x.test/api/telegram/remove", { method: "POST", headers: { origin: "https://x.test", "content-type": "application/json" }, body: JSON.stringify({ chat: -100 }) }), env, opts());
chk((await store.get("tg/config", { type: "json" })).chats.length === 0, "chat removed");

console.log(fails.length ? `${fails.length} FAILED, ${passes} passed` : `telegram_check: ${passes} OK`);
process.exit(fails.length ? 1 : 0);
