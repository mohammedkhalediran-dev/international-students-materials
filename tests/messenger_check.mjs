// node --no-warnings tests/messenger_check.mjs — التحديث الفوري، التفاعلات، الصور، الصوت، إعادة التوجيه، البحث، التثبيت، والعزل (0029)
import assert from "node:assert/strict";
import { createMockD1 } from "./mock_d1.mjs";
import { handleDm } from "../functions/_lib/dm.js";
import { handleChat } from "../functions/_lib/chat.js";
import { handleMsg } from "../functions/_lib/msg.js";
import { handleMsgx } from "../functions/_lib/msgx.js";
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const DB = createMockD1();
for (const f of ["0012_activity", "0013_ai_chat", "0014_avatar", "0015_dm", "0026_msg_edit", "0029_messenger", "0037_chat_polls", "0038_msg_admin"]) DB.applyLoose(f);
DB._db.exec("INSERT INTO rep_scopes(user_id,semester,set_at) VALUES(5,3,1)");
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

// ===== الصوت =====
t += 7200000;
const m4a = new Uint8Array(3000); m4a.set([0, 0, 0, 24, 0x66, 0x74, 0x79, 0x70]);
ok((await mx(1, "voice?d=5", jpg, true)).s === 400 && (await mx(1, "photo?w=1&h=1", m4a, true)).s === 400, "الصوت صوت والصورة صورة (بالمحتوى)");
ok((await mx(1, "voice?d=5", new Uint8Array(600 * 1024), true)).s === 413, "التسجيل الكبير مرفوض");
const vo = (await mx(1, "voice?d=7&w=0av<zz>9", m4a, true)).j;
ok(vo.d === 7 && vo.w === "0av9", "المدة وشكل الموجة منقّى");
ok((await dm(2, "send", { peer: 1, media: vo.id })).s === 400, "لا أحد يرسل تسجيل غيره");
t += 2000; const vm = (await dm(1, "send", { peer: 2, media: vo.id })).j.item;
ok(vm.body === `[[voice]]{"id":"${vo.id}","d":7,"w":"0av9"}`, "سطر الصوت");
ok((await dm(2, "threads")).j.items[0].last.body === "🎤 رسالة صوتية", "معاينة الصوت");
ok((await mx(2, "photo/" + vo.id)).s === 200 && (await mx(3, "photo/" + vo.id)).s === 404, "الصوت للطرفين فقط");
const rq = (h) => handleMsgx(new Request("https://m.t/api/msgx/photo/" + vo.id, { headers: { range: h } }), env, { currentUser: async () => users[2], now: () => t });
let rr = await rq("bytes=0-1"); ok(rr.status === 206 && rr.headers.get("content-range") === "bytes 0-1/3000" && (await rr.arrayBuffer()).byteLength === 2, "Range لسفاري");
rr = await rq("bytes=2990-"); ok(rr.status === 206 && (await rr.arrayBuffer()).byteLength === 10, "Range حتى النهاية");
ok((await rq("bytes=9000-")).status === 416, "Range خارج الملف");

// ===== التزوير: سطر يكتبه الطالب بيده =====
for (const h of ["[[voice]]", "[[fw]]", "[[re]]", "[[att]]", "[[img]]"]) { t += 2000; ok((await dm(2, "send", { peer: 1, body: h + '{"id":"' + vo.id + '"}' })).s === 400 && (await chat(2, "send", { room, body: h + '{"id":"' + vo.id + '"}' })).s === 400, "لا تزوير " + h); }
t += 2000; const fk = (await dm(2, "send", { peer: 1, body: 'نص\n[[voice]]{"id":"' + vo.id + '"}' })).j.item;
ok((await dm(2, "edit", { message_id: fk.id, body: '[[voice]]{"id":"' + vo.id + '"}' })).s === 400, "ولا بالتعديل");
await dm(2, "delete", { message_id: fk.id });
ok((await mx(2, "photo/" + vo.id)).s === 200, "حذف رسالة تذكر رقم ملف غيرها لا يحذفه");

