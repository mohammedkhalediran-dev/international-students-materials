// node --no-warnings tests/chat_reads_check.mjs — إيصالات القراءة في دردشة الكورس (✓ أُرسلت · ✓✓ قرأها غيري)
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createMockD1 } from "./mock_d1.mjs";
import { handleChat } from "../functions/_lib/chat.js";

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const DB = createMockD1();
DB._db.exec(readFileSync(new URL("../migrations/0013_ai_chat.sql", import.meta.url), "utf8"));
DB._db.exec(readFileSync(new URL("../migrations/0014_avatar.sql", import.meta.url), "utf8"));
DB.applyLoose("0025_msg_edit");
const roles = { 1: "student", 2: "student", 3: "student", 4: "student", 5: "admin", 6: "rep" };
for (const id of [1, 2, 3, 4, 5, 6]) DB._db.prepare("INSERT INTO users(id,google_sub,email,name,role,active,created_at) VALUES(?,?,?,?,?,1,1)").run(id, "g" + id, "secret" + id + "@mail.test", "طالب رقم " + id + " كامل", roles[id]);
const sem = { 1: 3, 2: 3, 3: 3, 4: 2, 5: null, 6: 3 };
for (const id of [1, 2, 3, 4]) DB._db.prepare("INSERT INTO user_data(user_id,k,v,t) VALUES(?,?,?,?)").run(id, "ms.sem", String(sem[id]), 1);
DB._db.prepare("INSERT INTO user_avatars(user_id,avatar,display_name,updated_at) VALUES(?,?,?,?)").run(2, "AAAA", "الاسم الظاهر", 77);
const users = {};
for (const id of [1, 2, 3, 4, 5, 6]) users[id] = { id, name: "طالب رقم " + id + " كامل", role: roles[id], ...(id === 6 ? { scope: 3 } : {}) };
let t = 1_700_000_000_000;
const env = { DB, CHAT_ENABLED: "1" };
const call = async (uid, path, body) => {
  const req = new Request("https://m.test" + path, body === undefined ? { method: "GET" } : { method: "POST", headers: { "content-type": "application/json", origin: "https://m.test" }, body: JSON.stringify(body) });
  const res = await handleChat(req, env, { currentUser: async () => users[uid] || null, now: () => t });
  return { s: res.status, j: await res.json() };
};
const S3 = DB._db.prepare("SELECT id FROM chat_rooms WHERE slug='s3'").get().id, S2 = DB._db.prepare("SELECT id FROM chat_rooms WHERE slug='s2'").get().id;
const send = async (uid, room, body) => { t += 2000; const r = await call(uid, "/api/chat/send", { room, body }); assert.equal(r.s, 201); return r.j.item; };
const list = (uid, q = "") => call(uid, "/api/chat/messages?room=" + S3 + q);

// ---- مرسلة جديدة: seen = 0 (✓)
const m1 = await send(1, S3, "أول"), m2 = await send(1, S3, "ثانية"), m3 = await send(2, S3, "من ٢");
ok(m1.seen === 0, "الإرسال يعيد seen=0");
let l = await list(1);
ok(l.j.items.find((x) => x.id === m1.id).seen === 0 && l.j.items.find((x) => x.id === m2.id).seen === 0, "لا أحد قرأ ← seen=0");
ok(!("seen" in l.j.items.find((x) => x.id === m3.id)), "seen لرسائلي فقط");
ok(l.j.lastRead === null && l.j.unread === 0, "عضو بلا سجل قراءة: lastRead=null ولا غير مقروء");
l = await list(2);
ok(l.j.lastRead === null && l.j.unread === 0, "ولا غير مقروء قبل أول فتح");

// ---- أمر read
ok((await call(2, "/api/chat/read", { room: S3 })).s === 400, "بلا upTo 400");
ok((await call(0, "/api/chat/read", { room: S3, upTo: 1 })).s === 401, "بلا دخول 401");
ok((await call(4, "/api/chat/read", { room: S3, upTo: m1.id })).s === 403, "طالب كورس آخر لا يقرأ ولا يعلّم (403)");
ok((await call(2, "/api/chat/read", { room: S2, upTo: 1 })).s === 403, "ولا غرفة كورس آخر (403)");
ok((await call(2, "/api/chat/read", { room: S3, upTo: m2.id })).j.lastRead === m2.id, "٢ قرأ حتى الثانية");
l = await list(1);
ok(l.j.items.find((x) => x.id === m1.id).seen === 1 && l.j.items.find((x) => x.id === m2.id).seen === 1, "seen=1 ← ✓✓");
l = await list(1, "&after=" + m3.id);
ok(l.j.items.length === 0 && l.j.ticks[m1.id] === 1 && l.j.ticks[m2.id] === 1, "التحديث الحي: ticks تُعيد عدد القراء للرسائل القديمة");
// للأمام فقط
t += 1000;
const back = await call(2, "/api/chat/read", { room: S3, upTo: m1.id });
ok(back.s === 200 && back.j.moved === false && back.j.lastRead === m2.id, "لا رجوع للخلف");
t += 1000;
const huge = await call(2, "/api/chat/read", { room: S3, upTo: 999999 });
ok(huge.j.lastRead === m3.id, "يُقصّ على آخر رسالة في الغرفة");
ok(DB._db.prepare("SELECT last_read FROM chat_reads WHERE user_id=2").get().last_read === m3.id, "مخزّن");
const w0 = DB._db.prepare("SELECT updated_at FROM chat_reads WHERE user_id=2").get().updated_at;
t += 5000;
await call(2, "/api/chat/read", { room: S3, upTo: m3.id });
ok(DB._db.prepare("SELECT updated_at FROM chat_reads WHERE user_id=2").get().updated_at === w0, "لا كتابة إن لم يتقدم");
// تحديد المعدل
const m4 = await send(1, S3, "رابعة");
t += 100;
const fast1 = await call(2, "/api/chat/read", { room: S3, upTo: m4.id });
ok(fast1.s === 200, "قراءة بعد مدة تُقبل");
const m5 = await send(1, S3, "خامسة"); t -= 1900;
ok((await call(2, "/api/chat/read", { room: S3, upTo: m5.id })).s === 429, "قراءتان متتاليتان بسرعة ← 429");
t += 2000;

