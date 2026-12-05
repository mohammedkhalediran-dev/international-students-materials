# مختبر التشريح (نسخة MEDIXA من Speed Anatomy)

محمد صاحب Speed Anatomy وبناها. «مختبر التشريح» نسخة منها داخل MEDIXA على المسار `/anatomy/`، وتُفتح من بطاقة «مختبر التشريح» في أدوات الدراسة.

## من يملك ماذا
| الملف | لمن | الاستيراد |
|---|---|---|
| `site/anatomy/index.html` | MEDIXA: الاسم «مختبر التشريح»، زر «‹ MEDIXA» للرجوع، تحميل اللعبة من `game/manifest.json` | لا يلمسه |
| `site/anatomy/progress.js` | MEDIXA: الدخول (يحوّل إلى login.html) وحفظ التقدّم في الحساب `/api/anatomy/progress` | لا يلمسه |
| `site/anatomy/anatomy.css`، `icon.svg`، `apple-icon.png` | MEDIXA | لا يلمسها |
| `functions/_lib/anatomy.js` + `migrations/0016_anatomy.sql` | MEDIXA: جدول `anatomy_progress` (صف لكل طالب) | لا يلمسها |
| `site/anatomy/game/**` | **مستورد** من Speed Anatomy (+ `manifest.json` و`markup.html`) | يُستبدل كله |
| `tools/anatomy-lab/patches.json` | تعديلات MEDIXA على الملفات المستوردة (المسارات، الصور المحلية، اسم المشاركة) | تُطبَّق بعد كل استيراد |

لا تعدّل `site/anatomy/game/` يدوياً: كل تعديل دائم يُكتب في `patches.json` حتى لا يضيع في التحديث التالي.

## تحديث من إصدار جديد
```
tools/anatomy-lab/update.sh --url https://speedanatomy.app         # من الموقع المنشور
tools/anatomy-lab/update.sh --dist <مجلد الكود> --dist <مجلد النماذج>  # من ملفات الإصدار المبني
```
يضيف `--push` لرفع الفرع. السكربت:
1. ينشئ فرع مراجعة `anatomy-import/<التاريخ>`.
2. يستورد ملفات اللعبة والنماذج والصور (المصغّرات وشرائح الدماغ يعرف أسماءها بتشغيل اللعبة)، ويطبّق `patches.json`، ويفشل إن بقي رابط إلى speedanatomy.app أو إن لم يجد نصاً مطلوباً.
3. يشغّل الفحوص: `tests/anatomy_api_check.mjs` و`tests/tools_api_check.mjs` و`tests/anatomy_lab_check.py` (المتصفح مع حجب speedanatomy.app، والصور، والاسم، وزر الرجوع، واستعادة تقدّم محفوظ من الإصدار السابق `tests/fixtures/anatomy_progress_v1.json` في جلسة ثانية للحساب نفسه).
4. يحفظ commit في الفرع. **النشر بعد المراجعة فقط** (دمج الفرع ثم الرفع المعتاد).

مستودع المصدر الأصلي (`web/game-src`) غير متاح هنا؛ إن توفر يُبنى ثم يُستورد ناتجه بـ`--dist`.
إن غيّر إصدار جديد مفتاح التخزين `bonetype.v2` أو شكله فسيفشل فحص الاستعادة: يجب حينها إضافة تحويل في progress.js قبل النشر.
