// node --no-warnings tests/messenger_check.mjs — التحديث الفوري، التفاعلات، الصور، التثبيت، والعزل (0029)
import assert from "node:assert/strict";
import { createMockD1 } from "./mock_d1.mjs";
import { handleDm } from "../functions/_lib/dm.js";
import { handleChat } from "../functions/_lib/chat.js";
import { handleMsg } from "../functions/_lib/msg.js";
import { handleMsgx } from "../functions/_lib/msgx.js";
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const DB = createMockD1();
for (const f of ["0012_activity", "0013_ai_chat", "0014_avatar", "0015_dm", "0026_msg_edit", "0029_messenger"]) DB.applyLoose(f);
const users = {}; // 1،2 كورس ثالث؛ 3 كورس ثانٍ؛ 4 مشرف؛ 5 ممثل الثالث
for (const [id, role, sem, scope] of [[1, "student", 3], [2, "student", 3], [3, "student", 2], [4, "admin", 3], [5, "rep", 3, 3]]) {
  DB._db.prepare("INSERT INTO users(id,google_sub,email,name,role,active,created_at) VALUES(?,?,?,?,?,1,1)").run(id, "g" + id, `s${id}@m.t`, "اسم" + id, role);
  DB._db.prepare("INSERT INTO user_data(user_id,k,v,t) VALUES(?,?,?,1)").run(id, "ms.sem", String(sem));
  users[id] = { id, name: "اسم" + id, role, scope };
}
const room = DB._db.prepare("SELECT id FROM chat_rooms WHERE slug='s3'").get().id;
let t = 1_800_000_000_000, onSleep = null;
const env = { DB };
const call = async (h, uid, path, body, raw) => {
  const init = body === undefined ? { method: "GET" } : { method: "POST", headers: { origin: "https://m.test" }, body: raw ? body : JSON.stringify(body) };
  const r = await h(new Request("https://m.test/api/" + path, init), env, { currentUser: async () => users[uid] || null, now: () => t, sleep: async (ms) => { t += ms; if (onSleep) await onSleep(); } });
  return { s: r.status, r, j: (r.headers.get("content-type") || "").includes("json") ? await r.json() : null };
};
const dm = (u, p, b) => { t += 2000; return call(handleDm, u, "dm/" + p, b); }, chat = (u, p, b) => { t += 2000; return call(handleChat, u, "chat/" + p, b); };
const msg = (u, p, b) => call(handleMsg, u, "msg/" + p, b), mx = (u, p, b, raw) => { t += 1000; return call(handleMsgx, u, "msgx/" + p, b, raw); };

// ===== التحديث الفوري =====
ok((await msg(9, "wait?peer=1")).s === 401, "بلا دخول 401");
ok((await msg(3, "wait?room=" + room)).s === 403, "كورس آخر لا ينتظر على هذه الغرفة");
ok((await msg(3, "typing", { room })).s === 403, "ولا يظهر أنه يكتب فيها");
let w = (await msg(2, "wait?peer=1")).j;
let slept = 0; onSleep = async () => { slept++; };
let w2 = (await msg(2, `wait?peer=1&v=${w.v}&inbox=${w.inbox}&ty=`)).j;
ok(w2.v === w.v && slept >= 10 && slept <= 20, "بلا تغيير ينتظر حتى المهلة ثم يعود");
slept = 0; let sent; onSleep = async () => { if (++slept === 3) sent = (await dm(1, "send", { peer: 2, body: "مرحبا" })).j.item; };
w2 = (await msg(2, `wait?peer=1&v=${w.v}&inbox=${w.inbox}&ty=`)).j;
ok(w2.v > w.v && w2.inbox > w.inbox && slept === 3, "رسالة جديدة توقظ المستلم فوراً (المحادثة والقائمة)");
onSleep = null;
const s1 = (await msg(1, "wait?peer=2")).j;
await dm(2, "read", { peer: 1 });
ok((await msg(1, "wait?peer=2")).j.v > s1.v, "قراءة الطرف توقظ المرسل (✓✓)");
await msg(1, "typing", { peer: 2 });
w = (await msg(2, "wait?peer=1")).j;
ok(w.typing[0] === "اسم1" && w.typers[0] === 1, "«يكتب الآن» يصل للطرف");
ok(!(await msg(3, "wait?peer=1")).j.typing.length, "ولا يصل لطرف ثالث");
await dm(1, "send", { peer: 2, body: "تمام" });
ok(!(await msg(2, "wait?peer=1")).j.typing.length, "ويختفي عند الإرسال");
await msg(1, "typing", { peer: 2 }); t += 8000;
ok(!(await msg(2, "wait?peer=1")).j.typing.length, "وينتهي وحده بعد 7 ثوانٍ");
DB._db.prepare("INSERT INTO user_activity(user_id,day,site_s,study_s,last_at) VALUES(1,?,60,0,?)").run(new Date(t).toISOString().slice(0, 10), t - 60000);
ok((await msg(2, "wait?peer=1")).j.online === true, "متصل الآن");
await dm(1, "block", { peer: 2 }); await msg(1, "typing", { peer: 2 });
w = (await msg(2, "wait?peer=1")).j;
ok(!w.typing.length && w.online === undefined, "المحظور لا يرى كتابة ولا حضوراً");
await dm(1, "unblock", { peer: 2 });

