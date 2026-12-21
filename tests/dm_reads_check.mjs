// node --no-warnings tests/dm_reads_check.mjs — علامتا ✓/✓✓ والقراءة في الرسائل الخاصة (على D1 وهمي)
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createMockD1 } from "./mock_d1.mjs";
import { handleDm } from "../functions/_lib/dm.js";

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const DB = createMockD1();
for (const f of ["0013_ai_chat", "0014_avatar", "0015_dm"]) DB._db.exec(readFileSync(new URL(`../migrations/${f}.sql`, import.meta.url), "utf8"));
DB.applyLoose("0026_msg_edit");
for (const [id, role] of [[1, "student"], [2, "student"], [3, "student"], [4, "admin"]]) {
  DB._db.prepare("INSERT INTO users(id,google_sub,email,name,role,active,created_at) VALUES(?,?,?,?,?,1,1)").run(id, "g" + id, `secret${id}@mail.test`, "طالب " + id + " اختبار", role);
}
const users = { 1: { id: 1, name: "طالب 1", role: "student" }, 2: { id: 2, name: "طالب 2", role: "student" }, 3: { id: 3, name: "طالب 3", role: "student" }, 4: { id: 4, name: "مشرف", role: "admin" } };
let t = 1_700_000_000_000;
const env = { DB };
const dm = async (uid, path, body) => {
  const req = new Request("https://m.test" + path, body === undefined ? { method: "GET" } : { method: "POST", headers: { "content-type": "application/json", origin: "https://m.test" }, body: JSON.stringify(body) });
  const res = await handleDm(req, env, { currentUser: async () => users[uid] || null, now: () => t });
  return { s: res.status, j: await res.json() };
};
const msgs = async (uid, peer, q = "") => (await dm(uid, `/api/dm/messages?peer=${peer}${q}`)).j;

// 1 → 2 : ثلاث رسائل
t += 5000; const a = await dm(1, "/api/dm/send", { peer: 2, body: "واحد" });
t += 2000; const b = await dm(1, "/api/dm/send", { peer: 2, body: "اثنان" });
t += 2000; const c = await dm(1, "/api/dm/send", { peer: 2, body: "ثلاثة" });
ok(a.s === 201 && b.s === 201 && c.s === 201, "ثلاث رسائل أُرسلت");

// قبل أن يفتح 2 المحادثة: المرسل يرى ✓ فقط
let m1 = await msgs(1, 2);
ok(m1.items.length === 3 && m1.items.every((x) => x.seen === false), "لم تُرَ بعد: seen=false لكل رسائلي");
ok(m1.peerRead === 0, "peerRead صفر قبل قراءة الطرف الآخر");
ok(m1.unread === 0, "المرسل لا يملك غير مقروء");
let m2 = await msgs(2, 1);
ok(m2.unread === 3 && m2.myRead === 0, "المستلم: 3 غير مقروءة");
ok(m2.items.every((x) => !("seen" in x)), "رسائل الطرف الآخر بلا حقل seen");
let th2 = (await dm(2, "/api/dm/threads")).j.items[0];
ok(th2.unread === 3 && th2.lastMine === false && th2.lastSeen === false, "قائمة المستلم: unread=3 وليست رسالتي");
let th1 = (await dm(1, "/api/dm/threads")).j.items[0];
ok(th1.unread === 0 && th1.lastMine === true && th1.lastSeen === false, "قائمة المرسل: آخر رسالة لي ولم تُرَ");
ok(th1.last.id === c.j.item.id, "آخر رسالة في القائمة بمعرّفها");

// قراءة المستلم حتى الثانية فقط ← الأولى والثانية ✓✓ والثالثة ✓
const r = await dm(2, "/api/dm/read", { peer: 1, upto: b.j.item.id });
ok(r.s === 200 && r.j.read === b.j.item.id, "قراءة حتى الثانية");
m1 = await msgs(1, 2);
ok(m1.items[0].seen === true && m1.items[1].seen === true && m1.items[2].seen === false, "seen يتبدّل بعد قراءة الطرف الآخر فقط");
ok(m1.peerRead === b.j.item.id, "peerRead يطابق ما قرأه الطرف الآخر");
ok((await msgs(2, 1)).unread === 1, "تبقّت رسالة غير مقروءة");
ok((await dm(2, "/api/dm/threads")).j.items[0].unread === 1, "unread في القائمة = 1");

// للأمام فقط
await dm(2, "/api/dm/read", { peer: 1, upto: a.j.item.id });
ok((await msgs(2, 1)).myRead === b.j.item.id, "القراءة لا تتراجع");
ok((await msgs(1, 2)).peerRead === b.j.item.id, "ولا يتراجع peerRead عند المرسل");
// upto أكبر من الموجود لا يتجاوز آخر رسالة
const big = await dm(2, "/api/dm/read", { peer: 1, upto: 999999 });
ok(big.j.read === c.j.item.id, "upto مقيّد بآخر رسالة حقيقية");
m1 = await msgs(1, 2);
ok(m1.items.every((x) => x.seen === true) && (await dm(1, "/api/dm/threads")).j.items[0].lastSeen === true, "الكل ✓✓ والقائمة lastSeen=true");
ok((await dm(2, "/api/dm/threads")).j.items[0].unread === 0, "unread صفر بعد القراءة");
// read بلا upto = الكل
t += 2000; const d = await dm(1, "/api/dm/send", { peer: 2, body: "رابعة" });
ok((await msgs(2, 1)).unread === 1, "رسالة جديدة غير مقروءة");
await dm(2, "/api/dm/read", { peer: 1 });
ok((await msgs(2, 1)).unread === 0 && (await msgs(1, 2)).items.at(-1).seen === true, "read بلا upto يقرأ الكل");

