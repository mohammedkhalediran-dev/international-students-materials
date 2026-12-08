// node --no-warnings tests/ai_chat_check.mjs — المساعد الذكي والدردشة على D1 وهمي
import assert from "node:assert/strict";
import { createMockD1 } from "./mock_d1.mjs";
import { handleAssistant } from "../functions/_lib/assistant.js";
import { handleChat } from "../functions/_lib/chat.js";
import { MIGRATIONS } from "../functions/_lib/migrations.generated.js";
import { ensureSchema, resetSchemaState } from "../functions/_lib/migrate.js";

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const DB = createMockD1();
for (const [id, role] of [[1, "student"], [2, "student"], [3, "rep"], [4, "admin"], [5, "rep"]]) {
  DB._db.prepare("INSERT INTO users(id,google_sub,email,name,role,active,created_at) VALUES(?,?,?,?,?,1,1)").run(id, "g" + id, id + "@x.com", "طالب رقم " + id + " ثالث", role);
}
const users = { 1: { id: 1, name: "طالب رقم 1 ثالث", role: "student" }, 2: { id: 2, name: "طالب 2", role: "student" }, 3: { id: 3, name: "ممثل", role: "rep" }, 4: { id: 4, name: "مشرف", role: "admin" }, 5: { id: 5, name: "ممثل 2", role: "rep" } };
let t = 1_700_000_000_000;
const call = async (fn, uid, path, body, env0) => {
  const req = new Request("https://m.test" + path, body === undefined ? { method: "GET" } : { method: "POST", headers: { "content-type": "application/json", origin: "https://m.test" }, body: JSON.stringify(body) });
  const res = await fn(req, env0, { currentUser: async () => users[uid] || null, now: () => t });
  return res ? { s: res.status, j: await res.json() } : null;
};

// ---- الترحيل التلقائي
resetSchemaState();
const fresh = createMockD1();
await ensureSchema({ DB: fresh }, MIGRATIONS);
ok((await fresh.prepare("SELECT COUNT(*) n FROM _schema_migrations").first()).n === MIGRATIONS.length, "كل الترحيلات سُجّلت");

// ---- المساعد
let calls = 0, failAll = false;
const AI = { async run(model, { messages }) { calls++; if (failAll) throw new Error("down"); return { response: "جواب عن: " + messages[messages.length - 1].content }; } };
const env = { DB, AI, DAILY_QUOTA_UNITS: "3", CHAT_ENABLED: "1" };
ok((await call(handleAssistant, 0, "/api/assistant/ask", { question: "x" }, env)).s === 401, "بلا دخول 401");
const a1 = await call(handleAssistant, 1, "/api/assistant/ask", { question: "ما الميتوكوندريا؟", courseName: "Cell", context: "نص" }, env);
ok(a1.s === 200 && a1.j.answer.includes("الميتوكوندريا") && a1.j.quota.remaining === 2, "جواب وحصة");
failAll = true;
const bad = await call(handleAssistant, 1, "/api/assistant/ask", { question: "سؤال" }, env);
ok(bad.s === 502, "فشل النماذج 502");
ok((await call(handleAssistant, 1, "/api/assistant/me", undefined, env)).j.quota.used === 1, "الفشل لا يخصم");
failAll = false;
await call(handleAssistant, 1, "/api/assistant/ask", { question: "٢" }, env);
await call(handleAssistant, 1, "/api/assistant/ask", { question: "٣" }, env);
ok((await call(handleAssistant, 1, "/api/assistant/ask", { question: "٤" }, env)).s === 429, "تجاوز الحصة 429");
ok((await call(handleAssistant, 2, "/api/assistant/ask", { question: "طالب آخر" }, env)).s === 200, "حصة مستقلة لكل طالب");
t += 86400000;
ok((await call(handleAssistant, 1, "/api/assistant/ask", { question: "يوم جديد" }, env)).s === 200, "تتجدد باليوم");
const cap = { ...env, GLOBAL_DAILY_UNITS: "1" };
ok((await call(handleAssistant, 2, "/api/assistant/ask", { question: "x" }, cap)).s === 429, "السقف العام");
ok((await call(handleAssistant, 1, "/api/assistant/ask", { question: "x" }, { DB })).s === 503, "بلا AI يعيد 503");

