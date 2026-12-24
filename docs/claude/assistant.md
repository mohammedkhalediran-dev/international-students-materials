<!-- المساعد الذكي. منقول حرفياً من CLAUDE.md (نسخة d3a41d2). عند التعارض يغلب الأحدث تاريخاً، ثم CLAUDE.md. -->

## المساعد الذكي المطوَّر (2026-12-06، بطلب محمد: «مجاني»)
- التفاصيل وخطوات المفاتيح في ASSISTANT.md. الخادم functions/_lib/assistant.js: سلسلة Gemini ← Groq ← OpenRouter (مفاتيح GEMINI_API_KEY/GROQ_API_KEY/OPENROUTER_API_KEY أسرار يضعها محمد، اختيارية) ← Workers AI. الأوضاع ask|quiz|cards|anatomy. سياق المنصة من D1 حسب الصلاحية (loadAll صار مُصدَّراً من timetable.js). لا درجات ولا جواز ولا بريد ولا اسم في سياق النموذج.
- العميل js/ai-chat.js (ai120): picker في الرئيسية، زر #aiAskFile في عارض course.html (النافذة داخل <dialog> عبر host)، الملف في study.html. pdf.js من cdnjs يستخرج النص في المتصفح (حد 13000 حرف). الحفظ في medixa.study.v1:<رابط الملف المطلق> (source: "ai"). الأنماط الجديدة في css/ai-modal.css (محمّلة الآن في course وstudy).
- مختبر التشريح: site/anatomy/assist.js وanatomy.css (?v=ai1)، طبقة MEDIXA فقط.
- الإصدار i18n.js ?v=ai120 وV = "medixa-ai120". فحوص: tests/assistant_v2_check.mjs (28)، tests/assistant_ui_browser.py (16، يحتاج PDFJS_DIR). baseline-preservation في npm test يفشل قبل هذا التغيير (بصمة functions/api/[[path]].js قديمة).

- (2026-12-21، بطلب محمد: «AI agent يتدرب بنفسه عن المنصة، أقوى وأسرع») ذاكرة المحاضرات functions/_lib/kb.js (D1 FTS5، migrations/0025)، البحث قبل الجواب مع المصادر، والبث SSE. التفاصيل في ASSISTANT.md «الجديد (ai122)». ai-chat.js وai-modal.css وi18n.js ?v=ai122، وV = "medixa-ai122". فحص tests/assistant_kb_check.mjs.

- (2026-12-21، بطلب محمد: «بقوة كلود كود») الوكيل functions/_lib/agent.js (أدوات بحث/قراءة/قائمة/اختبار، 4 خطوات)، ترتيب bge-reranker، ذاكرة المحادثات migrations/0027 (تُحذف مع الحساب في auth.js)، وواجهة الخطوات والإيقاف والمحادثات. ASSISTANT.md «الوكيل (ai123)». ai-chat.js وai-modal.css وi18n.js ?v=ai123، وV = "medixa-ai123". فحص tests/assistant_agent_check.mjs.

## المساعد داخل قارئ PDF (2026-12-22، بطلب محمد)
- زر ✦ في رأس pdf-notes.html (js/studio-assistant.js، الأنماط آخر css/studio-extras.css): لوحة بجانب الملف من 700px ومن الأسفل على الهاتف. هي إطار لـ assistant.html?in=reader حتى لا تختلط الأنماط، ويُحمَّل عند أول فتح فقط.
- الربط window.MedixaReaderAssistant (file, title, doc, page, save, back) يقرؤه js/assistant-page.js: المستند المفتوح نفسه بلا تنزيل ثانٍ، والصفحة الظاهرة («اشرح الصفحة التي أمامي»)، والحفظ عبر MedixaStudyStore فقط (لا تكتب medixa.study.v1 من الإطار).
- ai-chat.js: خيارات page وsave وback؛ والصفحة المذكورة في السؤال تُرسل أولاً، وإن كانت بلا نص تُرسل صورتها.
- الملفات الخاصة (api/mine/file) لا تُفهرس؛ يُرسل نص ما يخص السؤال فقط حين يسأل صاحبها.
- الإصدار ai141 وV = "medixa-ai141". فحص: tests/studio_assistant_browser.py.

