// node --no-warnings tests/chat_history_check.mjs — سجل الدردشة الأقدم (before)، الجديد بلا فجوات (after/more)، وهرمية الإشراف (can_mod)
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createMockD1 } from "./mock_d1.mjs";
import { handleChat } from "../functions/_lib/chat.js";

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const DB = createMockD1();
DB._db.exec(readFileSync(new URL("../migrations/0013_ai_chat.sql", import.meta.url), "utf8"));
DB._db.exec(readFileSync(new URL("../migrations/0014_avatar.sql", import.meta.url), "utf8"));
DB.applyLoose("0026_msg_edit");
DB._db.exec(readFileSync(new URL("../migrations/0044_msg_sanctions.sql", import.meta.url), "utf8"));
// 1،2 طلاب الكورس 3 · 5 مشرف · 6 ممثل الكورس 3 · 7 ممثل آخر للكورس 3
const roles = { 1: "student", 2: "student", 5: "admin", 6: "rep", 7: "rep" };
for (const id of Object.keys(roles)) DB._db.prepare("INSERT INTO users(id,google_sub,email,name,role,active,created_at) VALUES(?,?,?,?,?,1,1)").run(Number(id), "g" + id, "u" + id + "@mail.test", "عضو " + id, roles[id]);
for (const id of [1, 2, 5, 7]) DB._db.prepare("INSERT INTO user_data(user_id,k,v,t) VALUES(?,?,?,?)").run(id, "ms.sem", "3", 1);
const users = {};
for (const id of Object.keys(roles)) users[id] = { id: Number(id), name: "عضو " + id, role: roles[id], ...(roles[id] === "rep" ? { scope: 3 } : {}) };
let t = 1_700_000_000_000;
const env = { DB, CHAT_ENABLED: "1" };
const call = async (uid, path, body) => {
  const req = new Request("https://m.test" + path, body === undefined ? { method: "GET" } : { method: "POST", headers: { "content-type": "application/json", origin: "https://m.test" }, body: JSON.stringify(body) });
  const res = await handleChat(req, env, { currentUser: async () => users[uid] || null, now: () => t });
  return { s: res.status, j: await res.json() };
};
const S3 = DB._db.prepare("SELECT id FROM chat_rooms WHERE slug='s3'").get().id;
const ins = DB._db.prepare("INSERT INTO chat_messages(room_id,user_id,user_name,body,created_at) VALUES(?,?,?,?,?)");
for (let i = 1; i <= 130; i++) ins.run(S3, i % 2 ? 1 : 2, "عضو", "رسالة " + i, t + i);
const ids = DB._db.prepare("SELECT id FROM chat_messages WHERE room_id=? ORDER BY id").all(S3).map((x) => x.id);
const list = (uid, q = "") => call(uid, "/api/chat/messages?room=" + S3 + q);

// ---- الفتح الأول: آخر 60 بالترتيب + older
let l = await list(1);
ok(l.j.items.length === 60 && l.j.older === true, "الفتح الأول: 60 رسالة وolder=true");
ok(l.j.items[0].id === ids[70] && l.j.items[59].id === ids[129], "آخر 60 بالترتيب التصاعدي");
// ---- before: صفحات 50 حتى البداية
let b = await list(1, "&before=" + l.j.items[0].id);
ok(b.s === 200 && b.j.items.length === 50 && b.j.older === true, "before: 50 أقدم وما زال هناك المزيد");
ok(b.j.items[0].id === ids[20] && b.j.items[49].id === ids[69], "before: الصفحة السابقة مباشرة بلا فجوة");
b = await list(1, "&before=" + b.j.items[0].id);
ok(b.j.items.length === 20 && b.j.older === false && b.j.items[0].id === ids[0], "before: الصفحة الأخيرة تنتهي بأول رسالة وolder=false");
ok((await call(1, "/api/chat/messages?room=" + DB._db.prepare("SELECT id FROM chat_rooms WHERE slug='s2'").get().id + "&before=99999")).s === 403, "before في غرفة كورس آخر 403");
ok(b.j.items.every((x) => !("can_mod" in x) && !("author_role" in x)), "الطالب لا يرى can_mod ولا الدور");
// ---- after: الجديد بلا قفز فوق رسائل
for (let i = 131; i <= 260; i++) ins.run(S3, 2, "عضو", "جديدة " + i, t + i);
const all = DB._db.prepare("SELECT id FROM chat_messages WHERE room_id=? ORDER BY id").all(S3).map((x) => x.id);
let a = await list(1, "&after=" + ids[129]);
ok(a.j.items.length === 100 && a.j.more === true && a.j.items[0].id === all[130], "after: أول 100 جديدة بالترتيب وmore=true");
a = await list(1, "&after=" + a.j.items[99].id);
ok(a.j.items.length === 30 && a.j.more === false && a.j.items[29].id === all[259], "after: الباقي (30) وmore=false — لا رسالة ضائعة");