// ===== التفاعلات =====
const c1 = (await chat(1, "send", { room, body: "سؤال" })).j.item;
ok((await mx(3, "react", { kind: "room", id: c1.id, emoji: "👍" })).s === 404, "كورس آخر لا يتفاعل");
ok((await mx(3, "react", { kind: "dm", id: sent.id, emoji: "👍" })).s === 404, "طرف ثالث لا يتفاعل مع رسالة خاصة");
ok((await mx(2, "react", { kind: "room", id: c1.id, emoji: "<b>" })).s === 400, "إيموجي خارج القائمة مرفوض");
await mx(2, "react", { kind: "room", id: c1.id, emoji: "👍" }); await mx(4, "react", { kind: "room", id: c1.id, emoji: "👍" });
let ms = (await chat(2, "messages?room=" + room)).j;
ok(JSON.stringify(ms.rx[c1.id]) === JSON.stringify([["👍", 2, 1]]), "العدد وعلامة تفاعلي");
let r = await mx(2, "react", { kind: "room", id: c1.id, emoji: "🔥" });
ok(JSON.stringify(r.j.rx) === JSON.stringify([["👍", 1, 0], ["🔥", 1, 1]]), "تغيير التفاعل يستبدل السابق");
r = await mx(2, "react", { kind: "room", id: c1.id, emoji: "🔥" });
ok(JSON.stringify(r.j.rx) === JSON.stringify([["👍", 1, 0]]), "الضغط ثانية يزيله");
await mx(2, "react", { kind: "dm", id: sent.id, emoji: "❤️" });
ok((await dm(1, "messages?peer=2")).j.rx[sent.id][0][0] === "❤️", "تفاعل الخاص يصل للطرف");
if (sent.id === c1.id) ok(!(await chat(1, "messages?room=" + room)).j.rx[c1.id].some((x) => x[0] === "❤️"), "لا خلط بين رقم رسالة خاصة ورقم رسالة غرفة");

// ===== الصور =====
const jpg = new Uint8Array(2000); jpg.set([0xff, 0xd8, 0xff, 0xe0]);
ok((await mx(1, "photo?w=10&h=10", new TextEncoder().encode("<svg onload=alert(1)>".padEnd(100)), true)).s === 400, "غير الصور مرفوض (بالمحتوى لا بالاسم)");
ok((await mx(1, "photo?w=1&h=1", new Uint8Array(600 * 1024), true)).s === 413, "الكبيرة مرفوضة");
const ph = (await mx(1, "photo?w=800&h=600", jpg, true)).j;
ok(/^[0-9a-f]{32}$/.test(ph.id), "رُفعت");
ok((await mx(2, "photo/" + ph.id)).s === 404, "قبل الإرسال لا يراها غير صاحبها");
ok((await dm(2, "send", { peer: 1, photo: ph.id })).s === 400, "لا أحد يرسل صورة غيره");
const pm = (await dm(1, "send", { peer: 2, body: "تعليق", photo: ph.id, reply_to: sent.id })).j.item;
ok(pm.body.startsWith("[[re]]") && pm.body.includes("\n[[img]]{\"id\":\"" + ph.id) && pm.body.endsWith("\nتعليق"), "الرد ثم الصورة ثم النص");
const got = await mx(2, "photo/" + ph.id);
ok(got.s === 200 && got.r.headers.get("content-type") === "image/jpeg" && (await got.r.arrayBuffer()).byteLength === 2000, "الطرف يرى الصورة كما هي");
ok((await mx(3, "photo/" + ph.id)).s === 404 && (await mx(4, "photo/" + ph.id)).s === 404, "لا طرف ثالث ولا المشرف");
ok((await dm(2, "threads")).j.items[0].last.body === "📷 تعليق", "معاينة القائمة");
ok((await dm(1, "send", { peer: 2, photo: ph.id })).s === 400, "الصورة تُرسل مرة واحدة");
ok((await dm(1, "send", { peer: 2, body: "[[img]]{}" })).s === 400 && (await chat(1, "send", { room, body: "[[img]]{}" })).s === 400, "لا تزوير لسطر الصورة");
await dm(1, "edit", { message_id: pm.id, body: "تعليق جديد" });
ok((await dm(2, "messages?peer=1")).j.items.at(-1).body.includes(ph.id), "التعديل يُبقي الصورة");
await dm(2, "report", { message_id: pm.id, reason: "سيئة" });
ok((await mx(4, "photo/" + ph.id)).s === 200, "المشرف يراها بعد البلاغ فقط");
await dm(1, "delete", { message_id: pm.id });
ok((await mx(4, "photo/" + ph.id)).s === 200, "دليل البلاغ يبقى بعد الحذف");
ok((await dm(2, "threads")).j.items[0].last.body === "تمام", "حذف آخر رسالة يعيد السابقة إلى المعاينة");
const p2 = (await mx(1, "photo?w=8&h=6", jpg, true)).j;
const cm = (await chat(1, "send", { room, photo: p2.id })).j.item;
ok(cm.body === `[[img]]{"id":"${p2.id}","w":8,"h":6}`, "صورة بلا نص في الغرفة");
ok((await mx(2, "photo/" + p2.id)).s === 200 && (await mx(3, "photo/" + p2.id)).s === 404, "صورة الغرفة لأعضاء الكورس فقط");
const rp = (await chat(2, "send", { room, body: "جميل", reply_to: cm.id })).j.item;
ok(rp.body.includes('"t":"📷 صورة"'), "اقتباس الصورة");
await chat(1, "delete", { message_id: cm.id });
ok((await mx(1, "photo/" + p2.id)).s === 404 && !DB._db.prepare("SELECT COUNT(*) n FROM msg_media_chunks WHERE media_id=?").get(p2.id).n, "حذف الرسالة يحذف الصورة من التخزين");
for (let i = 0; i < 28; i++) await mx(1, "photo?w=1&h=1", jpg, true);
ok((await mx(1, "photo?w=1&h=1", jpg, true)).s === 429 || (await mx(1, "photo?w=1&h=1", jpg, true)).s === 429, "حد يومي");
t += 2 * 3600000; await mx(2, "photo?w=1&h=1", jpg, true);
ok(DB._db.prepare("SELECT COUNT(*) n FROM msg_media WHERE scope_kind IS NULL").get().n === 1, "غير المرسلة تُحذف بعد ساعة");

