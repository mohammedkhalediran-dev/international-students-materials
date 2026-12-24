<!-- مختبر التشريح. منقول حرفياً من CLAUDE.md (نسخة d3a41d2). عند التعارض يغلب الأحدث تاريخاً، ثم CLAUDE.md. -->

## التدريب على التشريح — Speed Anatomy (2026-12-05، بطلب محمد)
- بطاقة «التدريب على التشريح» في «أدوات الدراسة» بالرئيسية (#speedAnatomyCard، مخفية افتراضياً) تفتح اللعبة في صفحة جديدة. js/tools-links.js يقرأ /api/tools/config.
- الإعداد المستقل: متغيرا بيئة Cloudflare `SPEED_ANATOMY_URL` (https) و`SPEED_ANATOMY_ENABLED=0` للإيقاف. الخادم functions/_lib/tools.js يفحص أن الرابط عام (2xx بلا تحويل ولا 401/403) ويحفظ النتيجة 10 دقائق؛ الطالب يرى البطاقة فقط إن كان عاماً، والمشرف يراها دائماً مع ملاحظة.
- ملفات اللعبة وقاعدة بياناتها (D1: player_progress) مشروع مستقل خارج هذا المستودع. التفاصيل والخطوات في SPEED-ANATOMY.md. محمد صاحب speedanatomy.app وبناه (2026-12-05)، فهو الرابط الافتراضي حين لا يُضبط SPEED_ANATOMY_URL؛ ويظهر للطلاب فقط إن فتح بلا تسجيل دخول ولا تحويل.
- أُصلح في الطريق: سطرا ترجمة «أسئلة السنوات السابقة» كانا خارج دالة i18n.js فيرميان ReferenceError في كل صفحة.
- الإصدار: i18n.js وstyle.css ?v=sa113، tools-links.js ?v=sa1، وV = "medixa-sa113". فحص: tests/tools_api_check.mjs (14).

## نسخة المنصة من Speed Anatomy (2026-12-05، بطلب محمد: «نسخة خاصة بالمنصة وقابلة للتطوير من هنا»؛ محمد صاحب اللعبة وبناها)
- اللعبة داخل الموقع: site/anatomy/ (index.html، game/game.js وgame.css وthree.min.js وfsrs.js، game/data/*.js نماذج 3D نحو 46 ميغا). بطاقة «التدريب على التشريح» تفتح anatomy/ في صفحة جديدة دائماً (SPEED_ANATOMY_URL اختياري الآن ويستبدلها برابط خارجي يُفحص).
- game.js مولَّد في الأصل من web/game-src (غير موجود عندنا)؛ التطوير يكون بتعديل game.js مباشرة. المسارات عُدّلت إلى /anatomy/game/data/ ورابط المشاركة /anatomy/?daily. صور المصغّرات (game/thumbs/، 236) وشرائح الدماغ (game/data/brainsec/، 152) نُزّلت من speedanatomy.app وصارت محلية؛ لا طلب خارجي من game.js.
- التقدّم: localStorage bonetype.v2 + site/anatomy/progress.js يزامنه مع الحساب عبر GET/PUT /api/anatomy/progress (functions/_lib/anatomy.js، جدول anatomy_progress في migrations/0016_anatomy.sql يُطبَّق تلقائياً). الزائر يلعب؛ بعد مستويين أو للعضلات تطلب اللعبة الدخول فيُحوَّل إلى login.html. زر «‹ Medixa» للرجوع.

## مختبر التشريح (2026-12-05، بطلب محمد)
- اسم البطاقة والصفحة «مختبر التشريح» (EN Anatomy Lab، FA آزمایشگاه آناتومی). المسار /anatomy/ وزر «‹ MEDIXA». التفاصيل في ANATOMY-LAB.md.
- site/anatomy/game/ مستورد بالكامل بـ tools/anatomy-lab/import.py (من --url الموقع المنشور أو --dist ملفات الإصدار)، وتعديلات MEDIXA عليه في tools/anatomy-lab/patches.json فقط. index.html يقرأ game/manifest.json وgame/markup.html. طبقة MEDIXA (index.html وprogress.js وanatomy.css وfunctions/_lib/anatomy.js) لا يلمسها الاستيراد.
- كل تحديث: tools/anatomy-lab/update.sh ينشئ فرع anatomy-import/<التاريخ> ويشغّل الفحوص (anatomy_api_check.mjs، tools_api_check.mjs، anatomy_lab_check.py) ثم commit؛ النشر بعد المراجعة فقط.
- progress.js لا يعيد تحميل الصفحة أكثر من مرة كل 10 ثوانٍ (حماية من حلقة إعادة تحميل إن رفض التخزين المحلي الكتابة). الإصدار i18n.js ?v=al114 وV = "medixa-al114".
- صورة العرض (2026-12-05، بطلب محمد): بطاقة «مختبر التشريح» صارت عريضة (.lab-card في workspace.css) بصورة مرسومة من نموذج اليد في المختبر (site/assets/anatomy-lab.webp)، وصفحة المختبر فيها og:image (site/anatomy/og.jpg) لمعاينة الرابط عند مشاركته. workspace.css ?v=lab1، i18n.js ?v=al115، V = "medixa-al115".

## بطاقة مختبر التشريح المتحركة (2026-12-22، بطلب محمد)
- البطاقة في الرئيسية صارت بشكل بقية الأدوات (صف واحد) وفيها نماذج المختبر الحقيقية تدور دورة كاملة وتتبدّل: دماغ ← جمجمة ← قلب (js/lab-card.js، canvas). الإطارات site/assets/lab/{brain,skull,heart}.webp (نحو 246KB معاً، تُحمَّل واحداً بعد الآخر عند ظهور البطاقة فقط) وstill.webp للصورة الثابتة.
- تتوقف خارج الشاشة، ومع تقليل الحركة أو توفير البيانات تبقى الصورة الثابتة ولا يُحمَّل شيء.
- لإعادة التوليد بعد تحديث النماذج: python3 -I tools/anatomy-lab/card-spin.py (عدد الإطارات 48 يطابق N في lab-card.js، ثم غيّر V فيه). الإصدار ?v=lab129 وV = "medixa-lab129".

## واجهة مختبر التشريح الجديدة (2026-12-22، بطلب محمد بعد اعتماد التصوّر)
- طبقة MEDIXA: site/anatomy/home.js (الرئيسية وصفحة المنطقة داخل #app فوق شاشة «الجسم» الأصلية المخفية، وزر رجوع المتصفح: تدريب ← منطقة ← رئيسية) وar.js (window.__mxT: عربية واجهة اللعبة، وMXL.N: أسماء المناطق والمستويات) وanatomy.css (الألوان البترولية واللوحة السفلية) وassist.js (زر «اشرح بالعربي» في الدرس وزر ✦ في الشريط).
- تعديلات اللعبة كلها في tools/anatomy-lab/patches.json (دالة t، window.__mxLab، ألوان النموذج، الجولة خطوتان، الفتح على الرئيسية). نصوص الدروس وأسماء البنى إنجليزية عمداً؛ ما لا يوجد في ar.js يبقى إنجليزياً.
- الرئيسية تتبع ms.theme؛ شاشة التدريب ليلية بترولية افتراضياً ولها إعدادها. «تابع من حيث توقفت» تظهر فقط لمن تدرّب فعلاً (تقدّم أو ms.labOpened).
- الشريط السفلي على الهاتف (app.js): «دفتري» بدل «الكورسات» (بطلب محمد). الإصدار app.js ?v=daf130، ملفات المختبر ?v=lab130، وV = "medixa-lab130". فحص: tests/anatomy_lab_check.py.
- (2026-12-22، المرحلة الخامسة: «يبدو مثل كلود عند فتحه … واجهة نظيفة أقل تعقيداً») site/assistant.html وjs/assistant-page.js، واجهة ai-chat.js الجديدة (قائمة محادثات ببحث وتسمية وتثبيت وحذف، زر + للأدوات)، PATCH وبحث q في /api/assistant/conversations، migrations/0031 (pinned). ai-chat.js وai-modal.css وi18n.js ?v=ai128، وV = "medixa-ai128". assistant.html في PAGES بـ scripts/gen-sw-shell.py.
- (2026-12-22، المرحلة السادسة: «كمل تطوير») نقاط الضعف (ai_mistakes، migrations/0032، functions/_lib/assistant-study.js، أداة review_mistakes)، تقييم الأجوبة (ai_messages.rating)، تعديل آخر سؤال وإعادة الجواب (replaceLast)، وفحص الجودة للمشرف POST /api/assistant/eval (functions/_lib/assistant-eval.js). ai_mistakes في قائمتي الحذف في auth.js. ?v=ai129 وV = "medixa-ai129". الفحص tests/assistant_study_check.mjs.