// ===== إعادة التوجيه =====
t += 2000; let fw = await chat(1, "send", { room, forward: { kind: "dm", id: vm.id } });
ok(fw.s === 201 && fw.j.item.body.startsWith('[[fw]]{"n":""}\n[[voice]]') && !fw.j.item.body.includes(vo.id), "من الخاص: بلا اسم ونسخة مستقلة");
const nv = JSON.parse(fw.j.item.body.split("[[voice]]")[1]).id;
ok((await (await mx(2, "photo/" + nv)).r.arrayBuffer()).byteLength === 3000 && (await mx(3, "photo/" + nv)).s === 404, "النسخة لأعضاء الغرفة فقط");
await dm(1, "delete", { message_id: vm.id });
ok((await mx(1, "photo/" + vo.id)).s === 404 && (await mx(2, "photo/" + nv)).s === 200, "حذف الأصل لا يكسر النسخة");
t += 2000; const gq = (await chat(2, "send", { room, body: "سؤال الامتحان", reply_to: fw.j.item.id })).j.item;
t += 2000; fw = await dm(1, "send", { peer: 2, forward: { kind: "room", id: gq.id } });
ok(fw.j.item.body === '[[fw]]{"n":"' + gq.user_name + '"}\nسؤال الامتحان', "من الغرفة: باسم كاتبها وبلا الاقتباس");
ok((await dm(1, "edit", { message_id: fw.j.item.id, body: "محرّف" })).s === 403, "المُعاد توجيهها لا تُعدَّل (لا يُنسب كلام لغير صاحبه)");
t += 2000; ok((await dm(3, "send", { peer: 1, forward: { kind: "room", id: gq.id } })).s === 404, "لا توجيه من غرفة كورس آخر");
ok((await dm(3, "send", { peer: 1, forward: { kind: "dm", id: fw.j.item.id } })).s === 404, "ولا من محادثة ليست له");
ok((await chat(3, "send", { room, forward: { kind: "dm", id: fw.j.item.id } })).s === 403, "ولا إلى غرفة ليست له");
ok((await dm(1, "send", { peer: 2, body: "نص", forward: { kind: "room", id: gq.id } })).s === 400, "التوجيه وحده بلا نص مضاف");
t += 2000; const at = (await chat(1, "send", { room, body: "انظروا", attach: { type: "lecture", title: "الكلية", sub: "", href: "course.html?id=x#lec-1" } })).j.item;
t += 2000; ok((await dm(1, "send", { peer: 2, forward: { kind: "room", id: at.id } })).j.item.body.endsWith("📎 الكلية\nhttps://m.test/course.html?id=x#lec-1\nانظروا"), "بطاقة الملف تصل إلى الخاص عنواناً ورابطاً");

// ===== البحث =====
t += 2000; await chat(1, "send", { room, body: "مراجعة أمراض الرئة غداً" });
const fnd = async (u, q) => (await chat(u, "search?room=" + room + "&q=" + encodeURIComponent(q)));
ok((await fnd(2, "امراض الرئه")).j.items.length === 1, "بحث يتجاهل الهمزة والتاء المربوطة");
ok((await fnd(3, "الرئة")).s === 403 && (await fnd(2, "ا")).s === 400, "غرفة الكورس فقط، ومن حرفين");
ok((await fnd(2, "voice")).j.items.length === 0 && (await fnd(2, "%_")).j.items.length === 0, "لا يبحث في السطور الداخلية ولا رموز خاصة");
const ds = (await dm(2, "search?peer=1&q=" + encodeURIComponent("الامتحان"))).j.items;
ok(ds.length === 1 && ds[0].id === fw.j.item.id && ds[0].by === 1, "بحث الخاص");
ok(!(await dm(3, "search?peer=1&q=" + encodeURIComponent("الامتحان"))).j.items.length, "طرف ثالث لا يجد شيئاً");
for (let i = 0; i < 300; i++) DB._db.prepare("INSERT INTO chat_messages(room_id,user_id,user_name,body,created_at) VALUES(?,1,'أ',?,?)").run(room, "ح" + i, t + i);
const tp = (await chat(2, "messages?room=" + room)).j.items[0].id, far = (await chat(2, `messages?room=${room}&before=${tp}&upto=${gq.id}`)).j;
ok(far.items.some((x) => x.id === gq.id) && far.items.at(-1).id < tp && far.items.length > 200 && far.older === !!DB._db.prepare("SELECT 1 x FROM chat_messages WHERE room_id=? AND deleted_at IS NULL AND id<?").get(room, far.items[0].id), "القفز إلى رسالة بعيدة دفعة واحدة");