// ===== التثبيت =====
ok((await mx(1, "pin", { kind: "room", id: c1.id, on: true })).s === 403, "الطالب لا يثبّت في الغرفة");
ok((await mx(5, "pin", { kind: "room", id: c1.id, on: true })).s === 200, "ممثل الكورس يثبّت");
ok((await chat(1, "messages?room=" + room)).j.pin.t === "سؤال", "المثبتة تظهر للجميع");
await mx(4, "pin", { kind: "room", id: rp.id, on: true });
ok((await chat(1, "messages?room=" + room)).j.pin.id === rp.id && DB._db.prepare("SELECT COUNT(*) n FROM msg_pins").get().n === 1, "مثبتة واحدة");
await chat(4, "delete", { message_id: rp.id });
ok((await chat(1, "messages?room=" + room)).j.pin === null, "حذف المثبتة يزيل الشريط");
ok((await mx(2, "pin", { kind: "dm", id: sent.id, on: true })).s === 200 && (await dm(1, "messages?peer=2")).j.pin.id === sent.id, "الطرفان يثبّتان في الخاص");
ok((await mx(3, "pin", { kind: "dm", id: sent.id, on: true })).s === 404, "لا طرف ثالث");

// ===== الأقدم في الخاص =====
for (let i = 0; i < 70; i++) DB._db.prepare("INSERT INTO dm_messages(a_id,b_id,sender_id,body,created_at) VALUES(1,2,1,?,?)").run("م" + i, t + i);
const top = (await dm(2, "messages?peer=1")).j;
ok(top.items.length === 60 && top.older === true, "آخر 60 مع إشارة وجود أقدم");
const old = (await dm(2, "messages?peer=1&before=" + top.items[0].id)).j;
ok(old.items.at(-1).id < top.items[0].id && old.older === false && old.rx[sent.id], "الأقدم مع تفاعلاته");

// ===== قاعدة لم يُطبَّق عليها المخطط =====
const D2 = createMockD1(); for (const f of ["0013_ai_chat", "0014_avatar", "0015_dm", "0026_msg_edit"]) D2.applyLoose(f);
for (const id of [1, 2]) D2._db.prepare("INSERT INTO users(id,google_sub,email,name,role,active,created_at) VALUES(?,?,?,?,'student',1,1)").run(id, "g" + id, `s${id}@m.t`, "اسم" + id);
env.DB = D2;
ok((await dm(1, "send", { peer: 2, body: "أ" })).s === 201 && (await dm(2, "messages?peer=1")).j.items.length === 1, "الدردشة تعمل بلا الجداول الجديدة");
console.log("MESSENGER OK: " + n + " checks");
