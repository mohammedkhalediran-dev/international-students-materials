<!-- المواد والرفع ووضع الدراسة وتحويل الملفات وبوت تلغرام. منقول حرفياً من CLAUDE.md (نسخة d3a41d2). عند التعارض يغلب الأحدث تاريخاً، ثم CLAUDE.md. -->

## وضع الدراسة: الفيتامينات الذائبة في الدهون (2026-10-21، بطلب محمد)
- nutrition-principles المحاضرة 1 (Fat soluble vitamins): مُدخل في courses.js بـ study: true وبلا ملفات ثابتة؛ ملف PDF نفسه مرفوع من صفحة الرفع (KV) ويُدمج عبر MS.applyUploads. المحتوى في site/data/study/nutrition-principles-1.js (9 مواضيع، من ملف الدكتورة سجادي فقط)، ومحمّل في workspace.html لبنك الأسئلة وفي SHELL في sw.js. courses.js?v=step66 وV = "medixa-studio19". التغيير مثبّت في tests/baseline-intentional-changes.json.
- (2026-10-21) وبالطريقة نفسها: biochemistry-hormones المحاضرة 1 (Hormon basic overview 1405، ملف مرفوع من صفحة الرفع): site/data/study/biochemistry-hormones-1.js (17 موضوعاً تغطي الملف كله، ومنها جداول الغدد وهرموناتها وتصنيف الهرمونات حسب الرسول الثاني). courses.js?v=step67 وV = "medixa-studio20".

## تعديل المواد وإخفاؤها (2026-12-09، بطلب محمد)
- المشرف لكل الكورسات، وممثل الكورس لمواد كورسه فقط (الخادم يفرض ذلك). من upload.html ← «كل المواد وما رُفع لها»: تعديل (الاسم العربي والإنجليزي والتخصص)، إخفاء/استرجاع، «الأصل» لإلغاء التعديل. الإخفاء لا يحذف شيئاً: الملفات المرفوعة تبقى وتعود عند الاسترجاع. يحتاج الدخول بحساب (الرمز وحده لا يكفي).
- الخادم functions/_lib/subjects.js: GET /api/subjects.js (window.COURSE_EDITS عام)، POST /api/subjects/save|reset، وتُسجَّل في audit_log. الجدول subject_edits في migrations/0019 (يُطبَّق تلقائياً). app.js يطبّقها فوق courses.js قبل رسم أي صفحة؛ صفحات الإدارة تُبقي المخفية بعلامة hidden. التخصص الفارغ = بلا تغيير.
- الإصدار ?v=sub98 وV = "medixa-sub98". فحص: node --no-warnings tests/subjects_api_check.mjs (21).

## إضافة مادة جديدة (2026-12-09، بطلب محمد)
- من upload.html ← «كل المواد وما رُفع لها» ← «+ إضافة مادة جديدة»: الكورس (الممثل كورسه فقط)، نوع المادة، الأيقونة، الاسم العربي والإنجليزي، التخصص. جدول custom_subjects (migrations/0021، تلقائي). المعرّف يُولَّد c-<اسم إنجليزي>-<وقت>. تُعدَّل وتُخفى بالآلية نفسها (subject_edits).
- الخادم: POST /api/subjects/add (functions/_lib/subjects.js)؛ GET /api/subjects.js يعيد أيضاً window.CUSTOM_COURSES. functions/_lib/custom-subjects.js يسجّلها في COURSE_SEMESTERS (ذاكرة 30 ثانية) فيعمل الرفع بالحساب للممثل والإشعارات والمساعد. app.js يضيفها إلى COURSES بلا صورة ولا درجات (credits: null).
- لا حذف نهائي للمادة؛ الإخفاء فقط. الإصدار ?v=add100 وV = "medixa-add100". فحص: subjects_api_check (33).
- حذف المادة نهائياً (2026-12-09، بطلب محمد): زر «حذف نهائي» بجانب كل مادة في upload.html (يطلب كتابة كلمة «حذف»). POST /api/subjects/delete {id, confirm:true} بنفس صلاحيات التعديل (الممثل لكورسه فقط). يحذف كل ملفات المادة وروابطها من KV (purgeCourse في core.mjs). المادة المضافة تُحذف من الجدول؛ مادة courses.js تُعلَّم hidden=2 في subject_edits فتختفي من كل الصفحات ولا يمكن استرجاعها من الواجهة (الملف الأصلي في المستودع لا يُمسّ). الإصدار ?v=del101. فحص: subjects_api_check (47).