## المساعد: ثبات الصفحة عند فتح لوحة المفاتيح (2026-12-23، بطلب محمد بتسجيل شاشة: «حل مشكلة هذا البطئ»)
- السبب: assistant-page.js كان ينادي window.scrollTo(0,0) مع كل حدث تمرير، وstyle.css يضع scroll-behavior: smooth على html، فتبدأ الحركة من جديد كل إطار وتزحف الصفحة نحو 10 ثوانٍ على iPhone.
- الآن: body.ai-page مثبتة (fixed) وتتبع visualViewport عبر --app-h و--app-top مثل الدردشة، بلا أي scrollTo. وعلى iPhone وiPad لمس مربع السؤال الفارغ يركّز بـ preventScroll (خيار pinned في ai-chat.js) فلا تُزاح الصفحة أصلاً.
- الإصدار ai-chat.js وai-modal.css وassistant-page.js ?v=ai183 وV = "medixa-ai183". فحص: tests/assistant_keyboard_check.cjs (ضمن npm test). لوحة مفاتيح iOS الحقيقية لا تُختبر من هنا.

## المساعد: قائمة + قصيرة (2026-12-23، بطلب محمد بتسجيل شاشة: «القائمه فيها تفاصيل كثيره ومعقده جدا على الطلاب»)
- 4 صفوف قبل اختيار المحاضرة: اختر محاضرة، أرفق صورة، مذاكرتي ‹، لغة الشرح ‹ (وللمشرف «المصدر ولغة الشرح»). بعد اختيارها تظهر فوقها: اختبرني، بطاقات، ورقة مذاكرة. لا صفوف معطّلة ولا عناوين كثيرة؛ أي أداة جديدة تدخل صفحة داخلية (studyMenu أو answerMenu) لا القائمة الأولى.
- أدوات المشرف الخمس في القائمة الجانبية (☰ ثم «أدوات المشرف»، adminMenu في ai-chat.js)، لا في +. زر «المصدر: …» تحت مربع السؤال يفتح صفحة المصدر مباشرة.
- القائمة تظهر فوق صندوق الكتابة لا فوقه (--ai-menu-b يُحسب عند الفتح). الإصدار ai-chat.js وai-modal.css وi18n.js ?v=ai184 وV = "medixa-ai185".

## مكان اللوحة داخل القارئ (2026-12-24، ap221، بطلب محمد — لم يُنشر بعد)
- يلغي وصف المكان أعلاه. «العريض» = `(min-width:900px) and (orientation:landscape)`: عمود بجانب الصفحة تحت شريط الأدوات وشريط الألوان، و`main#pages` يأخذ هامشاً فيعيد القارئ قياس الصفحات (الرسم محفوظ بنسب الصفحة فلا يتحرك). مقبض للعرض (300 إلى نصف الشاشة)، زر ⇆ للجانب، زر تصغير إلى زر عائم.
- غير ذلك: لوحة سفلية بثلاثة ارتفاعات تُسحب من رأسها، فوق شريط الرسم السفلي على الهاتف، وأسفل شريط الألوان على iPad بالطول. السحب بعيداً للأسفل يصغّرها. `main#pages` يأخذ حشوة سفلية بارتفاعها.
- z-index للوحة 15 (تحت شريط الرسم 17) لتبقى قوائمه فوقها.
- يُحفظ الجانب والعرض والارتفاع في `medixa.studio.assist.v1`، ولا تُفتح اللوحة وحدها.
- الفحص: `tests/studio_ai_panel_browser.py`. لم يُجرَّب على جهاز حقيقي.
- المتبقي من الطلب بعد موافقة محمد: عرض الجواب (خلاصة وأقسام تُطوى) وتمييز المصطلحات من data/study دون طلبات تلقائية.