// ---- الدردشة
ok((await call(handleChat, 1, "/api/chat/rooms", undefined, { DB })).s === 404, "الدردشة مغلقة بلا CHAT_ENABLED");
const rooms = await call(handleChat, 1, "/api/chat/rooms", undefined, env);
ok(rooms.j.items.length === 4 && rooms.j.items[0].slug === "general", "أربع غرف");
t += 5000;
const s1 = await call(handleChat, 1, "/api/chat/send", { room: 1, body: "  مرحبا  " }, env);
ok(s1.s === 201 && s1.j.item.body === "مرحبا" && s1.j.item.user_name === "طالب رقم", "إرسال (اسم مختصر)");
ok((await call(handleChat, 1, "/api/chat/send", { room: 1, body: "فوراً" }, env)).s === 429, "تباطؤ");
t += 3000;
ok((await call(handleChat, 2, "/api/chat/send", { room: 1, body: "رد" }, env)).s === 201, "طالب ثان");
const list = await call(handleChat, 1, "/api/chat/messages?room=1", undefined, env);
ok(list.j.items.length === 2, "قراءة");
ok((await call(handleChat, 1, "/api/chat/messages?room=2", undefined, env)).j.items.length === 0, "عزل الغرف");
ok((await call(handleChat, 2, "/api/chat/delete", { message_id: s1.j.item.id }, env)).s === 403, "لا يحذف رسالة غيره");
ok((await call(handleChat, 3, "/api/chat/delete", { message_id: s1.j.item.id }, env)).s === 200, "الممثل يحذف");
const after = await call(handleChat, 2, "/api/chat/messages?room=1", undefined, env);
ok(after.j.items[0].body === "" && after.j.items[0].deleted_at, "نص المحذوف لا يظهر");
ok((await DB.prepare("SELECT body FROM chat_message_archive").first()).body === "مرحبا", "أرشفة المحذوف");
ok((await call(handleChat, 2, "/api/chat/mute", { user_id: 1, minutes: 5 }, env)).s === 403, "الكتم للمشرف فقط");
ok((await call(handleChat, 3, "/api/chat/mute", { user_id: 2, minutes: 5 }, env)).s === 200, "كتم");
t += 3000;
ok((await call(handleChat, 2, "/api/chat/send", { room: 1, body: "x" }, env)).s === 403, "المكتوم لا يكتب");
ok((await call(handleChat, 3, "/api/chat/mute", { user_id: 2, minutes: 0 }, env)).s === 200, "رفع الكتم");
// ---- تسلسل الأدوار: الإشراف (كتم/حذف) على من هو أدنى رتبة فقط: student < uploader < rep < admin
ok((await call(handleChat, 3, "/api/chat/mute", { user_id: 4, minutes: 5 }, env)).s === 403, "الممثل لا يكتم المشرف");
ok((await call(handleChat, 3, "/api/chat/mute", { user_id: 4, minutes: 0 }, env)).s === 403, "الممثل لا يرفع كتم المشرف");
ok((await call(handleChat, 3, "/api/chat/mute", { user_id: 5, minutes: 5 }, env)).s === 403, "الممثل لا يكتم ممثلاً آخر");
ok(!(await DB.prepare("SELECT 1 AS x FROM chat_mutes WHERE user_id IN (4,5)").first()), "لم يُسجَّل كتم للمشرف أو الممثل");
ok((await call(handleChat, 3, "/api/chat/mute", { user_id: 99, minutes: 5 }, env)).s === 404, "كتم مستخدم غير موجود 404");
ok((await call(handleChat, 4, "/api/chat/mute", { user_id: 3, minutes: 5 }, env)).s === 200, "المشرف يكتم الممثل");
ok((await call(handleChat, 4, "/api/chat/mute", { user_id: 3, minutes: 0 }, env)).s === 200, "المشرف يرفع كتم الممثل");
t += 3000;
const adm = await call(handleChat, 4, "/api/chat/send", { room: 1, body: "من المشرف" }, env);
ok(adm.s === 201, "المشرف يرسل");
ok((await call(handleChat, 3, "/api/chat/delete", { message_id: adm.j.item.id }, env)).s === 403, "الممثل لا يحذف رسالة المشرف");
t += 3000;
const rp5 = await call(handleChat, 5, "/api/chat/send", { room: 1, body: "من ممثل 2" }, env);
ok((await call(handleChat, 3, "/api/chat/delete", { message_id: rp5.j.item.id }, env)).s === 403, "الممثل لا يحذف رسالة ممثل آخر");
ok((await call(handleChat, 4, "/api/chat/delete", { message_id: rp5.j.item.id }, env)).s === 200, "المشرف يحذف رسالة الممثل");
t += 3000;
const own = await call(handleChat, 3, "/api/chat/send", { room: 1, body: "رسالتي" }, env);
t += 60 * 60 * 1000;
ok((await call(handleChat, 3, "/api/chat/delete", { message_id: own.j.item.id }, env)).s === 200, "الممثل يحذف رسالته دائماً");
ok((await call(handleChat, 2, "/api/chat/report", { message_id: 2, reason: "سبب" }, env)).s === 200, "بلاغ");
// ---- الواجهة تخفي أزرار الإشراف التي سيرفضها الخادم: can_mod لكل رسالة للمشرف على الدردشة فقط (بلا دور ولا بيانات شخصية)
t += 3000;
const fromStu = await call(handleChat, 2, "/api/chat/send", { room: 1, body: "سؤال" }, env);
t += 3000;
const fromAdm = await call(handleChat, 4, "/api/chat/send", { room: 1, body: "تنبيه" }, env);
const byId = (r, id) => r.j.items.find((m) => m.id === id) || {};
const asRep = await call(handleChat, 3, "/api/chat/messages?room=1", undefined, env);
ok(byId(asRep, fromStu.j.item.id).can_mod === true, "الممثل يرى أنه يستطيع الإشراف على رسالة الطالب");
ok(byId(asRep, fromAdm.j.item.id).can_mod === false, "الممثل لا يستطيع الإشراف على رسالة المشرف");
ok(byId(asRep, rp5.j.item.id).can_mod === false, "الممثل لا يستطيع الإشراف على رسالة ممثل آخر");
const asAdm = await call(handleChat, 4, "/api/chat/messages?room=1", undefined, env);
ok(byId(asAdm, own.j.item.id).can_mod === true && byId(asAdm, fromAdm.j.item.id).can_mod === false, "المشرف يشرف على الممثل لا على نفسه");
const asStu = await call(handleChat, 2, "/api/chat/messages?room=1", undefined, env);
ok(asStu.j.items.every((m) => !("can_mod" in m) && !("role" in m) && !("user_role" in m)), "الطالب لا يرى can_mod ولا أدوار");
ok(asRep.j.items.every((m) => !("role" in m) && !("user_role" in m) && !("email" in m)), "لا دور ولا بريد في رد الرسائل");
ok((await call(handleChat, 0, "/api/chat/messages?room=1", undefined, env)).s === 401, "بلا دخول 401");
console.log("AI+CHAT OK: " + n + " checks");
