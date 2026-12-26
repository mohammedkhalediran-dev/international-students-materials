// functions/api/[[path]].js — نقطة دخول Cloudflare Pages Functions لمسارات /api/*.
// يتطلب ربط KV باسم LECTURES وسرّ UPLOAD_CODES من لوحة Cloudflare. بدون الربط: القائمة فارغة وبقية المسارات 503.
import { handle } from "../../netlify/lib/core.mjs";
import { kvStore } from "../_lib/kvstore.js";
import { handleAuth, uploadAccount, currentUser } from "../_lib/auth.js";
import { handlePush, notify, lectureNotice } from "../_lib/push.js";
import { handleTimetable } from "../_lib/timetable.js";
import { handleExams } from "../_lib/exams.js";
import { handleTools } from "../_lib/tools.js";
import { handleAnatomy } from "../_lib/anatomy.js";
import { handleGrades } from "../_lib/grades.js";
import { handlePdfNotes } from "../_lib/pdfnotes.js";
import { handleMine } from "../_lib/mine.js";
import { handleAi } from "../_lib/ai.js";
import { handleAssistant } from "../_lib/assistant.js";
import { syncKb } from "../_lib/kb.js";
import { handleChat } from "../_lib/chat.js";
import { handleAvatar } from "../_lib/avatar.js";
import { handleDm } from "../_lib/dm.js";
import { handleMsg } from "../_lib/msg.js";
import { handleMsgx } from "../_lib/msgx.js";
import { handleCall } from "../_lib/call.js";
import { handleSubjects } from "../_lib/subjects.js";
import { loadCustomSubjects } from "../_lib/custom-subjects.js";
import { handleTelegram } from "../_lib/telegram.js";
import { handleReports } from "../_lib/reports.js";

export async function onRequest({ request, env, waitUntil }) {
  const authRes = await handleAuth(request, env, { ip: request.headers.get("CF-Connecting-IP") || "", waitUntil });
  if (authRes) return authRes;
  const tgRes = await handleTelegram(request, env, { waitUntil }); // بوت تلغرام: ينقل ملفات المحاضرات من مجموعة تلغرام
  if (tgRes) return tgRes;
  const sbRes = await handleSubjects(request, env); // تعديل المواد وإخفاؤها: المشرف وممثل الكورس لكورسه
  if (sbRes) return sbRes;
  const ttRes = await handleTimetable(request, env); // الجدول الجامعي: الكورس الثالث والمشرف فقط
  if (ttRes) return ttRes;
  const exRes = await handleExams(request, env, { waitUntil }); // التقويم والامتحانات: الكورس الثالث والمشرف فقط
  if (exRes) return exRes;
  const toolRes = await handleTools(request, env); // أدوات خارجية (التدريب على التشريح): الرابط من إعداد مستقل ويُفحص قبل إظهاره للطلاب
  if (toolRes) return toolRes;
  const anRes = await handleAnatomy(request, env); // تقدّم «التدريب على التشريح» في حساب الطالب
  if (anRes) return anRes;
  const grRes = await handleGrades(request, env); // درجاتي الجامعية: كل طالب درجاته فقط، والرفع للمشرف (رقم الجواز لا يُخزَّن)
  if (grRes) return grRes;
  const pnRes = await handlePdfNotes(request, env); // كتابة الطالب وتظليله على ملفات PDF: صفوفه هو فقط (Step 63)
  if (pnRes) return pnRes;
  const mnRes = await handleMine(request, env, { currentUser }); // ملفات الطالب الخاصة ودفاتره: لصاحبها فقط
  if (mnRes) return mnRes;
  const aiRes = await handleAi(request, env, { currentUser }); // ترجمة/شرح النص المحدد في قارئ PDF (Workers AI، للمسجّل دخوله فقط)
  if (aiRes) return aiRes;
  const asRes = await handleAssistant(request, env, { waitUntil }); // المساعد الذكي: يبحث في كل المحاضرات، بث الجواب، حصة يومية
  if (asRes) return asRes;
  const avRes = await handleAvatar(request, env, { currentUser }); // صورة الطالب واسمه الظاهر
  if (avRes) return avRes;
  const rpRes = await handleReports(request, env, { currentUser, waitUntil, ip: request.headers.get("CF-Connecting-IP") || "" }); // الإبلاغ عن مشكلة: يصل إلى لوحة الإدارة
  if (rpRes) return rpRes;
  const dmRes = await handleDm(request, env, { currentUser, waitUntil }); // الرسائل الخاصة بين الحسابات
  if (dmRes) return dmRes;
  const msgRes = await handleMsg(request, env, { currentUser, waitUntil }); // المراسلة: تزامن لحظي وكتابة وحضور
  if (msgRes) return msgRes;
  const msgxRes = await handleMsgx(request, env, { currentUser, waitUntil }); // المراسلة: وسائط وتفاعلات وتثبيت
  if (msgxRes) return msgxRes;
  const callRes = await handleCall(request, env, { currentUser, waitUntil }); // المكالمات: إشارة WebRTC فقط
  if (callRes) return callRes;
  const chatRes = await handleChat(request, env, { waitUntil }); // الدردشة: غرف الكورسات (CHAT_ENABLED=1)
  if (chatRes) return chatRes;
  const pushRes = await handlePush(request, env, { currentUser });
  if (pushRes) return pushRes;
  if (!env.LECTURES) {
    const path = new URL(request.url).pathname;
    if (path.endsWith("/api/uploads.js")) {
      return new Response("window.UPLOADS = [];", {
        headers: { "content-type": "application/javascript; charset=utf-8", "cache-control": "no-store" }
      });
    }
    return new Response(JSON.stringify({ error: "not_configured" }), {
      status: 503,
      headers: { "content-type": "application/json; charset=utf-8" }
    });
  }
  const res = await handle(request, {
    store: kvStore(env.LECTURES),
    env: (k) => env[k],
    ip: request.headers.get("CF-Connecting-IP") || "",
    now: () => Date.now(),
    account: uploadAccount(env) // رفع بالحساب لدور رافع أو ممثل الدفعة أو مشرف
  });
  // محاضرة أو أسئلة جديدة رُفعت: إشعار لطلاب كورسها فقط، بلا تكرار، ومجمّع لنفس المادة (لا يؤخّر الرد)
  const path = new URL(request.url).pathname;
  // ذاكرة المساعد تتعلّم الملف الجديد (أو تنسى المحذوف) فوراً بعد الرد
  if (request.method === "POST" && /\/api\/(finish|edit|delete)$/.test(path) && res.status === 200 && env.DB) waitUntil(syncKb(env, { force: true }).catch(() => null));
  if (request.method === "POST" && /\/api\/(finish|link)$/.test(path) && res.status === 200) {
    await loadCustomSubjects(env);
    const entry = ((await res.clone().json().catch(() => ({}))) || {}).entry;
    waitUntil(lectureNotice(kvStore(env.LECTURES), entry).then((msg) => msg && notify(env, msg)).catch(() => null));
  }
  return res;
}