// ===== التصويت =====
t += 7200000; // رسائل الحشو أعلاه تستهلك حد الساعة
const pl = { q: "متى نراجع؟", o: ["السبت", "الأحد", "الاثنين"] };
ok((await chat(1, "send", { room, poll: { q: "س", o: ["واحد"] } })).s === 400 && (await chat(1, "send", { room, poll: { q: "س", o: ["أ", "أ "] } })).s === 400, "خياران مختلفان على الأقل");
ok((await chat(1, "send", { room, body: "[[poll]]" + JSON.stringify(pl) })).s === 400 && (await chat(1, "send", { room, body: '[[at]]{"u":[]}' })).s === 400, "لا يُكتب سطر التصويت أو الإشارة يدوياً");
const po = (await chat(1, "send", { room, poll: pl })).j.item;
const pollOf = async (u, id = po.id) => (await chat(u, "messages?room=" + room)).j.polls[id];
ok(JSON.stringify(await pollOf(2)) === '{"t":0,"me":[],"x":0}', "بلا أصوات");
ok((await chat(3, "vote", { message_id: po.id, opts: [0] })).s === 404, "كورس آخر لا يصوّت");
ok((await chat(2, "vote", { message_id: po.id, opts: [0, 1] })).s === 400 && (await chat(2, "vote", { message_id: po.id, opts: [3] })).s === 400 && (await chat(2, "vote", { message_id: po.id, opts: ["0"] })).s === 400, "اختيار واحد صحيح فقط");
let pv = (await chat(2, "vote", { message_id: po.id, opts: [1] })).j.poll;
ok(pv.t === 1 && pv.n.join() === "0,1,0" && pv.me.join() === "1", "صوّت ورأى النتيجة");
pv = await pollOf(4); ok(pv.t === 1 && pv.n === undefined, "من لم يصوّت يرى العدد الكلي فقط، حتى المشرف");
await chat(2, "vote", { message_id: po.id, opts: [2] }); ok((await pollOf(2)).n.join() === "0,0,1", "تغيير الصوت لا يضيف صوتاً");
await chat(2, "vote", { message_id: po.id, opts: [] }); ok((await pollOf(2)).t === 0, "سحب الصوت");
await chat(2, "vote", { message_id: po.id, opts: [0] });
ok((await chat(2, "closepoll", { message_id: po.id })).s === 403, "لا ينهيه غير صاحبه");
ok((await chat(1, "edit", { message_id: po.id, body: "غيّرت" })).s === 403 && (await dm(1, "send", { peer: 2, forward: { kind: "room", id: po.id } })).s === 400, "لا يُعدَّل ولا يُعاد توجيهه");
ok((await chat(5, "closepoll", { message_id: po.id })).s === 200 && (await chat(4, "vote", { message_id: po.id, opts: [0] })).s === 409, "الممثل ينهيه، وبعدها لا تصويت");
ok((await pollOf(1)).n.join() === "1,0,0", "النتيجة ظاهرة للجميع بعد الانتهاء");
const pmu = (await chat(1, "send", { room, poll: { ...pl, m: true } })).j.item;
ok((await chat(2, "vote", { message_id: pmu.id, opts: [0, 2, 2] })).j.poll.me.join() === "0,2" && (await pollOf(2, pmu.id)).t === 1, "عدة خيارات تُحسب مصوّتاً واحداً");
ok((await chat(2, "vote", { message_id: at.id, opts: [0] })).s === 404, "لا تصويت على رسالة عادية");
ok((await chat(2, "search?room=" + room + "&q=" + encodeURIComponent("متى نراجع"))).j.items[0].t.startsWith("📊 "), "البحث يجد السؤال");
await chat(1, "delete", { message_id: pmu.id }); ok(DB._db.prepare("SELECT COUNT(*) n FROM chat_poll_votes WHERE msg_id=?").get(pmu.id).n === 0, "حذف الرسالة يمسح الأصوات");