// ---- can_mod والهرمية
const adminMsg = all[259] + 1;
ins.run(S3, 5, "مشرف", "من المشرف", t + 999); ins.run(S3, 7, "ممثل", "من ممثل آخر", t + 1000);
const repMsg = adminMsg + 1;
l = await list(6, "&after=" + all[259]);
const byId = Object.fromEntries(l.j.items.map((x) => [x.id, x]));
ok(byId[adminMsg].can_mod === false && byId[repMsg].can_mod === false, "الممثل: can_mod=false لرسالة المشرف وممثل آخر");
l = await list(6, "&before=" + all[2]);
ok(l.j.items.every((x) => x.can_mod === true), "الممثل: can_mod=true لرسائل الطلاب");
l = await list(5, "&after=" + all[259]);
ok(l.j.items.find((x) => x.id === repMsg).can_mod === true && !("can_mod" in l.j.items.find((x) => x.id === adminMsg)), "المشرف: يدير الممثل، ورسالته هو بلا can_mod");
ok((await call(6, "/api/chat/delete", { message_id: adminMsg })).s === 403, "الممثل لا يحذف رسالة المشرف");
ok((await call(6, "/api/chat/delete", { message_id: repMsg })).s === 403, "ولا رسالة ممثل آخر");
ok((await call(6, "/api/chat/mute", { user_id: 5, minutes: 10 })).s === 403, "الممثل لا يكتم المشرف (ولو كان كورسه 3)");
ok((await call(6, "/api/chat/mute", { user_id: 7, minutes: 10 })).s === 403, "ولا ممثلاً آخر");
ok((await call(6, "/api/chat/mute", { user_id: 1, minutes: 10 })).s === 200, "ويكتم طالب كورسه");
ok((await call(6, "/api/chat/delete", { message_id: all[0] })).s === 200, "ويحذف رسالة طالب");
ok((await call(5, "/api/chat/delete", { message_id: repMsg })).s === 200, "المشرف يحذف رسالة الممثل");
// صاحب الرسالة: الطالب خلال 15 دقيقة فقط، والمشرف رسالته دائماً
t += 20 * 60000;
ok((await call(2, "/api/chat/delete", { message_id: all[1] })).s === 403, "الطالب لا يحذف رسالته القديمة");
ok((await call(5, "/api/chat/delete", { message_id: adminMsg })).s === 200, "المشرف يحذف رسالته القديمة");
// ---- البلاغ على رسالة محذوفة
ok((await call(2, "/api/chat/report", { message_id: all[0], reason: "سبب" })).s === 404, "لا بلاغ على رسالة محذوفة");
ok((await call(2, "/api/chat/report", { message_id: all[2], reason: "سبب" })).s === 200, "البلاغ العادي يعمل");

// ---- عدد الأعضاء تحت اسم الغرفة: طلاب الكورس النشطون (1،2،5،7 اختاروا الكورس 3)
const rooms = await call(1, "/api/chat/rooms");
ok(rooms.j.items.length === 1 && rooms.j.items[0].members === 4, "rooms: members = عدد من اختاروا الكورس");
ok(!JSON.stringify(rooms.j).includes("@mail.test"), "rooms بلا بريد");

console.log("CHAT HISTORY OK: " + n + " checks");
