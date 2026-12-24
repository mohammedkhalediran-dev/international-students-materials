# مقارنة النماذج المجانية

**لم تُجرَ مقارنة جديدة في هذه الجلسة.** لا توجد مفاتيح نماذج هنا، ولا أستطيع تشغيل أي نموذج حي.

المتاح في الكود (`PROVIDERS` و`MED_TARGETS` في `assistant.js` و`assistant-eval.js`):
- Gemini: gemini-flash-latest، gemini-flash-lite-latest (حصة يومية نحو 20 و500 طلب حسب الخطة).
- Groq: openai/gpt-oss-120b، و llama-3.3-70b احتياطياً (نحو 100 طلب يومياً).
- Workers AI: gpt-oss-120b، gpt-oss-20b، gemma-4-26b، llama-4-scout، qwen3.8-27b، llama-3.3-70b. الحصة: 10,000 neuron يومياً مشتركة، وقد نفدت.

الترتيب الحالي (Gemini Flash-Lite أولاً للنص) مبني على فحص 22 ديسمبر، وليس على مقارنة شاملة.

لتنفيذ المقارنة: `api/assistant/eval?set=medtargets` ثم `set=med` لكل نموذج، بحساب المشرف. النتائج تُحفظ في `ai_eval_runs`.
