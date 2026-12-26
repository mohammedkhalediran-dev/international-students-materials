// node --no-warnings tests/chat_files_check.mjs — الفيديو والملفات في الدردشة والخاص: الحدود، الأنواع، العزل، Range، وإعادة التوجيه
import assert from "node:assert/strict";
import { createMockD1 } from "./mock_d1.mjs";
import { kvOver } from "./mock_kv.mjs";
import { handleDm } from "../functions/_lib/dm.js";
import { handleChat } from "../functions/_lib/chat.js";
import { handleMsgx, cleanName } from "../functions/_lib/msgx.js";
import { purgeMessage, mediaRoom, KV_MAX_FILE, KV_TOTAL } from "../functions/_lib/msgcore.js";
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const DB = createMockD1();
for (const f of ["0012_activity", "0013_ai_chat", "0014_avatar", "0015_dm", "0026_msg_edit", "0029_messenger", "0037_chat_polls", "0038_msg_admin"]) DB.applyLoose(f);
const users = {};
for (const [id, sem] of [[1, 3], [2, 3], [3, 2]]) {
  DB._db.prepare("INSERT INTO users(id,google_sub,email,name,role,active,created_at) VALUES(?,?,?,?,'student',1,1)").run(id, "g" + id, `s${id}@m.t`, "اسم" + id);
  DB._db.prepare("INSERT INTO user_data(user_id,k,v,t) VALUES(?,?,?,1)").run(id, "ms.sem", String(sem));
  users[id] = { id, name: "اسم" + id, role: "student" };
}
const room = DB._db.prepare("SELECT id FROM chat_rooms WHERE slug='s3'").get().id;
let t = 1_800_000_000_000;
const env = { DB, LECTURES: kvOver() };
const call = async (h, uid, path, body, raw, headers = {}) => {
  t += 2000;
  const init = body === undefined ? { method: "GET", headers } : { method: "POST", headers: { origin: "https://m.test", ...headers }, body: raw ? body : JSON.stringify(body) };
  const r = await h(new Request("https://m.test/api/" + path, init), env, { currentUser: async () => users[uid] || null, now: () => t });
  return { s: r.status, r, j: (r.headers.get("content-type") || "").includes("json") ? await r.json() : null };
};
const mx = (u, p, b) => call(handleMsgx, u, "msgx/" + p, b, true), get = (u, id, range) => call(handleMsgx, u, "msgx/photo/" + id, undefined, false, range ? { range } : {});
const mp4 = (size = 100) => { const b = new Uint8Array(size); b.set([0, 0, 0, 24, 0x66, 0x74, 0x79, 0x70, 0x71, 0x74, 0x20, 0x20]); b[size - 1] = 7; return b; };
const pdf = new TextEncoder().encode("%PDF-1.4 hello world");

ok((await mx(9, "video", mp4())).s === 401, "بلا دخول");
ok((await mx(1, "video", pdf)).j.error === "bad_type" || (await mx(1, "video", new Uint8Array(100))).j.error === "bad_video", "ليس فيديو");
ok((await mx(1, "video", mp4(KV_MAX_FILE + 1))).s === 413, "أكبر من 20 ميغا");
ok((await mx(1, "file?n=x.html", new TextEncoder().encode("<script>"))).j.error === "bad_type", "HTML مرفوض");
ok((await mx(1, "file?n=x.svg", new TextEncoder().encode("<svg/>"))).j.error === "bad_type", "SVG مرفوض");
ok((await mx(1, "file?n=x.pdf", new TextEncoder().encode("<html>"))).j.error === "bad_type", "محتوى لا يطابق الامتداد");
ok(cleanName('../a"b\n\u202e.pdf') === ".. a b .pdf" && cleanName("م".repeat(200) + ".docx").length <= 100 && cleanName("م".repeat(200) + ".docx").endsWith(".docx"), "تنظيف الاسم");