// ردّ المستلم لا يجعل رسائله مرئية للمرسل إلا بقراءتي
t += 2000; const e = await dm(2, "/api/dm/send", { peer: 1, body: "ردّ" });
m1 = await msgs(1, 2);
ok(m1.unread === 1 && m1.items.at(-1).id === e.j.item.id && !("seen" in m1.items.at(-1)), "ردّ الطرف الآخر غير مقروء عندي");
ok((await msgs(2, 1)).items.at(-1).seen === false, "وردّه ✓ عنده حتى أقرأه");
ok((await dm(1, "/api/dm/threads")).j.items[0].unread === 1, "unread عندي في القائمة");
await dm(1, "/api/dm/read", { peer: 2, upto: e.j.item.id });
ok((await msgs(2, 1)).items.at(-1).seen === true, "بعد قراءتي ✓✓ عنده");

// طرف ثالث: لا يرى ولا يؤثر
const t3 = await msgs(3, 2);
ok(t3.items.length === 0 && t3.peerRead === 0 && t3.unread === 0, "الطرف الثالث لا يرى شيئاً في محادثة غيره");
const before = (await msgs(1, 2)).peerRead;
const x3 = await dm(3, "/api/dm/read", { peer: 2, upto: 999 });
ok(x3.s === 200 && x3.j.read === 0, "طرف ثالث يقرأ: لا أثر (لا رسائل بينهما)");
ok(DB._db.prepare("SELECT COUNT(*) n FROM dm_reads WHERE user_id=3").get().n === 0, "لا صف قراءة للطرف الثالث");
ok((await msgs(1, 2)).peerRead === before, "ولا يغيّر قراءة الآخرين");
ok((await dm(3, "/api/dm/read", { peer: 3 })).s === 400, "لا قراءة مع نفسك");
ok((await dm(0, "/api/dm/read", { peer: 1 })).s === 401, "بلا دخول 401");

// رسالة محذوفة لا تُحتسب
t += 2000; const f = await dm(1, "/api/dm/send", { peer: 2, body: "ستُحذف" });
ok((await msgs(2, 1)).unread === 1, "غير مقروءة قبل الحذف");
await dm(1, "/api/dm/delete", { message_id: f.j.item.id });
ok((await msgs(2, 1)).unread === 0 && (await dm(2, "/api/dm/threads")).j.items[0].unread === 0, "المحذوفة لا تُعدّ غير مقروءة");

// المحظورون
await dm(2, "/api/dm/block", { peer: 1 });
const bl = await msgs(1, 2);
ok(bl.items.length >= 1 && bl.items.every((x) => x.sender_id !== 1 || x.seen === true), "الحظر لا يغيّر حالة المشاهدة القديمة");
ok((await dm(1, "/api/dm/send", { peer: 2, body: "؟" })).j.error === "cant_message", "المحظور لا يرسل (فلا ✓ جديدة)");
ok((await dm(2, "/api/dm/read", { peer: 1 })).s === 200, "الحاظر يقرأ بلا مشكلة");
await dm(2, "/api/dm/unblock", { peer: 1 });

// القراءة بعد إرسالي: صفّي لا يتراجع ولا يتقدّم بلا مبرر
t += 2000; const g = await dm(1, "/api/dm/send", { peer: 2, body: "جديدة بعد الحظر" });
ok((await msgs(1, 2)).myRead >= g.j.item.id, "المرسل يقرأ محادثته حين يرسل (للأمام)");
ok((await msgs(1, 2)).items.at(-1).seen === false, "لكن رسالته ✓ فقط حتى يقرأها الطرف الآخر");

// لا بريد ولا بيانات خاصة في أي رد
const dump = JSON.stringify([await dm(1, "/api/dm/threads"), await dm(2, "/api/dm/threads"), await dm(1, "/api/dm/messages?peer=2"), await dm(2, "/api/dm/messages?peer=1")]);
ok(!dump.includes("@mail.test") && !dump.includes("google_sub") && !dump.includes("secret"), "لا بريد في ردود الرسائل");
// الاستعلام لا يكتب شيئاً
const rows0 = JSON.stringify(DB._db.prepare("SELECT * FROM dm_reads ORDER BY user_id, peer_id").all());
await msgs(1, 2); await msgs(2, 1); await dm(1, "/api/dm/threads");
ok(JSON.stringify(DB._db.prepare("SELECT * FROM dm_reads ORDER BY user_id, peer_id").all()) === rows0, "الاستعلام الدوري لا يكتب في dm_reads");
console.log(`PASS dm_reads_check (${n})`);