// ===== الإشارة @ =====
const mem = (await chat(1, "members?room=" + room)).j.items;
ok(mem.map((x) => x.id).sort().join() === "2,4,5" && !JSON.stringify(mem).includes("@m.t"), "أعضاء الغرفة وحدهم بلا بريد");
ok((await chat(3, "members?room=" + room)).s === 403, "ولا تظهر لكورس آخر");
const mt = (await chat(1, "send", { room, body: "شوف @اسم2 و @اسم3", mentions: [2, 3, 5, 1] })).j.item;
ok(mt.body === '[[at]]{"u":[[2,"اسم2"]]}\nشوف @اسم2 و @اسم3', "تُحفظ إشارة العضو المكتوب اسمه فقط");
ok((await chat(1, "edit", { message_id: mt.id, body: "شوف @اسم2" })).j.item.body.startsWith("[[at]]"), "وتبقى بعد التعديل");
ok((await dm(1, "send", { peer: 2, forward: { kind: "room", id: mt.id } })).j.item.body.indexOf("[[at]]") < 0, "ولا تنتقل مع إعادة التوجيه");

// ===== عدّاد غير المقروء وكتم المحادثة =====
const un = async (u) => (await msg(u, "unread")).j;
await dm(2, "read", { peer: 1 }); await chat(2, "read", { room, upTo: 1e9 });
ok((await un(2)).chat === 0 && (await un(2)).dm === 0, "لا جديد");
await chat(1, "send", { room, body: "جديد" }); await dm(1, "send", { peer: 2, body: "خاص" });
let u2 = await un(2); ok(u2.chat === 1 && u2.dm === 1, "رسالة في كل منهما");
ok((await un(1)).dm === 0 && (await un(3)).chat === 0 && (await un(3)).dm === 0 && (await msg(9, "unread")).s === 401, "لا يُحسب ما أرسلتُه ولا ما ليس لي");
ok((await dm(2, "quiet", { peer: 1, on: true })).j.quiet && (await dm(2, "messages?peer=1")).j.quiet === true && (await dm(1, "messages?peer=2")).j.quiet === false, "الكتم لصاحبه وحده");
await dm(2, "quiet", { peer: 1, on: false }); ok((await dm(2, "messages?peer=1")).j.quiet === false, "ويُلغى");

// ===== تثبيت المحادثة وحذفها من عندي =====
t += 7200000;
const thr = async (u) => (await dm(u, "threads")).j.items;
await dm(3, "send", { peer: 2, body: "من ثالث" }); await dm(1, "send", { peer: 2, body: "الأحدث" });
ok((await thr(2))[0].peer.id === 1, "الأحدث أولاً");
await dm(2, "pin", { peer: 3, on: true });
let th = await thr(2); ok(th[0].peer.id === 3 && th[0].pin > 0 && (await dm(2, "messages?peer=3")).j.pinned === true, "المثبتة أعلى القائمة");
ok((await thr(3))[0].pin === 0, "التثبيت لصاحبه وحده");
ok((await dm(2, "pin", { peer: 2, on: true })).s === 400 && (await dm(9, "clear", { peer: 1 })).s === 401, "لا تثبيت لنفسي ولا بلا دخول");
const before2 = (await dm(1, "messages?peer=2")).j.items.length;
ok((await dm(2, "clear", { peer: 1 })).s === 200, "حذف المحادثة من عندي");
ok(!(await thr(2)).some((x) => x.peer.id === 1) && (await dm(2, "messages?peer=1")).j.items.length === 0 && (await un(2)).dm === 1, "اختفت عندي ولا تُحسب في العدّاد");
ok((await dm(2, "search?peer=1&q=" + encodeURIComponent("الأحدث"))).j.items.length === 0 && (await dm(2, "messages?peer=1&before=99999999")).j.items.length === 0, "ولا تظهر بالبحث ولا بالرسائل الأقدم");
ok((await dm(1, "messages?peer=2")).j.items.length === before2 && (await thr(1)).some((x) => x.peer.id === 2), "وبقيت عند الطرف الآخر");
await dm(1, "send", { peer: 2, body: "عدتُ" });
th = (await thr(2)).find((x) => x.peer.id === 1); ok(th && th.unread === 1 && (await dm(2, "messages?peer=1")).j.items.length === 1, "تعود مع أول رسالة جديدة وبها وحدها");