const v = await mx(1, "video?d=12", mp4(1000));
ok(v.s === 201 && env.LECTURES._data.size === 1, "رُفع الفيديو إلى KV");
ok((await get(2, v.j.id)).s === 404, "لا يراه غير صاحبه قبل الإرسال");
const sv = await call(handleChat, 1, "chat/send", { room, body: "", media: v.j.id });
ok(sv.s === 201 && sv.j.item.body.startsWith('[[video]]{"id":"' + v.j.id + '","d":12,"s":1000}'), "سطر الفيديو");
let g = await get(2, v.j.id);
ok(g.s === 200 && g.r.headers.get("content-type") === "video/mp4" && (await g.r.arrayBuffer()).byteLength === 1000, "زميل الغرفة يشاهده");
g = await get(2, v.j.id, "bytes=0-1");
ok(g.s === 206 && g.r.headers.get("content-range") === "bytes 0-1/1000" && (await g.r.arrayBuffer()).byteLength === 2, "Range (سفاري)");
g = await get(2, v.j.id, "bytes=-1");
ok(g.s === 206 && new Uint8Array(await g.r.arrayBuffer())[0] === 7, "آخر بايت");
ok((await get(3, v.j.id)).s === 404, "كورس آخر لا يراه");

const f = await mx(1, "file?n=" + encodeURIComponent("ملخص الفسلجة.pdf"), pdf);
ok(f.s === 201 && f.j.n === "ملخص الفسلجة.pdf", "رُفع الملف");
const sf = await call(handleDm, 1, "dm/send", { peer: 2, body: "هذا الملخص", media: f.j.id });
ok(sf.s === 201 && sf.j.item.body.includes("[[file]]") && sf.j.item.body.endsWith("هذا الملخص"), "ملف في الخاص");
g = await get(2, f.j.id);
ok(g.s === 200 && g.r.headers.get("content-disposition").startsWith("inline; filename*=UTF-8''%D9%85"), "PDF يُعرض باسمه");
ok((await get(3, f.j.id)).s === 404, "طرف ثالث لا يراه");
const z = await mx(1, "file?n=a.docx", new Uint8Array([0x50, 0x4b, 3, 4, 1, 2]));
await call(handleChat, 1, "chat/send", { room, body: "", media: z.j.id });
ok((await get(2, z.j.id)).r.headers.get("content-disposition").startsWith("attachment"), "Word يُنزَّل");
ok((await call(handleChat, 2, "chat/send", { room, body: '[[file]]{"id":"' + f.j.id + '"}' })).s === 400, "لا ينتحل الطالب سطر ملف");

const before = env.LECTURES._data.size;
const fw = await call(handleDm, 2, "dm/send", { peer: 1, body: "", forward: { kind: "room", id: sv.j.item.id } });
ok(fw.s === 201 && fw.j.item.body.includes("[[video]]") && env.LECTURES._data.size === before + 1, "إعادة التوجيه نسخة مستقلة");
const fid = /"id":"([0-9a-f]{32})"/.exec(fw.j.item.body)[1];
await purgeMessage(env, "room", sv.j.item.id, "room:" + room, sv.j.item.body);
ok(!env.LECTURES._data.has("chatm/" + v.j.id) && (await get(1, fid)).s === 200, "الحذف يمسح من KV ويبقي النسخة");

// ما رُفع ولم يُرسل يُمسح بعد ساعة
const u = await mx(2, "video", mp4()); t += 3700000; await mx(2, "video", mp4());
ok(!env.LECTURES._data.has("chatm/" + u.j.id), "المهمل يُمسح من KV");
for (let i = 0; i < 5; i++) await mx(3, "video", mp4());
ok((await mx(3, "video", mp4())).j.error === "video_limit", "5 فيديوهات يومياً");
DB._db.prepare("INSERT INTO msg_media(id,owner_id,kind,name,mime,size,created_at,scope_kind,scope_ref) VALUES('big',1,'file','b','x',?,?,'dm','1-2')").run(KV_TOTAL, t);
ok((await mx(1, "file?n=a.pdf", pdf)).j.error === "storage_full", "السقف الكلي للفيديو والملفات");
ok((await mediaRoom(env, 1, "photo", 1000, t)) === null, "ولا يؤثر على الصور");
console.log("chat_files_check: " + n + " ok");
