<!-- أساس النسخ القديمة: v8.1 وStep 39. منقول حرفياً من CLAUDE.md (نسخة d3a41d2). عند التعارض يغلب الأحدث تاريخاً، ثم CLAUDE.md. -->

## نسخة v8.1 (دمج 2026-10-18، فرع feature/medixa-v8.1-with-auth محلي؛ لم يُنشر)
- الأساس تصميم MEDIXA v8.1 كاملاً (الرئيسية home.js، workspace.html، مخطط الدراسة وبنك الأسئلة، وضع الدراسة، pdf-notes.html للكتابة على PDF وأدوات الدراسة). وفوقه نظام الدخول من main: auth.js في كل الصفحات، login/admin/announce/privacy/terms، functions/_lib/auth.js وmigrations وD1، الأدوار، الرفع بالحساب، التبليغات في الرئيسية (قسم #announcements)، ومزامنة الحساب عبر MS.onSave.
- الدخول Google + Cloudflare D1 (لا Firebase). بقيت functions/ وnetlify/ وmigrations/ كما في main.
- إصلاح عرض PDF: site/pdf-raster/ (صور صفحات 4 محاضرات) وpdf-raster-manifest.js؛ pdf-notes.html يرسم الصور بدل تصيير PDF إن وُجدت. لا يغطي الملفات المرفوعة لاحقاً. ما زال يحتاج pdf.js وpdf-lib من cdnjs.
- ملف المناعة PDF بقي الأصلي (v8.1 حملت نسخة أصغر؛ الأصل محفوظ في main).
- حفظ الكتابة والبطاقات في pdf-notes محلي على الجهاز (medixa.pdf.annotations.v1 وmedixa.study.v1 وms.notes) وليس ضمن SYNC_KEYS.
- فحوص جديدة: tests/v81_auth_smoke.py (يحتاج MEDIXA_CDN_DIR لتشغيل pdf.js بلا إنترنت) وanki_scheduler_check.cjs وredesign_check.mjs. فحصا ui_check.py وphase1_check.py (وجزء من nav_check.py) يخصان الرئيسية القديمة (#search في الرئيسية) ويفشلان مع تصميم v8.1: يحتاجان إعادة كتابة.
- docs/v8.1/ فيه ملفات توثيق النسخة الأصلية.

## Step 39 (2026-10-18): Step 38 هو الأساس الآن
- الأساس المعتمد MEDIXA Step 38 (أدوات الدراسة الأحدث: study-suite-v85، timer v83، planner v84، workspace v86، backup v87، recovery v88، ink backup v89، occlusion v90). لا ترجع إلى v8 أو v8.1.
- أُضيف فوقه نظام الدخول من فرع feature/medixa-v8.1-with-auth كما هو (تفاصيله في AUTH-INTEGRATION.md). Step 38 لم يكن فيه أي دخول أو Firebase.
- الإصدار ?v=step39 وV = "medixa-step39" في sw.js.
- `npm test` يشغّل فحوص الدراسة وفحوص الخادم (auth/middleware/upload/kv). فحوص المتصفح: tests/step39_login_integration.py وtests/auth_e2e.py وtests/v81_auth_smoke.py (تحتاج Playwright؛ MEDIXA_CDN_DIR لتشغيل pdf.js بلا إنترنت).
- baseline-preservation يسمح فقط بالتغييرات الموثقة في tests/baseline-intentional-changes.json (بصمة المحتوى الجديد مثبتة).