## بوت تلغرام لنقل المحاضرات (2026-12-17، بطلب محمد: «تلقائي»، والمحاضرات في مجموعة لا يستطيع جعل البوت مشرفاً فيها)
- functions/_lib/telegram.js (يُستدعى أولاً في functions/api/[[path]].js): POST /api/telegram/hook (تحقق بترويسة X-Telegram-Bot-Api-Secret-Token مشتقة من الرمز، ومفتوح في _middleware)، وللمشرف فقط: GET status وPOST setup|remove. الصفحة site/telegram-admin.html + js/telegram-admin.js (رابط «بوت تلغرام» في admin.html).
- السرّ الوحيد TELEGRAM_BOT_TOKEN يضعه محمد في Cloudflare (لا يُكتب في المحادثة). البوت عضو عادي في المجموعة مع /setprivacy ← Disable من BotFather، ويُفعَّل بـ /watch <الكورس> من حساب مربوط. الربط برابط t.me?start=<رمز 15 دقيقة> من زر «تفعيل». الملفات القديمة: Forward إلى البوت في الخاص.
- تلقائي: المادة من اسم الملف والتعليق (matchCourse: كلمات الاسم الإنجليزي والعربي والمعرّف وأسماء الأساتذة، بأوزان الندرة، ضمن كورس المجموعة)، والرقم والعنوان والاسم من upload-names.js. واضح ← يُنشر فوراً (saveFileBytes في core.mjs) مع إشعار الطلاب ورسالة للمالك فيها «تراجع» و«مادة أخرى». غامض ← أزرار المادة ثم الرقم. مكرر (file_unique_id) يُتجاهل. الحد 20 ميغا (حد getFile في تلغرام).
- KV: tg/config (owners, chats, sem)، tg/link، tg/seen/<uid>، tg/pend/<id> (14 يوماً). course-semesters.js صار فيه en وprof. لم يُجرَّب على تلغرام الحقيقي. فحص: tests/telegram_check.mjs (33، ضمن npm test).

## رفع كل أنواع الملفات، والنشر من دفتري (2026-12-23، بطلب محمد)
- js/convert.js (مشترك): PDF يُفحص صفحة صفحة قبل الرفع، والصور ← PDF بـvendor/pdf-lib، وOffice يتحول تلقائياً عبر Google Drive للرافع (بقرار محمد 2026-12-23؛ DRIVE_CONVERT=0 يطفئه؛ يصل معرّف العميل في /api/tools/config؛ يلزم تفعيل Drive API)؛ وإلا رسالة صادقة بطريقة الحفظ من iPad. لا ربط أي خدمة أو مفتاح دون موافقة محمد. التفاصيل في UPLOAD-CONVERT.md.
- صفحة الرفع: الملف غير المفحوص لا يُرفع ولا يمنع غيره؛ الناتج من Office لا يُرفع قبل مراجعة صفحاته. صفحة الرفع باقية.
- دفتري: زر «إضافة» ← «للطلاب» ← «نشر محاضرة للطلاب» (js/publish.js) للمشرف والرافع، وللممثل في مواد كورسه فقط (api/check يحدد النطاق، والخادم يتحقق). منفصل عن «رفع PDF لي» الخاص.
- الإصدار ?v=cv174 وV = "medixa-cv181". فحوص: tests/convert_browser.py وtests/publish_browser.py (tests/make_pdf.cjs ينشئ ملفات الفحص).
- (2026-12-23، cv182) التحويل: رسالة واضحة لحد Google (10 ميغا) ولامتلاء Drive، ومقارنة النص تقبل الحروف العربية المدمجة المقلوبة في PDF (كانت ترفض العربي ظلماً). جُرّب بملف PowerPoint حقيقي حوّله LibreOffice مكان Google.
