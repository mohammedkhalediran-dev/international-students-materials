// node --no-warnings tests/call_api_check.mjs — إشارة المكالمات: من يستطيع الاتصال، العزل، الرد مرة واحدة، والمهلة
import assert from "node:assert/strict";
import { createMockD1 } from "./mock_d1.mjs";
import { handleDm } from "../functions/_lib/dm.js";
import { handleCall, RING_MS } from "../functions/_lib/call.js";
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const DB = createMockD1();
for (const f of ["0012_activity", "0013_ai_chat", "0014_avatar", "0015_dm", "0026_msg_edit", "0029_messenger", "0037_chat_polls", "0038_msg_admin", "0046_calls"]) DB.applyLoose(f);
const users = {};
for (const id of [1, 2, 3]) {
  DB._db.prepare("INSERT INTO users(id,google_sub,email,name,role,active,created_at) VALUES(?,?,?,?,'student',1,1)").run(id, "g" + id, `s${id}@m.t`, "اسم" + id);
  users[id] = { id, name: "اسم" + id, role: "student" };
}
let t = 1_800_000_000_000;
const env = { DB };
const call = async (h, uid, path, body) => {
  t += 2000;
  const init = body === undefined ? { method: "GET" } : { method: "POST", headers: { origin: "https://m.test" }, body: JSON.stringify(body) };
  const r = await h(new Request("https://m.test/api/" + path, init), env, { currentUser: async () => users[uid] || null, now: () => t });
  return { s: r.status, j: await r.json() };
};
const c = (u, p, b) => call(handleCall, u, "call/" + p, b), dm = (u, p, b) => call(handleDm, u, "dm/" + p, b);
const offer = "v=0\r\noffer", answer = "v=0\r\nanswer";
ok((await c(9, "incoming")).s === 401, "بلا دخول");
await dm(1, "send", { peer: 2, body: "مرحبا" });
ok((await c(1, "start", { peer: 2, offer })).j.error === "no_reply_yet", "لا رنين قبل أن يردّ الطرف");
await dm(2, "send", { peer: 1, body: "أهلاً" });
ok((await c(1, "start", { peer: 2, offer: "x" })).s === 400, "عرض غير صالح");
const s = await c(1, "start", { peer: 2, video: true, offer });
ok(s.s === 201, "بدأ الرنين");
const inc = (await c(2, "incoming")).j.call;
ok(inc && inc.id === s.j.id && inc.video && inc.offer === offer && inc.peer === 1, "يصل للمطلوب");
ok((await c(3, "incoming")).j.call === null && (await c(3, "state?id=" + s.j.id)).s === 404 && (await c(3, "end", { id: s.j.id })).s === 404, "طرف ثالث لا يرى ولا ينهي");
ok((await c(1, "answer", { id: s.j.id, answer })).s === 400, "المتصل لا يرد على نفسه");
ok((await c(2, "answer", { id: s.j.id, answer })).s === 200, "رد المطلوب");
ok((await c(2, "answer", { id: s.j.id, answer })).s === 409, "لا رد ثانٍ");
const st = (await c(1, "state?id=" + s.j.id)).j;
ok(st.state === "active" && st.answer === answer, "المتصل يستلم الرد");
await c(2, "end", { id: s.j.id });
const row = DB._db.prepare("SELECT offer, answer, state FROM dm_calls WHERE id=?").get(s.j.id);
ok(row.state === "ended" && row.offer === null && row.answer === null, "العناوين تُمسح بعد الانتهاء");
const s2 = await c(1, "start", { peer: 2, offer }); t += RING_MS;
ok((await c(2, "incoming")).j.call === null && (await c(2, "answer", { id: s2.j.id, answer })).s === 409, "انتهت مهلة الرنين");
await dm(2, "block", { peer: 1 });
ok((await c(1, "start", { peer: 2, offer })).j.error === "cant_message", "المحظور لا يتصل");
console.log("call_api_check: " + n + " ok");