// ===== بلاغات الرسائل =====
const reps = async (u, d = 0) => msg(u, "reports?done=" + d);
ok((await reps(1)).s === 403 && (await reps(5)).s === 403 && (await reps(9)).s === 401, "البلاغات للمشرف وحده، لا الممثل");
DB._db.exec("DELETE FROM chat_reports; DELETE FROM dm_reports");
const bad = (await dm(1, "send", { peer: 2, body: "كلام مسيء" })).j.item, other = (await dm(1, "send", { peer: 2, body: "سرّ لا يخص المشرف" })).j.item, badR = (await chat(1, "send", { room, body: "إزعاج" })).j.item;
await dm(2, "report", { message_id: bad.id, reason: "إساءة" }); await chat(2, "report", { message_id: badR.id, reason: "مزعج" }); await chat(5, "report", { message_id: badR.id, reason: "تكرار" });
let rq2 = (await reps(4)).j; const itD = rq2.items.find((x) => x.kind === "dm"), itR = rq2.items.find((x) => x.kind === "room");
ok(rq2.counts.open === 2 && itR.reports.length === 2 && itR.room === "s3" && itD.text === "كلام مسيء" && itD.sender.id === 1 && itD.reports[0].name === "اسم2", "رسالة واحدة لكل صف مع أسباب المبلّغين");
ok(!JSON.stringify(rq2).includes("سرّ") && !JSON.stringify(rq2).includes("@m.t"), "لا بقية المحادثة ولا بريد");
ok((await msg(4, "reports", { kind: "dm", id: other.id, act: "delete" })).s === 404 && (await msg(1, "reports", { kind: "dm", id: bad.id, act: "delete" })).s === 403, "لا يُحذف ما لم يُبلَّغ عنه، ولا يحذف الطالب");
ok((await msg(4, "reports", { kind: "dm", id: bad.id, act: "delete" })).s === 200 && !(await dm(2, "messages?peer=1")).j.items.some((x) => x.id === bad.id) && (await dm(1, "messages?peer=2")).j.items.some((x) => x.id === other.id), "حُذفت المُبلَّغ عنها وحدها");
await msg(4, "reports", { kind: "room", id: badR.id, act: "done" });
rq2 = (await reps(4, 1)).j; ok(rq2.counts.open === 0 && rq2.counts.done === 2 && rq2.items.find((x) => x.kind === "dm").text === "كلام مسيء" && (await chat(2, "messages?room=" + room)).j.items.some((x) => x.id === badR.id), "المغلقة محفوظة، و«لا مخالفة» لا تحذف");
await chat(4, "report", { message_id: badR.id, reason: "مرة أخرى" }); ok((await reps(4)).j.counts.open === 1, "بلاغ جديد يعيد فتحها");
await msg(4, "reports", { kind: "room", id: badR.id, act: "delete" }); ok(!(await chat(2, "messages?room=" + room)).j.items.some((x) => x.id === badR.id) && DB._db.prepare("SELECT COUNT(*) n FROM audit_log WHERE action='message_delete'").get().n === 2, "الحذف يصل ويُسجَّل");

// ===== قاعدة لم يُطبَّق عليها المخطط =====
const D2 = createMockD1(); for (const f of ["0013_ai_chat", "0014_avatar", "0015_dm", "0026_msg_edit"]) D2.applyLoose(f);
for (const id of [1, 2]) D2._db.prepare("INSERT INTO users(id,google_sub,email,name,role,active,created_at) VALUES(?,?,?,?,'student',1,1)").run(id, "g" + id, `s${id}@m.t`, "اسم" + id);
env.DB = D2;
ok((await dm(1, "send", { peer: 2, body: "أ" })).s === 201 && (await dm(2, "messages?peer=1")).j.items.length === 1, "الدردشة تعمل بلا الجداول الجديدة");
ok((await msg(1, "unread")).s === 200 && (await dm(1, "messages?peer=2")).j.quiet === false, "والعدّاد لا يفشل");
ok((await dm(2, "threads")).j.items[0].unread === 1 && (await msg(1, "unread")).j.dm === 0 && (await msg(2, "unread")).j.dm === 1, "والقائمة والعدد كما كانا");
console.log("MESSENGER OK: " + n + " checks");