// ---- عدّاد seen بقارئين، والمؤلف لا يحسب نفسه، والمعطَّل لا يحسب
await call(3, "/api/chat/read", { room: S3, upTo: m5.id });
await call(1, "/api/chat/read", { room: S3, upTo: m5.id });
l = await list(1);
ok(l.j.items.find((x) => x.id === m1.id).seen === 2, "قارئان ← seen=2 والمؤلف لا يحسب نفسه");
DB._db.prepare("UPDATE users SET active=0 WHERE id=3").run();
l = await list(1);
ok(l.j.items.find((x) => x.id === m1.id).seen === 1, "الحساب الموقوف لا يُحسب");
DB._db.prepare("UPDATE users SET active=1 WHERE id=3").run();

// ---- غير المقروء
await call(2, "/api/chat/read", { room: S3, upTo: m5.id });
const m6 = await send(2, S3, "٦"), m7 = await send(2, S3, "٧");
l = await list(1);
ok(l.j.unread === 2 && l.j.lastRead === m5.id, "غير المقروء = رسائل غيري بعد آخر قراءة");
l = await list(2);
ok(l.j.unread === 0, "رسائلي لا تُحسب غير مقروءة");
await call(5, "/api/chat/send", { room: S3, body: "من المشرف" });
l = await list(1);
ok(l.j.unread === 3, "تزيد برسالة جديدة");
// المحذوفة لا تُحسب
await call(2, "/api/chat/delete", { message_id: m7.id });
l = await list(1);
ok(l.j.unread === 2, "المحذوف لا يُحسب");

// ---- seen-by
const sb = await call(1, "/api/chat/seenby?message_id=" + m1.id);
ok(sb.s === 200 && sb.j.total === 2 && sb.j.items.length === 2, "المؤلف يرى قائمة من قرأ");
ok(sb.j.items.find((x) => x.id === 2).name === "الاسم الظاهر" && sb.j.items.find((x) => x.id === 2).av === 77, "الاسم الظاهر وعلامة الصورة");
ok(!JSON.stringify(sb.j).includes("@") && !JSON.stringify(sb.j).includes("mail.test"), "لا بريد في الرد");
ok(!sb.j.items.some((x) => x.id === 1), "ولا المؤلف نفسه");
ok((await call(2, "/api/chat/seenby?message_id=" + m1.id)).s === 403, "غير المؤلف ممنوع");
ok((await call(3, "/api/chat/seenby?message_id=" + m1.id)).s === 403, "طالب آخر ممنوع");
ok((await call(6, "/api/chat/seenby?message_id=" + m1.id)).s === 403, "الممثل ليس مؤلفاً ← ممنوع");
ok((await call(5, "/api/chat/seenby?message_id=" + m1.id)).s === 200, "المشرف مسموح");
ok((await call(4, "/api/chat/seenby?message_id=" + m1.id)).s === 403, "كورس آخر ممنوع");
ok((await call(1, "/api/chat/seenby")).s === 400, "بلا رقم 400");
ok((await call(1, "/api/chat/seenby?message_id=99999")).s === 404, "غير موجودة 404");
ok((await call(0, "/api/chat/seenby?message_id=" + m1.id)).s === 401, "بلا دخول 401");

// ---- الممثل والمشرف
ok((await call(6, "/api/chat/read", { room: S3, upTo: m5.id })).j.moved === true, "الممثل يعلّم في كورسه");
ok((await call(6, "/api/chat/read", { room: S2, upTo: 1 })).s === 403, "ولا يعلّم في كورس آخر");
t += 2000;
ok((await call(5, "/api/chat/read", { room: S2, upTo: 1 })).s === 200, "المشرف في أي غرفة");
ok((await call(1, "/api/chat/messages?room=" + S2)).s === 403, "العزل ما زال قائماً");

// ---- عزل الغرف: قراءة غرفة لا تؤثر في أخرى
ok(DB._db.prepare("SELECT COUNT(*) n FROM chat_reads WHERE room_id=?").get(S2).n === 0, "لا علامات في الغرف الأخرى (المشرف لم يجد رسائل)");
console.log("CHAT READS OK: " + n + " checks");
