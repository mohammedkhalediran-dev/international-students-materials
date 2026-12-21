// node --no-warnings tests/msg_edit_reply_check.mjs — الرد في الرسائل الخاصة، وتعديل الرسائل في الدردشة والخاص (0025)
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createMockD1 } from "./mock_d1.mjs";
import { handleDm } from "../functions/_lib/dm.js";
import { handleChat } from "../functions/_lib/chat.js";

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const DB = createMockD1();
for (const f of ["0013_ai_chat", "0014_avatar", "0015_dm"]) DB._db.exec(readFileSync(new URL(`../migrations/${f}.sql`, import.meta.url), "utf8"));
DB.applyLoose("0025_msg_edit");
for (const [id, role] of [[1, "student"], [2, "student"], [3, "student"]]) {
  DB._db.prepare("INSERT INTO users(id,google_sub,email,name,role,active,created_at) VALUES(?,?,?,?,?,1,1)").run(id, "g" + id, `s${id}@mail.test`, "طالب رقم " + id, role);
  DB._db.prepare("INSERT INTO user_data(user_id,k,v,t) VALUES(?,?,?,?)").run(id, "ms.sem", "3", 1);
}
const users = { 1: { id: 1, name: "طالب رقم 1", role: "student" }, 2: { id: 2, name: "طالب رقم 2", role: "student" }, 3: { id: 3, name: "طالب رقم 3", role: "student" } };
let t = 1_700_000_000_000;
const env = { DB, CHAT_ENABLED: "1" };
const mk = (h) => async (uid, path, body) => {
  const req = new Request("https://m.test" + path, body === undefined ? { method: "GET" } : { method: "POST", headers: { "content-type": "application/json", origin: "https://m.test" }, body: JSON.stringify(body) });
  const res = await h(req, env, { currentUser: async () => users[uid] || null, now: () => t });
  return { s: res.status, j: await res.json() };
};
const dm = mk(handleDm), chat = mk(handleChat);

// ===== الرسائل الخاصة: الرد =====
t += 5000; const a = (await dm(1, "/api/dm/send", { peer: 2, body: "سؤال عن التشريح\nسطر ثانٍ" })).j.item;
t += 5000; const r = await dm(2, "/api/dm/send", { peer: 1, body: "الجواب", reply_to: a.id });
ok(r.s === 201 && r.j.item.body.startsWith("[[re]]"), "الرد يُخزَّن بسطر [[re]] في أوله");
const re = JSON.parse(r.j.item.body.slice(6, r.j.item.body.indexOf("\n")));
ok(re.id === a.id && re.n === "طالب رقم" && re.t === "سؤال عن التشريح سطر ثانٍ", "الاقتباس: رقم الرسالة واسم مختصر ونص على سطر واحد");
ok(r.j.item.body.endsWith("\nالجواب"), "نص الرد بعد سطر الاقتباس");
let th = (await dm(1, "/api/dm/threads")).j.items[0];
ok(th.last.body === "الجواب", "معاينة القائمة بلا سطر الاقتباس");
t += 5000; const x = (await dm(1, "/api/dm/send", { peer: 3, body: "محادثة أخرى" })).j.item;
t += 5000;
ok((await dm(2, "/api/dm/send", { peer: 1, body: "رد", reply_to: x.id })).s === 400, "لا رد على رسالة من محادثة أخرى");
ok((await dm(2, "/api/dm/send", { peer: 1, body: "رد", reply_to: 999 })).s === 400, "لا رد على رسالة غير موجودة");
t += 5000; await dm(1, "/api/dm/delete", { message_id: a.id });
t += 5000;
ok((await dm(2, "/api/dm/send", { peer: 1, body: "رد", reply_to: a.id })).s === 400, "لا رد على رسالة محذوفة");

// ===== الرسائل الخاصة: التعديل =====
const since0 = t;
t += 5000;
let e = await dm(2, "/api/dm/edit", { message_id: r.j.item.id, body: "الجواب المصحح" });
ok(e.s === 200 && e.j.item.edited_at === t && e.j.item.body.startsWith("[[re]]") && e.j.item.body.endsWith("\nالجواب المصحح"), "التعديل يبقي سطر الاقتباس ويغيّر النص");
ok((await dm(1, "/api/dm/edit", { message_id: r.j.item.id, body: "ليس لي" })).s === 403, "لا يعدّل رسالة غيره");
ok((await dm(2, "/api/dm/edit", { message_id: r.j.item.id, body: "  " })).s === 400, "لا تعديل إلى نص فارغ");
let ms = (await dm(1, "/api/dm/messages?peer=2&after=" + r.j.item.id + "&since=" + since0)).j;
ok(ms.edited.length === 1 && ms.edited[0].id === r.j.item.id && ms.edited[0].body.endsWith("المصحح"), "messages تعيد المعدَّلة منذ since");
ms = (await dm(1, "/api/dm/messages?peer=2")).j;
ok(ms.items.find((m) => m.id === r.j.item.id).edited_at === t, "الرسالة المعدَّلة تحمل edited_at");
th = (await dm(2, "/api/dm/threads")).j.items.find((it) => it.peer.id === 1);
ok(th.last.body === "الجواب المصحح", "تعديل آخر رسالة يحدّث معاينة القائمة");
t += 49 * 3600000;
ok((await dm(2, "/api/dm/edit", { message_id: r.j.item.id, body: "متأخر" })).s === 403, "لا تعديل بعد 48 ساعة");
ok(!JSON.stringify(ms).includes("@mail.test"), "بلا بريد");

// ===== الدردشة: التعديل =====
const S3 = DB._db.prepare("SELECT id FROM chat_rooms WHERE slug='s3'").get().id;
t += 5000; const c1 = (await chat(1, "/api/chat/send", { room: S3, body: "مرحبا" })).j.item;
t += 5000; const c2 = (await chat(2, "/api/chat/send", { room: S3, body: "اهلا", reply_to: c1.id })).j.item;
const s1 = t;
t += 5000;
e = await chat(2, "/api/chat/edit", { message_id: c2.id, body: "أهلاً وسهلاً" });
ok(e.s === 200 && e.j.item.body.startsWith("[[re]]") && e.j.item.body.endsWith("\nأهلاً وسهلاً"), "الدردشة: التعديل يبقي سطر الرد");
ok((await chat(1, "/api/chat/edit", { message_id: c2.id, body: "ليس لي" })).s === 403, "الدردشة: لا يعدّل رسالة غيره");
let cm = (await chat(1, "/api/chat/messages?room=" + S3 + "&after=" + c2.id + "&since=" + s1)).j;
ok(cm.edited.length === 1 && cm.edited[0].id === c2.id, "الدردشة: edited منذ since");
cm = (await chat(1, "/api/chat/messages?room=" + S3)).j;
ok(cm.items.find((m) => m.id === c2.id).edited_at === t && !("edited_at" in cm.items.find((m) => m.id === c1.id)), "الدردشة: edited_at للمعدَّلة فقط");
const rooms = (await chat(1, "/api/chat/rooms")).j;
ok(rooms.items[0].members === 3, "rooms: عدد الأعضاء");
t += 49 * 3600000;
ok((await chat(2, "/api/chat/edit", { message_id: c2.id, body: "متأخر" })).s === 403, "الدردشة: لا تعديل بعد 48 ساعة");

console.log("EDIT+REPLY OK: " + n + " checks");
