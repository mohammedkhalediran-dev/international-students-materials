// node --no-warnings tests/sanctions_check.mjs — كتم بساعات/أيام/دائم، أرشيف الكتم، إشعار يبقى حتى يشاهده الطالب
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createMockD1 } from "./mock_d1.mjs";
import { handleChat } from "../functions/_lib/chat.js";

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const PERM = 253402300799000, H = 3600000, D = 24 * H;
const DB = createMockD1();
for (const f of ["0013_ai_chat", "0014_avatar", "0044_msg_sanctions"]) DB._db.exec(readFileSync(new URL("../migrations/" + f + ".sql", import.meta.url), "utf8"));
DB.applyLoose("0026_msg_edit");
const roles = { 1: "student", 5: "admin" };
for (const id of Object.keys(roles)) DB._db.prepare("INSERT INTO users(id,google_sub,email,name,role,active,created_at) VALUES(?,?,?,?,?,1,1)").run(Number(id), "g" + id, "u" + id + "@mail.test", "عضو " + id, roles[id]);
DB._db.prepare("INSERT INTO user_data(user_id,k,v,t) VALUES(?,?,?,?)").run(1, "ms.sem", "3", 1);
const users = {};
for (const id of Object.keys(roles)) users[id] = { id: Number(id), name: "عضو " + id, role: roles[id] };
let t = 1_700_000_000_000;
const env = { DB, CHAT_ENABLED: "1" };
const call = async (uid, path, body) => {
  const req = new Request("https://m.test" + path, body === undefined ? { method: "GET" } : { method: "POST", headers: { "content-type": "application/json", origin: "https://m.test" }, body: JSON.stringify(body) });
  const res = await handleChat(req, env, { currentUser: async () => users[uid] || null, now: () => t });
  return { s: res.status, j: await res.json() };
};
const mute = (body) => call(5, "/api/chat/mute", { user_id: 1, ...body });
const muteRow = () => DB._db.prepare("SELECT until_at FROM chat_mutes WHERE user_id=1").get();

// الكتم بساعات
ok((await mute({ minutes: 60 })).s === 200, "المشرف يكتم ساعة");
ok(muteRow().until_at === t + H, "الكتم بالساعات يحسب من الآن");
// الكتم الدائم
ok((await mute({ permanent: true })).s === 200, "ويكتم دائماً");
ok(muteRow().until_at === PERM, "الدائم يُخزَّن بتاريخ بعيد ثابت");
const hist1 = DB._db.prepare("SELECT COUNT(*) AS c FROM msg_sanctions WHERE user_id=1").get().c;
ok(hist1 === 2, "كل كتم يُسجَّل في الأرشيف");
ok(DB._db.prepare("SELECT COUNT(*) AS c FROM msg_sanctions WHERE user_id=1 AND lifted_at IS NULL").get().c === 1, "الكتم السابق يُغلق عند كتم جديد");
// الحد الأعلى للمدة المؤقتة سنة
ok((await mute({ minutes: 10 ** 9 })).s === 200 && muteRow().until_at === t + 365 * D, "المؤقت لا يتجاوز سنة");

// الطالب يرى الإشعار، وبقي بعد انتهاء المدة حتى يشاهده
let notices = (await call(1, "/api/chat/notices")).j.items;
ok(notices.length === 3 && notices[0].perm === false && notices[1].perm === true && notices[2].perm === false, "الطالب يرى كل إشعارات الكتم غير المشاهدة (بينها الدائم)");
t += 400 * D; // بعد انتهاء كل المدد
notices = (await call(1, "/api/chat/notices")).j.items;
ok(notices.length === 3, "الإشعار يبقى بعد انتهاء المدة حتى يشاهده الطالب");
ok((await call(1, "/api/chat/notice-seen", { id: notices[0].id })).s === 200, "يشاهده الطالب");
ok((await call(1, "/api/chat/notices")).j.items.length === 2, "المشاهَد يختفي والباقي يبقى");
ok((await call(1, "/api/chat/notice-seen", { id: notices[0].id })).s === 200, "تكرار المشاهدة آمن");

// الرفع يُسجَّل، والأرشيف للمشرف وحده
t += D;
ok((await mute({ minutes: 0 })).s === 200 && !DB._db.prepare("SELECT 1 FROM chat_mutes WHERE user_id=1").get(), "رفع الكتم يحذفه من الكتم");
const arch = await call(5, "/api/chat/sanctions?user_id=1");
ok(arch.s === 200 && arch.j.items.length === 3, "المشرف يرى أرشيف الكتم كاملاً");
ok(arch.j.items.every((x) => x.by === "عضو 5"), "ومن كتم");
ok((await call(1, "/api/chat/sanctions?user_id=1")).s === 403, "الطالب لا يرى الأرشيف");
const pending = (await call(1, "/api/chat/notices")).j.items;
ok(pending.length === 2, "الإشعارات القديمة ما زالت عند الطالب بعد الرفع");
for (const x of pending) ok((await call(1, "/api/chat/notice-seen", { id: x.id })).s === 200, "يشاهدها الطالب");
ok((await call(1, "/api/chat/notices")).j.items.length === 0, "وتختفي بعد المشاهدة فقط");
ok(DB._db.prepare("SELECT COUNT(*) AS c FROM msg_sanctions WHERE user_id=1 AND lifted_at IS NULL AND until_at>?").get(t).c === 0, "لا كتم مفتوح بعد الرفع");

console.log("SANCTIONS OK: " + n + " checks");
