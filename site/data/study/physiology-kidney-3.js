/*
  data/study/physiology-kidney-3.js
  ----------------------------------------------------------------
  شرح مخزّن لمحاضرة: Physiology of Kidney، المحاضرة 3 (Renal Tubular Reabsorption and Secretion).
  المصدر الأول: ملف ملاحظات الدكتور (22 صفحة)، وأرقام الصفحات pages هي صفحات هذا الملف.
  المصدر الثاني: Guyton & Hall 2026، الفصل 28 (المرفوع مع المحاضرة). كل معلومة فيها أرقام أو شرح من Guyton
  وليس في ملف الدكتور عليها src: "guyton"، وتظهر للطالب بعلامة. المعادلات والقيم التي كانت صوراً في ملف الدكتور أُخذت من Guyton وعليها العلامة نفسها.
  check: true = فيها سطر شرح من خارج الملفين (فهم فسيولوجي معروف لكنه غير مكتوب فيهما)، وتظهر بعلامة.

  كتبه Claude بطلب محمد (23 ديسمبر 2026)، ويُنشر بعد قراءته وموافقته.

  قواعد الكتابة (يتحقق منها tests/data_check.js):
    - en: الجملة الإنجليزية من المادة، وتظهر في سطر مستقل.
    - ar و why و steps و clinical و confuse و exam و trick: عربي فقط بلا أي حرف لاتيني.
    - لكل معلومة (fact) حيلة حفظ (trick). والسطور الأخرى اختيارية: تُكتب فقط حين يوجد شيء حقيقي يقال.
    - words: الكلمات الصعبة مع نطقها بحروف عربية، مقسوماً بشرطة إلى جزأين (ثلاثة للكلمة الطويلة).
    - quiz: أسئلة اختيار من متعدد بالإنجليزية (لغة الامتحان)، وanswer رقم الخيار الصحيح بدءاً من 0، وwhy السبب بالعربية.
*/
window.STUDY = window.STUDY || {};
STUDY["physiology-kidney-3"] = {
  deep: true,
  topics: [
    {
      id: "t1",
      pages: [1, 2],
      term: "Three basic processes of urine formation",
      title: "الترشيح وإعادة الامتصاص والإفراز: لماذا لا نفقد ما ترشّحه الكلية؟",
      summary: "الكبيبة ترشّح كمية ضخمة بلا تمييز تقريباً، والأنابيب تختار ما تعيده. البول هو الفرق الصغير بين رقمين كبيرين، فأي تغيّر صغير في إعادة الامتصاص يغيّر البول كثيراً.",
      words: [
        { en: "Reabsorption", pron: "ري-أبزورب-شن" },
        { en: "Secretion", pron: "سي-كريشن" },
        { en: "Glomerulus", pron: "غلو-ميريولس" },
        { en: "Dehydrated", pron: "دي-هايدريتد" },
        { en: "Excretion", pron: "إكس-كريشن" }
      ],
      facts: [
        {
          en: "The glomerulus filters a large amount of fluid from the blood. However, we do not lose all this filtered fluid in the urine. If we did, we would rapidly become severely dehydrated.",
          ar: "الكبيبة ترشّح كمية كبيرة جداً من سوائل الدم، لكننا لا نخسر هذا الراشح في البول، ولو خسرناه لجفّ الجسم بسرعة وبشدة.",
          why: "الكبيبة ترشّح نحو 180 لتراً في اليوم، وحجم البلازما كله نحو 3 لترات فقط. أي أن البلازما تُرشَّح نحو 60 مرة في اليوم، فلو لم يُستعد الراشح لفقدنا البلازما كلها في أقل من نصف ساعة.",
          trick: "الكبيبة تفرغ الخزان كله ستين مرة في اليوم، والأنابيب تعيد ملأه كل مرة.",
          src: "guyton"
        },
        {
          en: "The renal tubules solve this problem. They return most of the useful substances and water to the blood. At the same time, they transfer some unwanted substances from the blood into the tubular fluid.",
          ar: "الأنابيب الكلوية تحل المشكلة: تعيد معظم المواد المفيدة والماء إلى الدم، وفي الوقت نفسه تنقل بعض المواد غير المرغوبة من الدم إلى سائل الأنبوب.",
          confuse: "إعادة الامتصاص اتجاهها من الأنبوب إلى الدم، والإفراز اتجاهه من الدم إلى الأنبوب. والإفراز هنا غير الإخراج: الإخراج هو ما يخرج في البول في النهاية.",
          trick: "الأنبوب موظف استلام وتسليم: يستلم من البول ما ينفع ويعيده للدم، ويسلّم البول ما يضر من الدم."
        },
        {
          en: "Urinary excretion = Glomerular filtration − Tubular reabsorption + Tubular secretion",
          ar: "معادلة الإخراج: ما يخرج في البول يساوي ما رُشِّح، ناقص ما أُعيد امتصاصه، زائد ما أُفرز.",
          why: "كل مادة في البول جاءت من طريقين فقط: الراشح الكبيبي أو الإفراز الأنبوبي، وما أُعيد منها إلى الدم يُطرح من المجموع.",
          exam: "إذا أعطاك السؤال كمية مرشّحة وكمية مُخرجة لمادة، فالفرق يخبرك هل أُعيد امتصاصها (المُخرج أقل) أم أُفرزت (المُخرج أكثر).",
          trick: "رُشِّح، ناقص ما رجع، زائد ما أُضيف.",
          src: "guyton"
        },
        {
          en: "Imagine that the kidneys filter 180 grams of glucose every day. Under normal conditions, almost all this glucose is reabsorbed into the blood. Therefore, almost no glucose appears in the urine.",
          ar: "الكليتان ترشّحان نحو 180 غراماً من الغلوكوز يومياً، ويعود كله تقريباً إلى الدم، فلا يظهر غلوكوز في البول تقريباً.",
          steps: [
            "الكمية المرشّحة تساوي معدل الترشيح الكبيبي ضرب تركيز المادة في البلازما.",
            "معدل الترشيح نحو 180 لتراً في اليوم، وغلوكوز البلازما نحو 1 غرام في اللتر.",
            "إذن المرشَّح نحو 180 ضرب 1، أي 180 غراماً في اليوم، ويُعاد 180 غراماً، فيبقى صفر للبول."
          ],
          trick: "180 لتراً ضرب غرام واحد يساوي 180 غراماً، وكلها ترجع.",
          src: "guyton"
        },
        {
          en: "The amount of a substance filtered by the kidneys is not necessarily equal to the amount excreted in the urine. The final urinary excretion depends on how much of that substance is reabsorbed and how much is secreted.",
          ar: "ما ترشّحه الكلية من مادة لا يساوي بالضرورة ما يخرج منها في البول؛ الإخراج النهائي يتحدد بمقدار ما أُعيد امتصاصه وما أُفرز.",
          exam: "سؤال شائع: مادة مرشّحة 100 وحدة ومُخرجة 20 وحدة، فصافي إعادة امتصاصها 80. ومادة مرشّحة 100 ومُخرجة 150، فصافي إفرازها 50.",
          trick: "المدخل ليس المخرج؛ الأنبوب في الوسط يقرر."
        },
        {
          en: "Sodium is the major cation of extracellular fluid. Its balance strongly influences extracellular fluid volume, blood pressure, and water distribution.",
          ar: "الصوديوم هو الأيون الموجب الرئيسي في السائل خارج الخلايا، وتوازنه يتحكم بقوة في حجم هذا السائل وضغط الدم وتوزّع الماء.",
          why: "الماء يتبع الصوديوم بالتناضح، فحيث يذهب الصوديوم يذهب الماء معه. لذلك فإن كمية الصوديوم في الجسم هي التي تحدد حجم السائل خارج الخلايا، وهذا الحجم يحدد ضغط الدم.",
          clinical: "لهذا تُعطى مدرّات البول التي تمنع إعادة امتصاص الصوديوم لعلاج ارتفاع ضغط الدم والوذمة: تخرج الصوديوم، فيخرج الماء معه.",
          trick: "الصوديوم سائق والماء راكب: أينما ذهب السائق ذهب الراكب."
        },
        {
          en: "A 10% decrease in tubular reabsorption, from 178.5 to 160.7 L/day, would increase urine volume from 1.5 to 19.3 L/day (almost a 13-fold increase) if glomerular filtration rate remained constant.",
          ar: "لو نقصت إعادة الامتصاص 10% فقط، من 178.5 إلى 160.7 لتراً يومياً، والترشيح ثابت، لزاد البول من 1.5 إلى 19.3 لتراً، أي نحو 13 ضعفاً.",
          steps: [
            "الطبيعي: يُرشَّح 180 لتراً ويُعاد 178.5، فيبقى 1.5 لتر بول.",
            "نقص الإعادة 10%: يُعاد 160.7 بدل 178.5.",
            "البول الجديد 180 ناقص 160.7، أي 19.3 لتراً، وهذا نحو 13 ضعف 1.5."
          ],
          why: "البول هو باقي طرح رقمين كبيرين متقاربين، فتغيّر صغير في أحدهما يصير كبيراً جداً في الباقي. ولهذا تكون الكلية حريصة على أن يتغير الترشيح وإعادة الامتصاص معاً، فلا يتأرجح البول.",
          clinical: "في السكري الكاذب تفشل استعادة الماء في آخر الأنابيب، والترشيح طبيعي، فيخرج المريض لترات كثيرة من بول مخفف ويعطش بشدة.",
          trick: "راتبك 180 ومصروفك 178.5؛ إن نقص المصروف قليلاً تضاعف ما يبقى في جيبك ثلاث عشرة مرة.",
          src: "guyton"
        },
        {
          en: "Unlike glomerular filtration, which is relatively nonselective, tubular reabsorption is highly selective. Glucose and amino acids are almost completely reabsorbed; sodium, chloride, and bicarbonate are highly reabsorbed at variable rates; urea and creatinine are poorly reabsorbed.",
          ar: "الترشيح غير انتقائي تقريباً، أما إعادة الامتصاص فانتقائية جداً: الغلوكوز والأحماض الأمينية تعود كلها تقريباً، والصوديوم والكلوريد والبيكربونات تعود بنسب عالية تتغير حسب حاجة الجسم، واليوريا والكرياتينين يعود منهما قليل أو لا شيء.",
          why: "غشاء الكبيبة يميز المواد بالحجم والشحنة فقط، فيمر الغلوكوز المفيد واليوريا الضارة معاً لأنهما صغيران. أما الأنبوب فلكل مادة فيه ناقل خاص، فيستطيع أن يعيد ما يحتاجه الجسم ويترك الباقي.",
          steps: [
            "من جدول الكتاب: الغلوكوز يُعاد 100%، والبيكربونات أكثر من 99.9%، والصوديوم 99.4%، والكلوريد 99.1%.",
            "البوتاسيوم 87.8%، واليوريا 50%، والكرياتينين صفر."
          ],
          clinical: "لأن الكرياتينين لا يُعاد امتصاصه تقريباً نستعمله لتقدير معدل الترشيح. وفي الجفاف يُعاد امتصاص اليوريا أكثر مع الماء، فترتفع يوريا الدم أكثر من الكرياتينين.",
          exam: "لماذا تستطيع الكلية أن تغيّر إخراج الصوديوم دون أن تغيّر إخراج الغلوكوز؟ لأن لكل مادة ناقلها الخاص، فتُضبط كل مادة وحدها.",
          trick: "الغذاء يعود كله، والملح يعود بحساب، والزبالة تخرج.",
          src: "guyton"
        }
      ],
      quiz: [
        {
          q: "Daily GFR is 180 L and tubular reabsorption falls from 178.5 L to 171 L while GFR stays constant. What is the new urine volume?",
          options: ["1.5 L/day", "4.5 L/day", "9 L/day", "19.3 L/day"],
          answer: 2,
          why: "البول يساوي المرشَّح ناقص المُعاد: 180 ناقص 171 يساوي 9 لترات، أي 6 أضعاف الطبيعي مع أن الإعادة نقصت نحو 4% فقط."
        },
        {
          q: "A substance is freely filtered at 100 mg/min and its urinary excretion is 150 mg/min. What does this tell you?",
          options: ["It is only filtered", "It undergoes net reabsorption", "It undergoes net tubular secretion", "It is bound to plasma proteins"],
          answer: 2,
          why: "المُخرج أكبر من المرشَّح، فلا بد أن الأنبوب أضاف 50 ملغ في الدقيقة من الدم، وهذا صافي إفراز."
        },
        {
          q: "Why can the kidney change sodium excretion without changing glucose excretion?",
          options: ["Glomerular filtration is selective for sodium", "Each substance has its own tubular transport system", "Glucose is not filtered", "Sodium is not reabsorbed"],
          answer: 1,
          why: "الترشيح غير انتقائي، والانتقاء يحدث في الأنبوب حيث لكل مادة ناقل خاص، فتُضبط كل مادة وحدها."
        }
      ]
    },
    {
      id: "t2",
      pages: [2, 3],
      term: "Two barriers and two pathways of tubular reabsorption",
      title: "كيف تعبر المادة من الأنبوب إلى الدم؟ حاجزان وطريقان",
      summary: "المادة تعبر أولاً جدار الأنبوب إلى السائل الخلالي، إما من خلال الخلية أو من بين الخلايا، ثم تدخل الشعيرات المحيطة بالأنبوب. الخطوة الثانية سهلة لأن دم هذه الشعيرات يسحب السائل إليه.",
      words: [
        { en: "Epithelium", pron: "إبي-ثيليوم" },
        { en: "Interstitial fluid", pron: "إنترس-تيشل فلويد" },
        { en: "Peritubular capillaries", pron: "بيري-تيوبيولر كابيلاريز" },
        { en: "Transcellular", pron: "ترانس-سيليولر" },
        { en: "Paracellular", pron: "بارا-سيليولر" },
        { en: "Tight junctions", pron: "تايت-جنكشنز" }
      ],
      facts: [
        {
          en: "For a substance to return from the tubular fluid to the blood, it must pass through two major barriers: (1) across the tubular epithelial cells or between them, from the tubular lumen into the renal interstitial fluid; (2) from the renal interstitial fluid into the peritubular capillaries.",
          ar: "لكي تعود المادة من سائل الأنبوب إلى الدم تعبر حاجزين: أولاً جدار الأنبوب، عبر خلاياه أو من بينها، إلى السائل الخلالي في الكلية؛ وثانياً من السائل الخلالي إلى الشعيرات المحيطة بالأنبوب.",
          trick: "خلية، ثم ممر، ثم دم.",
          page: 2
        },
        {
          en: "Water and solutes are transported from the interstitial fluid into the peritubular capillaries by ultrafiltration (bulk flow) mediated by hydrostatic and colloid osmotic forces. The peritubular capillaries behave like the venous ends of most other capillaries because there is a net reabsorptive force.",
          ar: "الماء والمواد الذائبة تنتقل من السائل الخلالي إلى الشعيرات المحيطة بالأنبوب بالجريان الجماعي، وتحركها قوى الضغط المائي والضغط الغرواني. وهذه الشعيرات تشبه النهاية الوريدية لأي شعيرة، لأن محصلة القوى فيها تسحب السائل إلى الداخل.",
          why: "الدم الذي يصل هذه الشعيرات خرج لتوّه من الكبيبة: فقد نحو خُمس ماء بلازمته في الترشيح وبقيت بروتيناته كلها، فارتفع ضغطه الغرواني. ومرّ قبلها بالشريّن الصادر الضيق، فانخفض ضغطه المائي. ضغط غرواني عالٍ مع ضغط مائي منخفض يعني سحب السائل إلى الدم.",
          clinical: "لهذا يرتبط الترشيح بإعادة الامتصاص: كلما زاد ما تُرشّحه الكبيبة زاد تركيز البروتين في الدم الخارج منها، فزاد ما تسحبه الشعيرات المحيطة بالأنبوب.",
          trick: "الدم الخارج من الكبيبة عطشان: فقد ماءه واحتفظ ببروتينه، فيشرب ما يجده حوله.",
          src: "guyton"
        },
        {
          en: "Transcellular pathway: substances pass through the epithelial cell, crossing its apical and basolateral membranes. Paracellular pathway: substances pass between adjacent epithelial cells through the tight junctions and intercellular spaces.",
          ar: "الطريق عبر الخلية: تدخل المادة الخلية من غشائها المواجه للأنبوب وتخرج من غشائها المواجه للدم. والطريق بين الخلايا: تمر المادة بين خليتين متجاورتين عبر الوصلات المحكمة والمسافات بين الخلايا.",
          confuse: "عبر الخلية يحتاج ناقلين، واحداً في كل غشاء، ويمكن أن يكون نشطاً. أما بين الخلايا فلا ناقل فيه، والمادة تتبع فرق التركيز أو الشحنة أو تُسحب مع الماء.",
          exam: "إذا ذكر السؤال الوصلات المحكمة فالحديث عن الطريق بين الخلايا، وإذا ذكر غشاءين ومضخة فالحديث عن الطريق عبر الخلية.",
          trick: "عبر الخلية يدخل من الباب ويخرج من الباب الآخر، وبين الخلايا يمشي في الزقاق بين البيوت.",
          page: 3
        },
        {
          en: "Sodium can be reabsorbed through both pathways. Water can also pass through both pathways, particularly in the proximal tubule.",
          ar: "الصوديوم يُعاد امتصاصه بالطريقين معاً، والماء كذلك يمر بالطريقين، وخصوصاً في الأنبوب القريب.",
          why: "في الأنبوب القريب تكون الوصلات بين الخلايا رخوة، فيمر الماء بين الخلايا بكثرة، ويحمل معه أيونات ذائبة مثل الصوديوم والبوتاسيوم والمغنيسيوم والكلوريد، وهذا يسمى السحب مع الماء.",
          trick: "الصوديوم والماء لا يلتزمان بطريق واحد: يدخلان من الباب ومن الزقاق.",
          page: 3
        },
        {
          en: "The permeability of the tight junctions differs along the nephron. The proximal tubule has relatively leaky junctions, while the distal nephron has much tighter junctions.",
          ar: "نفاذية الوصلات المحكمة تختلف على طول الكُلْيون: في الأنبوب القريب رخوة نسبياً، وفي الأجزاء البعيدة محكمة جداً.",
          why: "في الكتاب أن نفاذية الطريق بين الخلايا تنقص أكثر من 100 مرة من الأنبوب القريب إلى القناة الجامعة، بسبب اختلاف بروتينات الوصلة مثل الكلودينات. البداية رخوة لتسمح بإعادة كميات ضخمة بسرعة، والنهاية محكمة حتى لا يتسرب شيء بعد أن تضبط الهرمونات كل ذرة.",
          clinical: "في الطرف الصاعد السميك لعروة هنلي تتحكم الكلودينات في امتصاص الكالسيوم والمغنيسيوم بين الخلايا، ويضبطها مستقبل استشعار الكالسيوم.",
          confuse: "الأنبوب القريب يعيد الكمية الكبيرة بلا ضبط دقيق، والأجزاء البعيدة تعيد القليل لكن بدقة وتحت سيطرة الهرمونات.",
          trick: "البداية غربال واسع للكميات، والنهاية مصفاة ناعمة للضبط.",
          page: 3
        }
      ],
      quiz: [
        {
          q: "Why is there a net reabsorptive force in the peritubular capillaries?",
          options: ["High hydrostatic and low colloid osmotic pressure", "Low hydrostatic and high colloid osmotic pressure", "Active pumping of water into the capillaries", "Absence of plasma proteins in the capillary blood"],
          answer: 1,
          why: "الدم القادم من الكبيبة فقد جزءاً من مائه فارتفع تركيز بروتينه، ومرّ بالشريّن الصادر فانخفض ضغطه المائي، والنتيجة قوة تسحب السائل إلى الشعيرات."
        },
        {
          q: "Which statement about the paracellular pathway is correct?",
          options: ["It crosses the apical and basolateral membranes", "Its permeability is highest in the collecting duct", "It is controlled by tight junction proteins such as claudins", "It always requires ATP"],
          answer: 2,
          why: "الطريق بين الخلايا يمر بالوصلات المحكمة، وبروتيناتها مثل الكلودينات تحدد ما يمر، ونفاذيته أعلى ما تكون في الأنبوب القريب لا في القناة الجامعة."
        },
        {
          q: "If GFR rises and the fraction of plasma filtered increases, what happens to peritubular capillary reabsorption?",
          options: ["It decreases because oncotic pressure falls", "It increases because oncotic pressure rises", "It does not change", "It stops because hydrostatic pressure rises"],
          answer: 1,
          why: "كلما رُشّح ماء أكثر من البلازما تركّزت البروتينات في الدم الخارج من الكبيبة، فارتفع ضغطه الغرواني وزاد سحب السائل إلى الشعيرات المحيطة بالأنبوب."
        }
      ]
    },
    {
      id: "t3",
      pages: [3, 4, 5],
      term: "Active transport: primary and secondary",
      title: "النقل النشط: مضخة الصوديوم والبوتاسيوم تشحن البطارية، والنواقل الأخرى تستعملها",
      summary: "المضخة على الغشاء المواجه للدم تخرج الصوديوم وتنفق الطاقة، فيبقى الصوديوم داخل الخلية قليلاً والخلية سالبة. هذا الفرق يجعل الصوديوم يندفع من الأنبوب إلى الخلية، ويجرّ معه الغلوكوز والأحماض الأمينية بلا طاقة مباشرة.",
      words: [
        { en: "Electrochemical gradient", pron: "إليكترو-كيميكال غريدينت" },
        { en: "Basolateral membrane", pron: "بيزو-لاترال ممبرين" },
        { en: "Apical membrane", pron: "أبي-كال ممبرين" },
        { en: "Sodium-potassium ATPase", pron: "صوديوم بوتاسيوم إي-تي-بييز" },
        { en: "Co-transport", pron: "كو-ترانسبورت" },
        { en: "Counter-transport", pron: "كاونتر-ترانسبورت" }
      ],
      facts: [
        {
          en: "Active transport moves substances against their electrochemical gradients. It requires energy.",
          ar: "النقل النشط ينقل المادة عكس فرق تركيزها وشحنتها، ولهذا يحتاج طاقة.",
          confuse: "فرق التركيز وحده لا يكفي للحكم؛ الأيون المشحون يتأثر أيضاً بشحنة الخلية. لهذا نقول فرق التركيز والشحنة معاً.",
          trick: "النشط يصعد الجبل فيحتاج وقوداً، والسلبي ينزل وحده.",
          page: 3
        },
        {
          en: "Primary active transport uses energy directly from ATP. The most important example is the sodium-potassium ATPase pump, located mainly on the basolateral membrane. It moves three sodium ions out of the cell and two potassium ions into the cell, and one ATP molecule is hydrolyzed.",
          ar: "النقل النشط الأولي يأخذ الطاقة مباشرة من جزيء الطاقة. وأهم مثال مضخة الصوديوم والبوتاسيوم على الغشاء المواجه للدم: تخرج ثلاثة أيونات صوديوم وتدخل أيوني بوتاسيوم، وتستهلك جزيء طاقة واحداً.",
          why: "المضخة على الغشاء المواجه للدم لا المواجه للأنبوب، لأن عملها أن تُخرج الصوديوم من الخلية إلى الدم. وبهذا تبقي الصوديوم داخل الخلية منخفضاً، فيصير دخول الصوديوم من الأنبوب إلى الخلية نزولاً سهلاً.",
          exam: "يُسأل عن مكان المضخة: على الغشاء المواجه للدم، في معظم أجزاء الأنبوب. ويُسأل عن العدد: ثلاثة صوديوم خارجاً واثنان بوتاسيوم داخلاً.",
          trick: "ثلاثة يخرجون واثنان يدخلون، والبطاقة جزيء طاقة واحد.",
          page: 4
        },
        {
          en: "This pump maintains a low intracellular sodium concentration. As a result, sodium tends to move from the tubular lumen into the cell through the apical membrane. This sodium gradient provides the energy for many other transport processes.",
          ar: "المضخة تبقي تركيز الصوديوم داخل الخلية منخفضاً، فيميل الصوديوم إلى الدخول من الأنبوب إلى الخلية عبر غشائها المواجه للأنبوب. وهذا الفرق في الصوديوم هو مصدر الطاقة لعمليات نقل كثيرة أخرى.",
          steps: [
            "من الكتاب: تركيز الصوديوم داخل الخلية نحو 12 ملي مكافئ في اللتر، وفي سائل الأنبوب نحو 140، فالفرق يدفع الصوديوم إلى الداخل.",
            "والمضخة تجعل داخل الخلية سالباً بنحو 70 ملي فولت، والسالب يجذب الصوديوم الموجب.",
            "فالصوديوم يدخل لسببين معاً: التركيز والشحنة."
          ],
          clinical: "إذا نقصت الطاقة في خلايا الأنبوب، كما في نقص التروية، تتوقف المضخة، فيتعطل امتصاص الصوديوم وكل ما يعتمد عليه.",
          trick: "المضخة تشحن البطارية، والصوديوم الداخل يصرفها على نقل غيره.",
          src: "guyton",
          page: 4
        },
        {
          en: "Other primary active transporters include hydrogen ATPase, hydrogen-potassium ATPase, and calcium ATPase.",
          ar: "ومن النواقل النشطة الأولية الأخرى: مضخة الهيدروجين، ومضخة الهيدروجين والبوتاسيوم، ومضخة الكالسيوم.",
          why: "كلها تأخذ طاقتها مباشرة من جزيء الطاقة، ولهذا هي أولية. ومضختا الهيدروجين مهمتان في آخر الكُلْيون لإفراز الحمض.",
          trick: "أربع مضخات أولية: صوديوم مع بوتاسيوم، وهيدروجين، وهيدروجين مع بوتاسيوم، وكالسيوم.",
          page: 5
        },
        {
          en: "In secondary active transport, the transporter does not use ATP directly. Instead, it uses the energy stored in an ion gradient, usually the sodium gradient created by the Na⁺/K⁺ ATPase pump.",
          ar: "النقل النشط الثانوي لا يستعمل جزيء الطاقة مباشرة، بل يستعمل الطاقة المخزونة في فرق تركيز أيون، وغالباً فرق الصوديوم الذي صنعته مضخة الصوديوم والبوتاسيوم.",
          why: "الصوديوم وهو ينزل مع فرقه إلى داخل الخلية يحرر طاقة، والناقل يستعمل هذه الطاقة ليصعد بمادة أخرى عكس فرقها. فالطاقة غير مباشرة: المضخة دفعت الثمن مسبقاً.",
          confuse: "النقل الثانوي نشط مع أنه لا يستهلك جزيء الطاقة بنفسه، لأنه ينقل مادة عكس فرقها. أما الانتشار الميسّر فينقل المادة مع فرقها، فهو سلبي.",
          trick: "الثانوي يركب مجاناً على تذكرة اشتراها غيره.",
          page: 5
        },
        {
          en: "Co-transport (symport): two substances move in the same direction. Counter-transport (antiport): two substances move in opposite directions.",
          ar: "النقل المشترك: مادتان تتحركان في الاتجاه نفسه. والنقل المعاكس: مادتان تتحركان في اتجاهين متعاكسين.",
          why: "في الأنبوب القريب ينقل ناقل الصوديوم والغلوكوز المادتين معاً إلى داخل الخلية، وهذا نقل مشترك. وينقل مبادل الصوديوم والهيدروجين الصوديوم إلى الداخل والهيدروجين إلى الأنبوب، وهذا نقل معاكس.",
          exam: "كثيراً ما يُعطى ناقل ويُسأل عن نوعه: الصوديوم مع الغلوكوز مشترك، والصوديوم مقابل الهيدروجين معاكس.",
          trick: "المشترك صديقان يمشيان معاً، والمعاكس تبادل أسرى عند الحدود.",
          src: "guyton",
          page: 5
        },
        {
          en: "Glucose reabsorption is secondary active transport, not primary active transport. The sodium gradient supplies the immediate energy for glucose uptake, while the Na⁺/K⁺ pump uses ATP to maintain that gradient.",
          ar: "إعادة امتصاص الغلوكوز نقل نشط ثانوي لا أولي: فرق الصوديوم يعطي الطاقة المباشرة لدخول الغلوكوز، ومضخة الصوديوم والبوتاسيوم تستهلك الطاقة لتحافظ على هذا الفرق.",
          steps: [
            "على الغشاء المواجه للأنبوب يدخل الغلوكوز مع الصوديوم عبر نواقل الصوديوم والغلوكوز.",
            "داخل الخلية يتجمع الغلوكوز بتركيز عالٍ.",
            "على الغشاء المواجه للدم يخرج الغلوكوز بالانتشار الميسّر نحو الدم، ويخرج الصوديوم بالمضخة."
          ],
          clinical: "أدوية مثبطات ناقل الصوديوم والغلوكوز من النوع الثاني تمنع دخول الغلوكوز في الأنبوب القريب، فيخرج الغلوكوز في البول، وتُستعمل في السكري من النوع الثاني وقصور القلب وبعض أمراض الكلى المزمنة.",
          exam: "فخ شائع: يُسأل هل امتصاص الغلوكوز نشط أولي؟ الجواب لا، هو نشط ثانوي، ومخرجه نحو الدم انتشار ميسّر.",
          trick: "الغلوكوز يدخل متعلقاً بيد الصوديوم، ويخرج وحده من الباب الخلفي.",
          page: 5
        }
      ],
      quiz: [
        {
          q: "A drug inhibits the basolateral Na⁺/K⁺ ATPase in proximal tubular cells. What happens to glucose reabsorption?",
          options: ["It increases", "It decreases because the sodium gradient collapses", "It is unchanged because glucose uses its own ATPase", "It is unchanged because glucose moves by simple diffusion"],
          answer: 1,
          why: "دخول الغلوكوز يعتمد على فرق الصوديوم، والمضخة هي التي تصنع هذا الفرق. إذا توقفت ارتفع الصوديوم داخل الخلية، فتوقف دخول الغلوكوز معه."
        },
        {
          q: "Which transport step moves glucose against its concentration gradient in the proximal tubule?",
          options: ["Glucose exit across the basolateral membrane", "Glucose entry with sodium across the apical membrane", "Glucose movement through tight junctions", "Glucose uptake by pinocytosis"],
          answer: 1,
          why: "الغلوكوز يدخل الخلية مع الصوديوم صعوداً عكس فرقه، ثم يخرج نحو الدم نزولاً مع فرقه بالانتشار الميسّر."
        },
        {
          q: "The Na⁺-H⁺ exchanger in the proximal tubule is an example of:",
          options: ["Primary active transport", "Co-transport", "Counter-transport", "Simple diffusion"],
          answer: 2,
          why: "الصوديوم يدخل الخلية والهيدروجين يخرج إلى الأنبوب، أي اتجاهان متعاكسان، وطاقته من فرق الصوديوم، فهو نقل معاكس ثانوي."
        }
      ]
    },
    {
      id: "t4",
      pages: [5, 6],
      term: "Passive transport, osmosis and pinocytosis",
      title: "النقل السلبي، والماء بالتناضح، والبروتين بالبلع الخلوي",
      summary: "ما ينزل مع فرقه لا يحتاج طاقة، مثل الكلوريد واليوريا. والماء لا مضخة له أبداً، بل يتبع المواد الذائبة. والبروتين الصغير المرشَّح أكبر من النواقل، فتبلعه الخلية في حويصلة.",
      words: [
        { en: "Diffusion", pron: "دي-فيوجن" },
        { en: "Osmosis", pron: "أوز-موسيس" },
        { en: "Pinocytosis", pron: "باينو-سايتو-سيس" },
        { en: "Endocytosis", pron: "إندو-سايتو-سيس" },
        { en: "Low-molecular-weight proteins", pron: "لو موليكيولر-ويت بروتينز" }
      ],
      facts: [
        {
          en: "Passive transport does not require direct energy from ATP. It occurs down a concentration or electrochemical gradient. Examples include diffusion of chloride and diffusion of urea.",
          ar: "النقل السلبي لا يحتاج طاقة مباشرة، ويحدث مع فرق التركيز أو فرق التركيز والشحنة. ومن أمثلته انتشار الكلوريد وانتشار اليوريا.",
          why: "الكلوريد سالب، فحين يخرج الصوديوم الموجب من الأنبوب يبقى سائل الأنبوب سالباً فيُدفع الكلوريد خلفه. واليوريا لا ناقل نشط لها هنا، لكن خروج الماء من الأنبوب يرفع تركيزها فيه، فتنتشر نحو الخارج وحدها.",
          confuse: "الانتشار الميسّر سلبي أيضاً مع أنه يستعمل ناقلاً، مثل خروج الغلوكوز من الخلية نحو الدم. المقياس هو اتجاه الحركة مع الفرق، لا وجود الناقل.",
          trick: "السلبي ينزل المنحدر وحده: الكلوريد يلحق الصوديوم، واليوريا تهرب حين يزدحم المكان بعد خروج الماء.",
          page: 5
        },
        {
          en: "Water is always reabsorbed passively by osmosis. It does not require an ATP-driven water pump.",
          ar: "الماء يُعاد امتصاصه دائماً بشكل سلبي بالتناضح، ولا توجد مضخة ماء تستهلك الطاقة.",
          why: "لا توجد في الجسم مضخة للماء أصلاً. الكلية تنقل المواد الذائبة، والماء يتبعها حيث توجد له قنوات. لذلك تتحكم الكلية في الماء بطريقين فقط: بعدد ما تنقله من مواد ذائبة، وبفتح قنوات الماء أو غلقها.",
          exam: "إذا سألك السؤال أي المواد يُعاد امتصاصها بالنقل النشط، فالماء ليس منها أبداً.",
          trick: "الماء لا يُحمَل، الماء يُغرى: ضع الملح في مكان يأتِ الماء إليه.",
          page: 6
        },
        {
          en: "The proximal tubule can reabsorb small amounts of filtered proteins by pinocytosis, a form of endocytosis. The protein attaches to the luminal membrane, enters the cell inside a vesicle, and is broken down into amino acids. These amino acids can then return to the blood.",
          ar: "الأنبوب القريب يستعيد كميات صغيرة من البروتين المرشَّح بالبلع الخلوي، وهو نوع من الإدخال الخلوي: يلتصق البروتين بغشاء الخلية المواجه للأنبوب، ويدخل في حويصلة، ثم يُهضم إلى أحماض أمينية تعود إلى الدم.",
          why: "جزيء البروتين أكبر من أن يمر عبر ناقل أو قناة، فتحيط به الخلية بغشائها وتسحبه إلى داخلها. وفي الكتاب أن هذه العملية تحتاج طاقة، فتُحسب من النقل النشط.",
          clinical: "إذا تضرر نظام استعادة البروتين في الأنبوب القريب ظهرت في البول بروتينات صغيرة الوزن الجزيئي، وهذه علامة على خلل الأنبوب القريب.",
          confuse: "بروتين البول من الكبيبة يكون كبيراً مثل الألبومين، لأن الغشاء المتضرر صار يمرره. أما بروتين البول من الأنبوب فيكون صغيراً، لأنه كان يُرشَّح طبيعياً ولم يعد يُستعاد.",
          trick: "البروتين لا يدخل من الباب، فالخلية تبتلعه كاملاً ثم تهضمه.",
          src: "guyton",
          page: 6
        }
      ],
      quiz: [
        {
          q: "A patient has proteinuria consisting mainly of low-molecular-weight proteins, with little albumin. Which segment is most likely damaged?",
          options: ["Glomerular basement membrane", "Proximal tubule", "Thick ascending limb", "Medullary collecting duct"],
          answer: 1,
          why: "البروتينات الصغيرة تُرشَّح طبيعياً ويستعيدها الأنبوب القريب بالبلع الخلوي، فظهورها وحدها يعني أن الاستعادة تعطلت. أما تلف الكبيبة فيمرر البروتين الكبير مثل الألبومين."
        },
        {
          q: "Which statement about renal water reabsorption is correct?",
          options: ["It uses a water-specific ATPase", "It always follows solute reabsorption by osmosis", "It occurs only in the collecting duct", "It is independent of membrane permeability"],
          answer: 1,
          why: "لا توجد مضخة ماء؛ الماء يتبع المواد الذائبة بالتناضح، وبشرط أن يكون الغشاء نافذاً له."
        }
      ]
    },
    {
      id: "t5",
      pages: [6, 7, 8],
      term: "Transport maximum (Tm) and renal threshold",
      title: "الحد الأقصى للنقل وعتبة الكلية: متى يظهر الغلوكوز في البول؟",
      summary: "عدد النواقل محدود، فإذا وصل إليها من المادة أكثر مما تحمله بقي الزائد في البول. الكلية تستطيع حمل نحو ثلاثة أضعاف حمل الغلوكوز الطبيعي، ويبدأ الغلوكوز بالظهور قبل أن تمتلئ النواقل كلها لأن بعض الكُلْيونات تمتلئ قبل غيرها.",
      words: [
        { en: "Transport maximum", pron: "ترانسبورت-ماكسيمم" },
        { en: "Renal threshold", pron: "رينال-ثريشولد" },
        { en: "Filtered load", pron: "فيلترد-لود" },
        { en: "Splay", pron: "سب-لي" },
        { en: "Glucosuria", pron: "غلوكو-سيوريا" },
        { en: "Gradient-time transport", pron: "غريدينت تايم-ترانسبورت" }
      ],
      facts: [
        {
          en: "Many tubular transport systems have a maximum capacity. When the amount of a substance delivered to the tubule becomes greater than the transport system can handle, the excess substance remains in the tubular fluid and appears in the urine. This maximum transport capacity is called the transport maximum (Tm).",
          ar: "كثير من أنظمة النقل في الأنبوب لها سعة قصوى. فإذا وصل إلى الأنبوب من المادة أكثر مما يستطيع النظام نقله، بقي الزائد في سائل الأنبوب وظهر في البول. هذه السعة القصوى تسمى الحد الأقصى للنقل.",
          why: "النقل يتم بنواقل بروتينية عددها محدود في الغشاء. حين تكون كلها مشغولة لا يزيد النقل مهما زاد تركيز المادة، تماماً كحافلة امتلأت مقاعدها.",
          trick: "حافلة مقاعدها محدودة: من لم يجد مقعداً نزل في البول.",
          page: 6
        },
        {
          en: "Guyton gives an average glucose transport maximum of approximately 375 mg/min. The amount of glucose filtered per minute is: filtered load = GFR × plasma glucose = 125 mL/min × 1 mg/mL = 125 mg/min. This is well below the transport maximum, so normally all filtered glucose can be reabsorbed.",
          ar: "الحد الأقصى لنقل الغلوكوز في الكليتين نحو 375 ملغ في الدقيقة. والمرشَّح منه في الدقيقة يساوي معدل الترشيح ضرب غلوكوز البلازما: 125 مل في الدقيقة ضرب 1 ملغ لكل مل، أي 125 ملغ في الدقيقة. وهذا أقل بكثير من الحد الأقصى، فيُستعاد كله طبيعياً.",
          steps: [
            "غلوكوز البلازما الطبيعي 100 ملغ في الديسيلتر، أي 1 ملغ في كل مل.",
            "المرشَّح يساوي 125 ضرب 1، أي 125 ملغ في الدقيقة.",
            "الحد الأقصى 375، و375 تقسيم 125 يساوي 3، فالكلية تتحمل نحو ثلاثة أضعاف الحمل الطبيعي."
          ],
          exam: "احسب المرشَّح دائماً بالضرب نفسه: لو صار غلوكوز البلازما 300 ملغ في الديسيلتر لصار المرشَّح 125 ضرب 3، أي 375 ملغ في الدقيقة، وهو الحد الأقصى بالضبط، فكل زيادة بعده تخرج في البول.",
          trick: "125 طبيعي، و375 سقف: ثلاثة أضعاف.",
          src: "guyton",
          page: 6
        },
        {
          en: "The renal threshold is the plasma concentration at which glucose first begins to appear in the urine. Guyton describes a threshold of approximately 200 mg/dL.",
          ar: "عتبة الكلية هي تركيز المادة في البلازما الذي يبدأ عنده ظهورها في البول. وعتبة الغلوكوز نحو 200 ملغ في الديسيلتر.",
          steps: [
            "عند 200 ملغ في الديسيلتر يصير المرشَّح نحو 125 ضرب 2، أي 250 ملغ في الدقيقة، وفي الكتاب أن قليلاً من الغلوكوز يبدأ بالظهور عنده.",
            "مع أن 250 أقل من الحد الأقصى 375."
          ],
          confuse: "العتبة تركيز في البلازما ووحدتها ملغ في الديسيلتر، والحد الأقصى كمية في الدقيقة ووحدتها ملغ في الدقيقة. لا تقارن بينهما مباشرة قبل أن تحوّل التركيز إلى حمل مرشَّح.",
          trick: "العتبة باب البيت عند 200، والسقف داخل البيت عند 375.",
          src: "guyton",
          page: 7
        },
        {
          en: "Glucose can begin to appear in the urine before the whole-kidney transport maximum is reached, because individual nephrons do not have exactly the same transport capacity. Some nephrons reach their maximum earlier than others. This gradual transition is called splay.",
          ar: "قد يبدأ الغلوكوز بالظهور في البول قبل أن تبلغ الكليتان كلهما الحد الأقصى، لأن الكُلْيونات ليست متساوية في سعتها: بعضها يمتلئ قبل غيره. وهذا الانتقال التدريجي يسمى الانحناء.",
          why: "الحد الأقصى رقم للكليتين كلهما، أي متوسط لنحو مليوني كُلْيون. الكُلْيون الأضعف سعةً، أو الذي يصله ترشيح أكثر، يمتلئ أولاً ويبدأ بتسريب الغلوكوز، والباقي ما زال يستعيد كل شيء.",
          exam: "إذا سُئلت لماذا عتبة الغلوكوز في الرسم أقل من نقطة الحد الأقصى، فالجواب: الانحناء، أي اختلاف سعة الكُلْيونات.",
          trick: "في الامتحان لا يرسب الصف كله دفعة واحدة؛ الضعفاء يرسبون أولاً.",
          page: 7
        },
        {
          en: "Glucosuria is an important finding in uncontrolled diabetes mellitus. However, the presence of glucose in urine does not always mean that the patient has diabetes. For example, SGLT2 inhibitors deliberately reduce glucose reabsorption in the proximal tubule, causing glucose to be excreted in urine.",
          ar: "ظهور الغلوكوز في البول علامة مهمة في السكري غير المنضبط، لكنه لا يعني دائماً أن المريض مصاب بالسكري. فمثبطات ناقل الصوديوم والغلوكوز من النوع الثاني تقلل استعادة الغلوكوز في الأنبوب القريب عمداً، فيخرج في البول.",
          why: "في السكري يرتفع غلوكوز الدم، فيزيد المرشَّح حتى يتجاوز الحد الأقصى. أما مع هذه الأدوية فغلوكوز الدم قد يكون طبيعياً، لكن النواقل نفسها معطلة.",
          clinical: "تُستعمل هذه الأدوية في السكري من النوع الثاني وفي قصور القلب وفي بعض أمراض الكلى المزمنة. والمريض الذي يتناولها يظهر الغلوكوز في بوله، فلا تقرأ ذلك على أنه سكري غير منضبط.",
          trick: "سكر في البول له طريقان: دم فاض، أو باب أُغلق.",
          page: 7
        },
        {
          en: "Guyton also lists transport maxima for substances such as phosphate, sulfate, amino acids, urate, lactate, and plasma proteins.",
          ar: "وللمواد الأخرى حدود قصوى للنقل أيضاً، مثل الفوسفات والكبريتات والأحماض الأمينية واليورات واللاكتات وبروتينات البلازما.",
          steps: [
            "من جدول الكتاب: الفوسفات 0.10 ملي مول في الدقيقة، والكبريتات 0.06، والأحماض الأمينية 1.5 ملي مول في الدقيقة.",
            "اليورات 15 ملغ في الدقيقة، واللاكتات 75 ملغ في الدقيقة، وبروتينات البلازما 30 ملغ في الدقيقة.",
            "وللإفراز حد أقصى كذلك: الكرياتينين 16 ملغ في الدقيقة، وحمض البارا أمينو هيبوريك 80 ملغ في الدقيقة."
          ],
          exam: "الحد الأقصى لا يخص إعادة الامتصاص وحدها؛ الإفراز بناقل له حد أقصى أيضاً.",
          trick: "كل ناقل له سقف، سواء كان يستلم أو يسلّم.",
          src: "guyton",
          page: 8
        },
        {
          en: "Not all tubular transport behaves like glucose transport. Some transport processes depend more on the electrochemical gradient, membrane permeability, and the time available for transport. This is called gradient-time transport. For example, sodium reabsorption in the proximal tubule is strongly influenced by the gradient and tubular flow rate rather than by a simple fixed transport maximum.",
          ar: "ليس كل نقل في الأنبوب مثل نقل الغلوكوز؛ بعضه يعتمد على فرق التركيز والشحنة ونفاذية الغشاء والوقت المتاح للنقل، ويسمى النقل المعتمد على الفرق والوقت. ومثاله إعادة امتصاص الصوديوم في الأنبوب القريب، التي تتأثر بالفرق وبسرعة جريان السائل في الأنبوب أكثر من تأثرها بسقف ثابت.",
          why: "في الكتاب أن سعة مضخة الصوديوم والبوتاسيوم في الأنبوب القريب أكبر بكثير مما يُستعاد فعلاً، لأن جزءاً من الصوديوم الذي يُضخ إلى الخارج يرتشح عائداً إلى الأنبوب من بين الخلايا. فالذي يحدد الصافي ليس المضخة بل هذا الارتشاح، وهو يعتمد على الفرق والوقت.",
          steps: [
            "كلما زاد تركيز الصوديوم في الأنبوب زادت استعادته.",
            "وكلما أبطأ الجريان بقي السائل وقتاً أطول، فاستُعيد منه أكثر."
          ],
          confuse: "الحد الأقصى سقف ثابت لا يتجاوزه النقل مهما زاد الحمل، أما النقل المعتمد على الفرق والوقت فلا سقف واضح له، ويتغير مع التركيز وسرعة الجريان.",
          trick: "الغلوكوز حافلة لها مقاعد، والصوديوم في القريب شاطئ: كلما طال بقاؤك امتصت الرمال ماءً أكثر.",
          src: "guyton",
          page: 8
        }
      ],
      quiz: [
        {
          q: "GFR is 125 mL/min and plasma glucose rises to 400 mg/dL. With a glucose Tm of 375 mg/min, what is the glucose excretion rate?",
          options: ["0 mg/min", "125 mg/min", "500 mg/min", "875 mg/min"],
          answer: 1,
          why: "المرشَّح 125 ضرب 4، أي 500 ملغ في الدقيقة. يُستعاد منه الحد الأقصى 375، فيخرج الباقي 125 ملغ في الدقيقة."
        },
        {
          q: "Why does glucose appear in urine at a plasma level below the level at which the whole-kidney Tm is reached?",
          options: ["Glucose is secreted by the distal tubule", "Splay: nephrons differ in their transport capacity", "GFR falls in hyperglycemia", "Glucose is not filtered freely"],
          answer: 1,
          why: "الحد الأقصى متوسط للكليتين، وبعض الكُلْيونات تمتلئ نواقلها قبل غيرها فتبدأ بتسريب الغلوكوز مبكراً، وهذا هو الانحناء."
        },
        {
          q: "A patient with normal blood glucose has glucose in the urine. Which drug could explain this?",
          options: ["Furosemide", "An SGLT2 inhibitor", "Spironolactone", "Probenecid"],
          answer: 1,
          why: "مثبطات ناقل الصوديوم والغلوكوز من النوع الثاني تعطل استعادة الغلوكوز في الأنبوب القريب، فيظهر في البول مع أن الدم طبيعي."
        },
        {
          q: "Proximal tubular sodium reabsorption is best described as:",
          options: ["Tm-limited transport", "Gradient-time transport", "Pinocytosis", "Purely paracellular diffusion"],
          answer: 1,
          why: "الصوديوم في القريب يُستعاد حسب الفرق والوقت المتاح، لأن جزءاً منه يرتشح عائداً، فلا سقف ثابت له كالغلوكوز."
        }
      ]
    },
    {
      id: "t6",
      pages: [8, 9],
      term: "Water reabsorption and its relationship with sodium",
      title: "الماء يتبع الصوديوم: قنوات الماء والسحب مع الماء ونقص الهرمون المضاد لإدرار البول",
      summary: "يخرج الصوديوم فيصنع فرقاً تناضحياً، ويتبعه الماء إن كان الغشاء نافذاً. في القريب القنوات مفتوحة دائماً، وفي آخر الكُلْيون لا تُفتح إلا بالهرمون المضاد لإدرار البول.",
      words: [
        { en: "Aquaporin-1", pron: "أكوا-بورين ون" },
        { en: "Solvent drag", pron: "سولفنت-دراغ" },
        { en: "Antidiuretic hormone", pron: "أنتي دايو-ريتك هورمون" },
        { en: "Diabetes insipidus", pron: "دايابيتيز-إنسيبيدس" }
      ],
      facts: [
        {
          en: "Water follows solute reabsorption by osmosis. When sodium and other solutes move from the tubular lumen into the interstitial fluid, they create an osmotic gradient. Water then moves in the same direction, provided that the tubular membrane is permeable to water.",
          ar: "الماء يتبع المواد الذائبة بالتناضح: حين يخرج الصوديوم وغيره من الأنبوب إلى السائل الخلالي يتكون فرق تناضحي، فيتحرك الماء في الاتجاه نفسه، بشرط أن يكون غشاء الأنبوب نافذاً للماء.",
          why: "خروج المواد الذائبة يجعل سائل الأنبوب أخف تركيزاً والسائل الخلالي أكثف، والماء ينتقل دائماً من الأخف إلى الأكثف.",
          exam: "حركة الماء تحتاج شرطين معاً: فرقاً تناضحياً ونفاذية. الطرف الصاعد السميك فيه فرق كبير لكنه لا ينفذ الماء، فلا يخرج منه ماء.",
          trick: "شرطان للماء: سبب يجذبه، وباب مفتوح.",
          page: 8
        },
        {
          en: "In the proximal tubule, water permeability is very high because of abundant aquaporin-1 channels and relatively permeable tight junctions. Water reabsorption is therefore closely coupled to sodium reabsorption.",
          ar: "في الأنبوب القريب نفاذية الماء عالية جداً بسبب كثرة قنوات الماء من النوع الأول ورخاوة الوصلات بين الخلايا، ولهذا ترتبط استعادة الماء فيه ارتباطاً وثيقاً باستعادة الصوديوم.",
          confuse: "قناة الماء من النوع الأول مفتوحة دائماً ولا تحتاج هرموناً، وهي في القريب. أما قناة الماء من النوع الثاني ففي آخر الكُلْيون، ولا تُدخَل إلى الغشاء إلا بأمر الهرمون المضاد لإدرار البول.",
          trick: "قناة الماء الأولى بابها مفتوح دائماً، والثانية لا تفتح إلا بإذن الهرمون.",
          page: 8
        },
        {
          en: "When water moves through the paracellular pathway, it can carry dissolved substances with it. This process is called solvent drag. For example, some sodium, potassium, and other ions can move between the cells along with reabsorbed water.",
          ar: "حين يمر الماء بين الخلايا يحمل معه بعض المواد الذائبة فيه، وهذا يسمى السحب مع الماء. فبعض الصوديوم والبوتاسيوم وأيونات أخرى تنتقل بين الخلايا مع الماء المستعاد.",
          why: "الماء الجاري بكثرة بين الخلايا في القريب يجرف معه ما ذاب فيه، كما يجرف النهر الرمل. ولهذا يحدث السحب مع الماء حيث تكون الوصلات رخوة، أي في القريب أكثر من غيره.",
          trick: "النهر يجرف ما فيه: الماء بين الخلايا يأخذ الأيونات معه.",
          page: 9
        },
        {
          en: "If ADH is absent or ineffective, the late distal tubules and collecting ducts cannot reabsorb sufficient water. The patient produces large volumes of dilute urine. This is the basic physiological mechanism of diabetes insipidus.",
          ar: "إذا غاب الهرمون المضاد لإدرار البول أو لم يعمل، لا تستطيع الأنابيب البعيدة المتأخرة والقنوات الجامعة استعادة ما يكفي من الماء، فيخرج المريض كميات كبيرة من بول مخفف. وهذه هي الآلية الأساسية للسكري الكاذب.",
          why: "بلا هذا الهرمون تبقى هذه الأجزاء غير نافذة للماء، فيمر الماء الذي وصلها إلى البول كما هو. وتذكّر حساب الصفحة الأولى: نقص صغير في استعادة الماء يضاعف البول أضعافاً.",
          confuse: "غياب الهرمون نوع، وعدم عمله مع وجوده نوع آخر: الأول مشكلة في إفرازه، والثاني مشكلة في استجابة الكلية له. والنتيجة واحدة في الحالتين: بول كثير مخفف.",
          clinical: "سكري هنا يعني البول الكثير لا السكر؛ بول مريض السكري الكاذب لا غلوكوز فيه، وهو مخفف جداً.",
          trick: "بلا مفتاح الهرمون تبقى أبواب الماء الأخيرة مغلقة، فيخرج الماء كله.",
          page: 9
        }
      ],
      quiz: [
        {
          q: "Which feature allows water reabsorption in the proximal tubule without ADH?",
          options: ["Aquaporin-2 inserted by ADH", "Aquaporin-1 channels and leaky tight junctions", "An active water pump", "The thick ascending limb's NKCC2"],
          answer: 1,
          why: "قنوات الماء من النوع الأول في القريب مفتوحة دائماً، والوصلات رخوة، فيتبع الماء الصوديوم بلا حاجة إلى هرمون."
        },
        {
          q: "A patient passes large volumes of very dilute urine without glucose. The most likely mechanism is:",
          options: ["Glucose exceeding its Tm", "Failure of ADH action in the collecting ducts", "Increased NKCC2 activity", "Excess aldosterone"],
          answer: 1,
          why: "البول الكثير المخفف بلا غلوكوز يعني أن آخر الكُلْيون لا يستعيد الماء، وهذا يحدث حين يغيب الهرمون المضاد لإدرار البول أو لا يعمل."
        }
      ]
    },
    {
      id: "t7",
      pages: [9, 10],
      term: "Reabsorption of chloride, urea, and creatinine",
      title: "الكلوريد يتبع الصوديوم، واليوريا نصفها يعود، والكرياتينين لا يعود",
      summary: "الكلوريد يُستعاد سلبياً في القريب ونشطاً بعده. اليوريا يعود نصفها لأن الماء يخرج قبلها فيرتفع تركيزها. والكرياتينين لا يعود تقريباً، ولهذا يصلح لتقدير معدل الترشيح.",
      words: [
        { en: "Cotransporter", pron: "كو-ترانسبورتر" },
        { en: "Chloride", pron: "كلو-رايد" },
        { en: "Urea", pron: "يو-ريا" },
        { en: "Creatinine", pron: "كريا-تينين" }
      ],
      facts: [
        {
          en: "Chloride is reabsorbed through both passive and active mechanisms. In the proximal tubule, sodium reabsorption creates electrical and concentration gradients that favor chloride reabsorption. In the thick ascending limb, chloride is reabsorbed through the sodium-potassium-2 chloride transporter (NKCC2). In the early distal tubule, chloride is reabsorbed together with sodium through the sodium-chloride cotransporter (NCC).",
          ar: "الكلوريد يُستعاد بطرق سلبية ونشطة. في الأنبوب القريب يصنع خروج الصوديوم فرقاً في الشحنة والتركيز يدفع الكلوريد إلى الخروج. وفي الطرف الصاعد السميك يُستعاد بناقل الصوديوم والبوتاسيوم وأيوني الكلوريد. وفي الأنبوب البعيد المبكر يُستعاد مع الصوديوم بناقل الصوديوم والكلوريد.",
          why: "في القريب سببان: خروج الصوديوم الموجب يترك سائل الأنبوب سالباً فيطرد الكلوريد السالب، وخروج الماء يرفع تركيز الكلوريد في الأنبوب فينتشر نحو الخارج.",
          exam: "الناقلان يُسألان مع أدويتهما: ناقل الصوديوم والبوتاسيوم وأيوني الكلوريد في الطرف الصاعد السميك تثبطه مدرات العروة، وناقل الصوديوم والكلوريد في البعيد المبكر تثبطه الثيازيدات.",
          trick: "الكلوريد ظل الصوديوم: أينما ذهب تبعه.",
          page: 9
        },
        {
          en: "As water is reabsorbed, the concentration of urea in the tubular fluid increases. This creates a concentration gradient that favors passive urea reabsorption. Approximately 50% of filtered urea is reabsorbed in the kidney. Urea reabsorption in the medullary collecting duct is also important for maintaining the high osmolarity of the renal medulla.",
          ar: "مع استعادة الماء يرتفع تركيز اليوريا في سائل الأنبوب، فيتكون فرق تركيز يدفعها إلى الخروج سلبياً. ويُستعاد نحو نصف اليوريا المرشَّحة. واستعادتها في القناة الجامعة في لب الكلية مهمة لإبقاء تركيز اللب عالياً.",
          steps: [
            "من جدول الكتاب: يُرشَّح من اليوريا 46.8 غراماً في اليوم.",
            "يُستعاد 23.4 غراماً، ويخرج 23.4 غراماً، أي يُستعاد 50%."
          ],
          why: "اليوريا أقل نفاذية من الماء في أغلب الأجزاء، فيخرج الماء أسرع منها ويتركها مركّزة، ثم تلحق به جزئياً.",
          clinical: "في الجفاف يبطؤ الجريان ويُستعاد ماء أكثر، فتُستعاد معه يوريا أكثر، فترتفع يوريا الدم أكثر من الكرياتينين.",
          trick: "اليوريا نصف ونصف: نصف يرجع مع الماء، ونصف يخرج فضلات.",
          src: "guyton",
          page: 10
        },
        {
          en: "Creatinine is a product of muscle metabolism. It is freely filtered and is not significantly reabsorbed. A small amount is secreted by the tubules. This is why creatinine is useful for estimating GFR, although creatinine clearance slightly overestimates true GFR because of tubular secretion.",
          ar: "الكرياتينين ناتج من استقلاب العضلات، يُرشَّح بحرية ولا يُستعاد تقريباً، ويُفرَز منه قليل في الأنابيب. لذلك يصلح لتقدير معدل الترشيح، لكن تصفيته تزيد قليلاً عن معدل الترشيح الحقيقي بسبب هذا الإفراز.",
          why: "ما يخرج من الكرياتينين يساوي ما رُشِّح زائد ما أُفرز. وحين نحسب التصفية من البول نحسب الكمية كلها كأنها رُشّحت، فيظهر الرقم أكبر قليلاً من الترشيح الحقيقي.",
          clinical: "حين تضعف وظيفة الكلية يرتفع كرياتينين الدم، لأن الكليتين لا تخرجانه بمعدله الطبيعي.",
          trick: "الكرياتينين لا يرجع، لكنه يتسلل قليلاً من باب الإفراز، فيبالغ في الحساب قليلاً.",
          page: 10
        }
      ],
      quiz: [
        {
          q: "Why does creatinine clearance slightly overestimate GFR?",
          options: ["Creatinine is partly reabsorbed", "Creatinine is secreted by the tubules in small amounts", "Creatinine is bound to plasma proteins", "Creatinine production varies with GFR"],
          answer: 1,
          why: "جزء صغير من الكرياتينين يُفرَز في الأنابيب، فيخرج في البول أكثر مما رُشِّح، فتظهر التصفية أعلى قليلاً من الترشيح."
        },
        {
          q: "Passive urea reabsorption is driven mainly by:",
          options: ["A urea ATPase in the proximal tubule", "The rise in tubular urea concentration as water is reabsorbed", "Cotransport with glucose", "Secretion of urea in the loop of Henle"],
          answer: 1,
          why: "الماء يخرج أولاً فيرتفع تركيز اليوريا في الأنبوب، فتنتشر نحو الخارج مع فرقها بلا طاقة."
        }
      ]
    },
    {
      id: "t8",
      pages: [10, 11, 12],
      term: "Proximal tubule",
      title: "الأنبوب القريب: يعيد ثلثي الراشح ويبقى السائل بتركيز البلازما",
      summary: "القريب هو المكان الرئيسي لإعادة الامتصاص: يعيد نحو 65% من الصوديوم والماء، وكل الغلوكوز والأحماض الأمينية تقريباً. في أوله يرافق الصوديوم الغذاء، وفي آخره يرافقه الكلوريد. ويفرز الأحماض والقواعد العضوية وكثيراً من الأدوية.",
      words: [
        { en: "Brush border", pron: "براش-بوردر" },
        { en: "Mitochondria", pron: "مايتو-كوندريا" },
        { en: "Isosmotic reabsorption", pron: "آيس أوزموتك-ري أبزوربشن" },
        { en: "Probenecid", pron: "برو-بينيسيد" },
        { en: "Catecholamines", pron: "كاتي-كولامينز" }
      ],
      facts: [
        {
          en: "The proximal tubule is the major site of tubular reabsorption. Approximately 65% of filtered sodium and water are reabsorbed. A similar proportion of filtered potassium and bicarbonate is reabsorbed. Almost all filtered glucose and amino acids are normally reabsorbed.",
          ar: "الأنبوب القريب هو المكان الرئيسي لإعادة الامتصاص: يعيد نحو 65% من الصوديوم والماء المرشَّحين، ونسبة مشابهة من البوتاسيوم والبيكربونات، وكل الغلوكوز والأحماض الأمينية تقريباً.",
          steps: [
            "من 180 لتراً مرشّحة في اليوم، 65% تعني نحو 117 لتراً تعود في القريب وحده.",
            "فيصل إلى عروة هنلي نحو 63 لتراً فقط."
          ],
          exam: "أرقام الأجزاء تُسأل كثيراً: القريب 65%، والطرف الصاعد السميك 25%، والبعيد المبكر 5%، والقناة الجامعة في اللب أقل من 5%.",
          trick: "القريب يأخذ الثلثين، والعروة الربع، والباقي للضبط.",
          page: 10
        },
        {
          en: "Why is the proximal tubule so efficient? Its epithelial cells have: (1) a large number of mitochondria to provide energy for active transport; (2) a prominent brush border that greatly increases the luminal surface area; (3) numerous transport proteins; (4) relatively permeable tight junctions.",
          ar: "لماذا القريب بهذه الكفاءة؟ لأن خلاياه فيها: كثير من المتقدرات لتوفير طاقة النقل النشط، وحافة فرشاتية بارزة تكبّر مساحة الغشاء المواجه للأنبوب كثيراً، ونواقل كثيرة، ووصلات رخوة نسبياً بين الخلايا.",
          why: "كل صفة تخدم الكمية: الطاقة تشغّل المضخات، والمساحة تكثّر مواضع النقل، والنواقل الكثيرة تنقل مواد كثيرة، والوصلات الرخوة تسمح للماء والأيونات بالمرور بين الخلايا بسرعة.",
          clinical: "لأن خلايا القريب تستهلك طاقة كثيرة فهي حساسة لنقص الأكسجين والتروية، ولهذا يتضرر القريب كثيراً في إصابات الكلية الحادة.",
          trick: "أربع: طاقة، مساحة، نواقل، أبواب مفتوحة.",
          check: true,
          page: 10
        },
        {
          en: "In the early part of the proximal tubule, sodium is reabsorbed together with glucose, amino acids, bicarbonate and other organic nutrients. The sodium-hydrogen exchanger also contributes to sodium reabsorption and hydrogen secretion. In the later part, sodium reabsorption becomes more closely associated with chloride reabsorption, because the chloride concentration in the tubular fluid has increased.",
          ar: "في أول الأنبوب القريب يُستعاد الصوديوم مع الغلوكوز والأحماض الأمينية والبيكربونات والمغذيات العضوية الأخرى، ويساهم مبادل الصوديوم والهيدروجين في استعادة الصوديوم وإفراز الهيدروجين. وفي آخره يرتبط الصوديوم أكثر بالكلوريد، لأن تركيز الكلوريد في سائل الأنبوب صار أعلى.",
          why: "في الأول كان الغلوكوز والأحماض الأمينية متوفرة فرافقها الصوديوم. وحين وصل السائل إلى آخر القريب كانت قد استُعيدت، وبقي الكلوريد الذي لم يُستعد بالقدر نفسه، فارتفع تركيزه مع خروج الماء، وصار هو رفيق الصوديوم.",
          trick: "أول القريب مطعم: الصوديوم يأكل مع الغلوكوز. وآخره مقهى: لم يبق إلا الكلوريد.",
          page: 11
        },
        {
          en: "Although a large amount of water and solutes is reabsorbed in the proximal tubule, the tubular fluid remains approximately isotonic to plasma, because water follows solute reabsorption very rapidly. The proximal tubule does not normally produce a highly concentrated or highly dilute tubular fluid.",
          ar: "مع أن القريب يعيد كميات كبيرة من الماء والمواد الذائبة، يبقى سائله بتركيز البلازما تقريباً، لأن الماء يتبع المواد الذائبة بسرعة كبيرة. فالقريب لا يصنع سائلاً مركّزاً جداً ولا مخففاً جداً.",
          why: "نفاذية الماء في القريب عالية جداً، فكلما خرجت مادة ذائبة خرج معها فوراً ما يكفي من الماء ليبقى التركيز كما هو. الحجم ينقص كثيراً، والتركيز لا يتغير.",
          confuse: "إعادة الامتصاص بالتركيز نفسه لا تعني أن القريب لا يعيد شيئاً؛ بل يعيد الماء والمواد بالنسبة نفسها، فيقل الحجم ويبقى التركيز.",
          exam: "إذا سُئلت عن تركيز السائل في نهاية القريب فهو مثل البلازما. والتخفيف يبدأ في الطرف الصاعد.",
          trick: "القريب يأخذ الكوب كله ماءً وملحاً معاً، فما يبقى في الإبريق بالطعم نفسه.",
          page: 12
        },
        {
          en: "The proximal tubule also secretes hydrogen ions, organic acids, organic bases, and some drugs and toxins. Examples include penicillin, salicylates, bile salts, oxalate, urate, and catecholamines. Some drugs compete for the same tubular secretion pathways: probenecid inhibits the tubular secretion of penicillin, increasing and prolonging penicillin concentrations in the blood.",
          ar: "الأنبوب القريب يفرز أيضاً الهيدروجين والأحماض والقواعد العضوية وبعض الأدوية والسموم، مثل البنسلين والساليسيلات وأملاح الصفراء والأوكسالات واليورات والكاتيكولامينات. وبعض الأدوية تتنافس على طريق الإفراز نفسه: البروبينيسيد يثبط إفراز البنسلين، فيرتفع البنسلين في الدم ويطول بقاؤه.",
          why: "الأحماض العضوية تُفرز بنواقل مشتركة، فإذا شغل البروبينيسيد الناقل لم يجد البنسلين مكاناً، فبقي في الدم.",
          clinical: "استُعمل هذا التداخل عمداً لإطالة مفعول البنسلين. والعكس خطر: دواءان يتنافسان على الإفراز قد يتراكم أحدهما فيسمم المريض.",
          exam: "يُسأل: ما أثر البروبينيسيد على البنسلين؟ الجواب: يقل إفرازه، فيرتفع تركيزه في الدم ويطول بقاؤه.",
          trick: "البروبينيسيد يجلس على كرسي البنسلين في طابور الخروج، فيبقى البنسلين في الدم أطول.",
          page: 12
        }
      ],
      quiz: [
        {
          q: "Tubular fluid leaving the proximal tubule is:",
          options: ["Highly concentrated", "Highly dilute", "Approximately isosmotic to plasma", "Free of sodium"],
          answer: 2,
          why: "الماء يتبع المواد الذائبة بسرعة في القريب، فيقل الحجم ويبقى التركيز مثل البلازما."
        },
        {
          q: "A patient taking penicillin is given probenecid. What happens to plasma penicillin?",
          options: ["It falls because filtration increases", "It rises because tubular secretion is inhibited", "It is unchanged", "It falls because reabsorption is blocked"],
          answer: 1,
          why: "البروبينيسيد ينافس البنسلين على ناقل الإفراز في القريب، فيقل خروج البنسلين ويرتفع في الدم ويطول بقاؤه."
        },
        {
          q: "Why does sodium reabsorption in the late proximal tubule depend mostly on chloride?",
          options: ["Glucose and amino acids have already been reabsorbed and chloride concentration has risen", "NKCC2 is located there", "Aldosterone acts there", "Water permeability is absent there"],
          answer: 0,
          why: "الغلوكوز والأحماض الأمينية استُعيدت في أول القريب، والكلوريد ارتفع تركيزه مع خروج الماء، فصار هو رفيق الصوديوم في آخر القريب."
        }
      ]
    },
    {
      id: "t9",
      pages: [12, 13, 14],
      term: "Loop of Henle",
      title: "عروة هنلي: النازل يخرج الماء، والصاعد يخرج الملح، والسميك هو القطعة المخففة",
      summary: "النازل نافذ للماء فيتركز سائله، والصاعد لا ينفذ الماء. الطرف الصاعد السميك يعيد ربع الصوديوم بناقل الصوديوم والبوتاسيوم وأيوني الكلوريد، ويرتشح البوتاسيوم عائداً فيصير التجويف موجباً ويدفع الكالسيوم والمغنيسيوم إلى الخارج. ومدرات العروة تعطل هذا كله.",
      words: [
        { en: "Thin descending limb", pron: "ثن ديسيندنغ-لم" },
        { en: "Thick ascending limb", pron: "ثك أسيندنغ-لم" },
        { en: "Diluting segment", pron: "دايلوتنغ-سيغمنت" },
        { en: "Furosemide", pron: "فيورو-سيمايد" },
        { en: "Bumetanide", pron: "بيو-ميتانايد" },
        { en: "Ethacrynic acid", pron: "إيثا-كرينك أسيد" },
        { en: "Hypomagnesemia", pron: "هايبو-ماغنيزي-ميا" }
      ],
      facts: [
        {
          en: "The loop of Henle has three functionally distinct parts: thin descending limb, thin ascending limb, and thick ascending limb. The descending limb is highly permeable to water. Water moves out of the tubule by osmosis into the hyperosmotic medullary interstitium, with relatively little active solute reabsorption, so the tubular fluid becomes more concentrated as it descends.",
          ar: "لعروة هنلي ثلاثة أجزاء مختلفة الوظيفة: الطرف النازل الرقيق، والطرف الصاعد الرقيق، والطرف الصاعد السميك. الطرف النازل نافذ جداً للماء، فيخرج الماء منه بالتناضح إلى السائل الخلالي المركّز في لب الكلية، وفيه قليل من نقل المواد النشط، فيتركز السائل كلما نزل.",
          why: "السائل الخلالي في لب الكلية أكثف من سائل الأنبوب، والغشاء نافذ للماء، فيخرج الماء ويبقى الملح، فيرتفع التركيز داخل الأنبوب.",
          trick: "النازل ينزل في بحر مالح فيفقد ماءه.",
          page: 12
        },
        {
          en: "The ascending limb is almost impermeable to water. In the thin ascending limb, sodium chloride can move out of the tubular fluid passively. In the thick ascending limb, active transport is much more important.",
          ar: "الطرف الصاعد لا ينفذ الماء تقريباً. في الصاعد الرقيق يخرج كلوريد الصوديوم من سائل الأنبوب سلبياً، وفي الصاعد السميك يكون النقل النشط هو الأهم.",
          why: "السائل الذي وصل إلى قاع العروة صار مركّزاً جداً بعد خروج الماء منه، فحين يصعد يخرج منه الملح مع فرقه في الجزء الرقيق بلا طاقة.",
          confuse: "النازل يخرج منه الماء لا الملح، والصاعد يخرج منه الملح لا الماء. هذا الفرق هو أساس تركيز البول، وسيُشرح في المحاضرة القادمة.",
          trick: "النازل يعطي ماءً، والصاعد يعطي ملحاً، ولا يتبادلان الأدوار.",
          page: 13
        },
        {
          en: "Approximately 25% of filtered sodium, chloride, and potassium is reabsorbed in the loop of Henle, mostly in the thick ascending limb. The most important transporter here is the Na⁺-K⁺-2Cl⁻ cotransporter, also called NKCC2. It moves one sodium ion, one potassium ion and two chloride ions into the cell together. The sodium-potassium ATPase pump then transports sodium out of the cell across the basolateral membrane.",
          ar: "نحو 25% من الصوديوم والكلوريد والبوتاسيوم المرشَّحين يُستعاد في عروة هنلي، ومعظمه في الطرف الصاعد السميك. وأهم ناقل هنا ناقل الصوديوم والبوتاسيوم وأيوني الكلوريد: يُدخل إلى الخلية معاً أيون صوديوم وأيون بوتاسيوم وأيوني كلوريد. ثم تخرج مضخة الصوديوم والبوتاسيوم الصوديوم من الخلية عبر غشائها المواجه للدم.",
          steps: [
            "الشحنات الموجبة: صوديوم واحد وبوتاسيوم واحد، أي اثنتان.",
            "الشحنات السالبة: كلوريدان، أي اثنتان، فالناقل متعادل الشحنة.",
            "والطاقة من فرق الصوديوم الذي تصنعه المضخة، فهو نقل مشترك ثانوي."
          ],
          trick: "واحد، واحد، اثنان: صوديوم وبوتاسيوم وكلوريدان.",
          page: 13
        },
        {
          en: "Some potassium returns to the tubular lumen through potassium channels. This creates a positive electrical potential in the lumen of about +8 mV. This positive potential helps drive paracellular reabsorption of calcium, magnesium and other cations.",
          ar: "يرتشح بعض البوتاسيوم عائداً إلى الأنبوب عبر قنوات البوتاسيوم، فيصير تجويف الأنبوب موجباً بنحو 8 ملي فولت. وهذه الشحنة الموجبة تدفع الكالسيوم والمغنيسيوم وأيونات موجبة أخرى إلى الخروج من بين الخلايا.",
          why: "الناقل يُدخل شحنات متعادلة، لكن البوتاسيوم يعود وحده إلى التجويف فيترك وراءه شحنة موجبة زائدة. والموجب يطرد الموجب، فتُدفع أيونات الكالسيوم والمغنيسيوم عبر الوصلات بين الخلايا.",
          exam: "سؤال مهم: لماذا تسبب مدرات العروة فقدان الكالسيوم والمغنيسيوم؟ لأنها توقف الناقل، فيتوقف رجوع البوتاسيوم، فتختفي الشحنة الموجبة التي كانت تدفعهما إلى الخارج.",
          trick: "البوتاسيوم يرجع فيشحن التجويف موجباً، والشحنة تطرد الكالسيوم والمغنيسيوم إلى الدم.",
          src: "guyton",
          page: 14
        },
        {
          en: "The thick ascending limb reabsorbs solutes without reabsorbing water. For this reason, it is called a diluting segment.",
          ar: "الطرف الصاعد السميك يعيد المواد الذائبة ولا يعيد الماء، ولهذا يسمى القطعة المخففة.",
          why: "يخرج الملح ويبقى الماء، فيقل تركيز السائل وهو يصعد، ويصل إلى الأنبوب البعيد مخففاً.",
          trick: "السميك يأخذ الملح من الحساء ويترك الماء، فيصير الحساء خفيفاً.",
          page: 14
        },
        {
          en: "Loop diuretics include furosemide, bumetanide and ethacrynic acid. These drugs inhibit the NKCC2 transporter. Consequently, sodium, chloride and potassium reabsorption decrease, calcium and magnesium reabsorption can also decrease, and more sodium and water are excreted in urine. They are widely used in patients with heart failure and edema. Loop diuretics can cause hypokalemia, hypomagnesemia, and metabolic alkalosis.",
          ar: "مدرات العروة مثل الفوروسيميد والبوميتانايد وحمض الإيثاكرينيك تثبط ناقل الصوديوم والبوتاسيوم وأيوني الكلوريد، فتقل استعادة الصوديوم والكلوريد والبوتاسيوم، وقد تقل استعادة الكالسيوم والمغنيسيوم، ويخرج في البول صوديوم وماء أكثر. وتُستعمل كثيراً في قصور القلب والوذمة، وقد تسبب نقص البوتاسيوم ونقص المغنيسيوم والقلاء الاستقلابي.",
          why: "هي أقوى المدرات لأنها تعطل جزءاً يعيد ربع الصوديوم المرشَّح، والأجزاء التي بعده لا تستطيع تعويض هذه الكمية.",
          steps: [
            "نقص المغنيسيوم: تختفي الشحنة الموجبة في التجويف، فيتوقف دفع المغنيسيوم إلى الدم.",
            "نقص البوتاسيوم: يصل صوديوم وسائل أكثر إلى الخلايا الرئيسية في آخر الكُلْيون، فتفرز بوتاسيوماً أكثر، ونقص حجم الدم يرفع الألدوستيرون فيزيد الإفراز.",
            "القلاء: يزيد إفراز الهيدروجين في آخر الكُلْيون مع الألدوستيرون، فيضيع حمض ويبقى البيكربونات."
          ],
          clinical: "مريض قصور القلب على الفوروسيميد يحتاج متابعة البوتاسيوم والمغنيسيوم، لأن نقصهما يسبب اضطراب نظم القلب.",
          trick: "العروي يرمي كل شيء: الملح والبوتاسيوم والمغنيسيوم والكالسيوم والحمض.",
          check: true,
          page: 14
        }
      ],
      quiz: [
        {
          q: "Why do loop diuretics increase urinary magnesium and calcium excretion?",
          options: ["They block calcium channels in the distal tubule", "They abolish the lumen-positive potential that drives paracellular Ca²⁺ and Mg²⁺ reabsorption", "They increase GFR", "They inhibit parathyroid hormone"],
          answer: 1,
          why: "توقف الناقل يوقف رجوع البوتاسيوم إلى التجويف، فتختفي الشحنة الموجبة التي كانت تدفع الكالسيوم والمغنيسيوم إلى الخارج من بين الخلايا."
        },
        {
          q: "Tubular fluid becomes more concentrated as it flows down which segment?",
          options: ["Thin descending limb", "Thick ascending limb", "Early distal tubule", "Cortical collecting tubule without ADH"],
          answer: 0,
          why: "الطرف النازل نافذ للماء ويمر في لب مالح، فيخرج الماء ويبقى الملح فيتركز السائل."
        },
        {
          q: "The thick ascending limb is called the diluting segment because it:",
          options: ["Secretes water", "Reabsorbs NaCl but is almost impermeable to water", "Reabsorbs water under ADH control", "Secretes sodium"],
          answer: 1,
          why: "يخرج الملح ويبقى الماء في الأنبوب، فيقل تركيز السائل."
        }
      ]
    },
    {
      id: "t10",
      pages: [15, 16],
      term: "Early distal tubule and thiazide diuretics",
      title: "الأنبوب البعيد المبكر: ناقل الصوديوم والكلوريد، والثيازيدات تحفظ الكالسيوم",
      summary: "البعيد المبكر يعيد نحو 5% من كلوريد الصوديوم بناقل الصوديوم والكلوريد، ولا ينفذ الماء، فيزيد السائل تخفيفاً. الثيازيدات تثبط هذا الناقل وتعالج ارتفاع الضغط، وعلى عكس مدرات العروة تقلل فقدان الكالسيوم.",
      words: [
        { en: "Thiazide diuretics", pron: "ثايا-زايد دايوريتكس" },
        { en: "Hydrochlorothiazide", pron: "هايدرو-كلورو-ثايازايد" },
        { en: "Chlorthalidone", pron: "كلور-ثاليدون" },
        { en: "Indapamide", pron: "إنداب-امايد" }
      ],
      facts: [
        {
          en: "The early distal tubule continues the process of sodium chloride reabsorption. Approximately 5% of filtered sodium chloride is reabsorbed in this segment. The main transporter is the sodium-chloride cotransporter (NCC). This segment is relatively impermeable to water. Therefore, sodium chloride is removed while water remains in the tubular lumen, and the tubular fluid becomes more dilute.",
          ar: "الأنبوب البعيد المبكر يكمل استعادة كلوريد الصوديوم، ويعيد منه نحو 5% من المرشَّح، وناقله الرئيسي ناقل الصوديوم والكلوريد. وهذا الجزء لا ينفذ الماء تقريباً، فيخرج الملح ويبقى الماء، فيزيد السائل تخفيفاً.",
          why: "هو امتداد لعمل الطرف الصاعد السميك: ملح يخرج بلا ماء. ولهذا يكون السائل الخارج منه أخف من البلازما.",
          exam: "إذا سُئلت أين يكون سائل الأنبوب أخف تركيزاً، فهو بعد الطرف الصاعد السميك والبعيد المبكر، قبل أن يعمل الهرمون المضاد لإدرار البول.",
          trick: "البعيد المبكر أخ صغير للسميك: يأخذ الملح ويترك الماء، لكن بكمية أصغر.",
          page: 15
        },
        {
          en: "Thiazide diuretics inhibit the sodium-chloride cotransporter. Examples include hydrochlorothiazide, chlorthalidone, and indapamide. They are widely used to treat hypertension.",
          ar: "الثيازيدات تثبط ناقل الصوديوم والكلوريد، ومنها الهيدروكلوروثيازيد والكلورثاليدون والإندابامايد، وتُستعمل كثيراً لعلاج ارتفاع الضغط.",
          why: "الجزء الذي تعمل عليه يعيد 5% فقط، فأثرها المدر أضعف من مدرات العروة، لكنه كافٍ ومستمر لخفض الضغط بإخراج قليل من الملح كل يوم.",
          confuse: "مدرات العروة تعمل على ناقل الصوديوم والبوتاسيوم وأيوني الكلوريد في السميك وأثرها قوي، والثيازيدات تعمل على ناقل الصوديوم والكلوريد في البعيد المبكر وأثرها أخف.",
          trick: "العروة للماء الكثير المتجمع، والثيازيد للضغط على المدى الطويل.",
          page: 15
        },
        {
          en: "An important additional effect is that thiazides increase calcium reabsorption in the distal nephron, which can reduce urinary calcium excretion. This is why thiazide diuretics may be useful in some patients with recurrent calcium-containing kidney stones.",
          ar: "ومن آثار الثيازيدات المهمة أنها تزيد استعادة الكالسيوم في آخر الكُلْيون، فيقل الكالسيوم في البول. ولهذا قد تفيد بعض مرضى حصى الكالسيوم المتكررة.",
          clinical: "مريض حصى كالسيوم متكررة وضغط مرتفع: الثيازيد يخدم الحالتين معاً.",
          confuse: "اتجاهان متعاكسان في الكالسيوم: مدرات العروة تزيد الكالسيوم في البول، والثيازيدات تقلله.",
          exam: "سؤال شائع: أي مدر يناسب مريض حصى الكالسيوم؟ الثيازيد، لأنه يقلل الكالسيوم في البول.",
          trick: "الثيازيد يحفظ الكالسيوم، والعروي يرميه.",
          page: 16
        }
      ],
      quiz: [
        {
          q: "A hypertensive patient has recurrent calcium kidney stones. Which diuretic is most appropriate?",
          options: ["Furosemide", "Hydrochlorothiazide", "Acetazolamide", "Mannitol"],
          answer: 1,
          why: "الثيازيدات تزيد استعادة الكالسيوم في آخر الكُلْيون فتقلل الكالسيوم في البول، وتخفض الضغط في الوقت نفسه، أما الفوروسيميد فيزيد فقدان الكالسيوم."
        },
        {
          q: "Which transporter is inhibited by thiazide diuretics?",
          options: ["NKCC2 in the thick ascending limb", "NCC in the early distal tubule", "ENaC in principal cells", "SGLT2 in the proximal tubule"],
          answer: 1,
          why: "الثيازيدات تثبط ناقل الصوديوم والكلوريد في الأنبوب البعيد المبكر."
        }
      ]
    },
    {
      id: "t11",
      pages: [16, 17, 18],
      term: "Late distal tubule and cortical collecting tubule: principal and intercalated cells",
      title: "الضبط الدقيق: الخلايا الرئيسية تبادل الصوديوم بالبوتاسيوم، والخلايا المقحمة تضبط الحمض",
      summary: "الخلايا الرئيسية تعيد الصوديوم من قنواته وتفرز البوتاسيوم، والألدوستيرون يزيد الاثنين. ومدرات حافظة البوتاسيوم تعطل هذا فترفع البوتاسيوم. والخلايا المقحمة من النوع أ تطرد الحمض في الحماض، ومن النوع ب تطرد البيكربونات في القلاء.",
      words: [
        { en: "Principal cells", pron: "برنسبل-سيلز" },
        { en: "Intercalated cells", pron: "إنتر-كاليتد سيلز" },
        { en: "Epithelial sodium channel", pron: "إي-ناك" },
        { en: "Aldosterone", pron: "ألدو-ستيرون" },
        { en: "Spironolactone", pron: "سبايرونو-لاكتون" },
        { en: "Amiloride", pron: "أميلو-رايد" },
        { en: "Pendrin", pron: "بن-درين" },
        { en: "Hyperkalemia", pron: "هايبر-كاليميا" }
      ],
      facts: [
        {
          en: "The late distal tubule and cortical collecting tubule provide fine regulation of electrolyte and water balance. They contain two major types of cells: principal cells and intercalated cells.",
          ar: "الأنبوب البعيد المتأخر والأنبوب الجامع في القشرة يضبطان توازن الأملاح والماء ضبطاً دقيقاً، وفيهما نوعان رئيسيان من الخلايا: الخلايا الرئيسية والخلايا المقحمة.",
          why: "وصل إلى هنا جزء صغير من الراشح، فما تفعله هذه الخلايا لا يغير الكمية الكبيرة، لكنه يحدد الرقم النهائي بدقة حسب حاجة الجسم وأوامر الهرمونات.",
          trick: "الرئيسية للملح والبوتاسيوم، والمقحمة للحمض.",
          page: 16
        },
        {
          en: "Principal cells reabsorb sodium and secrete potassium. Sodium enters the cell from the tubular lumen through epithelial sodium channels (ENaC). The Na⁺/K⁺ ATPase then pumps sodium into the interstitial fluid and potassium into the cell. Potassium can subsequently move into the tubular lumen through potassium channels. Aldosterone increases the activity of this system.",
          ar: "الخلايا الرئيسية تعيد الصوديوم وتفرز البوتاسيوم: يدخل الصوديوم من الأنبوب عبر قنوات الصوديوم الظهارية، ثم تخرجه مضخة الصوديوم والبوتاسيوم إلى السائل الخلالي وتُدخل البوتاسيوم إلى الخلية، ثم يخرج البوتاسيوم إلى الأنبوب عبر قنوات البوتاسيوم. والألدوستيرون يزيد نشاط هذا النظام كله.",
          why: "دخول الصوديوم الموجب إلى الخلية يترك تجويف الأنبوب سالباً، وفي الكتاب أنه يصل إلى نحو سالب 50 ملي فولت، وهذا السالب يجذب البوتاسيوم الموجب إلى التجويف. فكلما استُعيد صوديوم أكثر هنا أُفرز بوتاسيوم أكثر.",
          clinical: "لهذا فإن كل ما يزيد وصول الصوديوم إلى هذه الخلايا، مثل مدرات العروة والثيازيدات، يزيد فقدان البوتاسيوم.",
          trick: "الخلية الرئيسية صرّاف: تأخذ صوديوماً وتعطي بوتاسيوماً، والألدوستيرون يسرّع الصرف.",
          src: "guyton",
          page: 17
        },
        {
          en: "Potassium-sparing diuretics include mineralocorticoid receptor antagonists (spironolactone and eplerenone) and ENaC blockers (amiloride and triamterene). These drugs decrease sodium reabsorption and potassium secretion. A major adverse effect is hyperkalemia, especially in patients with chronic kidney disease or those taking ACE inhibitors or angiotensin receptor blockers.",
          ar: "المدرات الحافظة للبوتاسيوم نوعان: مضادات مستقبل القشرانيات المعدنية مثل السبيرونولاكتون والإبليرينون، وحاصرات قنوات الصوديوم الظهارية مثل الأميلورايد والتريامتيرين. وكلها تقلل استعادة الصوديوم وإفراز البوتاسيوم، وأهم آثارها الجانبية ارتفاع البوتاسيوم، خصوصاً في مرض الكلى المزمن أو مع مثبطات الإنزيم المحول للأنجيوتنسين أو حاصرات مستقبل الأنجيوتنسين.",
          why: "النوع الأول يمنع الألدوستيرون من تشغيل الخلية، والثاني يغلق باب الصوديوم مباشرة. وفي الحالتين لا يدخل الصوديوم، فلا يصير التجويف سالباً، فلا يخرج البوتاسيوم.",
          clinical: "مثبطات الإنزيم المحول وحاصرات المستقبل تخفض الألدوستيرون أيضاً، فإذا جُمعت مع مدر حافظ للبوتاسيوم تراكم أثران في الاتجاه نفسه. ومريض الكلى المزمن لا يستطيع أصلاً إخراج البوتاسيوم جيداً.",
          confuse: "السبيرونولاكتون يعمل داخل الخلية على مستقبل الألدوستيرون، والأميلورايد يعمل على القناة في غشائها المواجه للأنبوب، والنتيجة واحدة.",
          trick: "أغلق باب الصوديوم أو أطفئ الألدوستيرون، فيبقى البوتاسيوم في الدم.",
          page: 17
        },
        {
          en: "Intercalated cells are essential for acid-base regulation. Type A (alpha) cells secrete H⁺, reabsorb bicarbonate, and can reabsorb potassium; they are important during acidosis. Type B (beta) cells secrete bicarbonate and reabsorb hydrogen ions; they are important during alkalosis. An important transporter in type B cells is pendrin, a chloride-bicarbonate exchanger located on the apical membrane.",
          ar: "الخلايا المقحمة أساسية في ضبط الحمض والقاعدة. النوع أ يفرز الهيدروجين ويعيد البيكربونات وقد يعيد البوتاسيوم، وهو مهم في الحماض. والنوع ب يفرز البيكربونات ويعيد الهيدروجين، وهو مهم في القلاء. وأهم ناقل في النوع ب هو البندرين، وهو مبادل كلوريد بالبيكربونات على الغشاء المواجه للأنبوب.",
          why: "النوع أ يفرز الهيدروجين بمضخة الهيدروجين ومضخة الهيدروجين والبوتاسيوم، وهما نقل نشط أولي. وفي الكتاب أنه يستطيع إفراز الهيدروجين عكس فرق يصل إلى ألف ضعف، بينما الأنبوب القريب لا يتجاوز 4 إلى 10 أضعاف. والنوع ب صورة معكوسة: المضخات على جهة الدم، والبندرين على جهة الأنبوب.",
          clinical: "في الحماض الاستقلابي يزيد النوع أ إفراز الهيدروجين واستعادة البيكربونات، وفي القلاء الاستقلابي يزيد النوع ب إفراز البيكربونات. وفي الكتاب أن الحماض المزمن يزيد عدد خلايا النوع أ، والقلاء المزمن يزيد عدد النوع ب.",
          exam: "النوع أ يعيد البوتاسيوم عبر مضخة الهيدروجين والبوتاسيوم، فهو لا يفرز البوتاسيوم كالخلية الرئيسية.",
          trick: "النوع أ يطرد الأسيد، والنوع ب يطرد البيكربونات.",
          src: "guyton",
          page: 18
        }
      ],
      quiz: [
        {
          q: "A patient with chronic kidney disease on an ACE inhibitor is started on spironolactone. Which electrolyte disturbance is most likely?",
          options: ["Hypokalemia", "Hyperkalemia", "Hypercalciuria", "Hypomagnesemia"],
          answer: 1,
          why: "السبيرونولاكتون يمنع الألدوستيرون فيقل إفراز البوتاسيوم، ومثبط الإنزيم المحول يخفض الألدوستيرون أيضاً، والكلية المريضة لا تخرج البوتاسيوم جيداً، فيرتفع البوتاسيوم."
        },
        {
          q: "Why does increased sodium entry into principal cells increase potassium secretion?",
          options: ["Sodium and potassium share the same channel", "Sodium entry makes the lumen more negative, favoring potassium exit", "Sodium inhibits the Na⁺/K⁺ ATPase", "Sodium stimulates aldosterone secretion directly"],
          answer: 1,
          why: "الصوديوم الموجب يدخل الخلية فيبقى التجويف سالباً، والسالب يجذب البوتاسيوم الموجب إلى الأنبوب."
        },
        {
          q: "During metabolic alkalosis, which cell mainly increases bicarbonate secretion using pendrin?",
          options: ["Principal cell", "Type A intercalated cell", "Type B intercalated cell", "Proximal tubular cell"],
          answer: 2,
          why: "النوع ب يفرز البيكربونات عبر البندرين ويعيد الهيدروجين، فيصحح القلاء."
        }
      ]
    },
    {
      id: "t12",
      pages: [19],
      term: "Medullary collecting duct and antidiuretic hormone",
      title: "القناة الجامعة في لب الكلية: الكلمة الأخيرة في حجم البول",
      summary: "تعيد أقل من 5% من الصوديوم والماء، لكنها تقرر حجم البول وتركيزه النهائي. الهرمون المضاد لإدرار البول يرتبط بمستقبله الثاني، فيرتفع الرسول الحلقي، فتُدخَل قنوات الماء الثانية إلى الغشاء ويُستعاد الماء.",
      words: [
        { en: "Vasopressin", pron: "فازو-بريسن" },
        { en: "V2 receptor", pron: "في تو-ريسبتور" },
        { en: "Adenylate cyclase", pron: "أدينيليت-سايكليز" },
        { en: "Protein kinase A", pron: "بروتين-كاينيز إي" },
        { en: "Aquaporin-2", pron: "أكوا-بورين تو" }
      ],
      facts: [
        {
          en: "The medullary collecting duct is the final major site of urine processing. Although it normally reabsorbs less than 5% of filtered sodium and water, its role is extremely important because it determines the final composition and volume of urine. Its major functions include ADH-regulated water reabsorption, urea reabsorption, and hydrogen ion secretion.",
          ar: "القناة الجامعة في لب الكلية هي آخر مكان كبير لمعالجة البول. تعيد عادة أقل من 5% من الصوديوم والماء المرشَّحين، لكن دورها مهم جداً لأنها تحدد تركيب البول وحجمه النهائيين. ومن أهم وظائفها: استعادة الماء بأمر الهرمون المضاد لإدرار البول، واستعادة اليوريا، وإفراز الهيدروجين.",
          why: "تذكّر حساب الصفحة الأولى: البول هو باقي طرح رقمين كبيرين. فتغيير صغير في آخر جزء يغير البول من نحو نصف لتر إلى لترات كثيرة.",
          trick: "القناة الجامعة آخر توقيع على الورقة: نسبتها صغيرة لكن القرار النهائي لها.",
          page: 19
        },
        {
          en: "ADH, also called vasopressin, increases water permeability in the late distal tubule and collecting ducts. It acts through V2 receptors: (1) ADH binds to the V2 receptor; (2) Gs protein activates adenylate cyclase; (3) intracellular cAMP increases; (4) protein kinase A becomes activated; (5) aquaporin-2 channels are inserted into the luminal membrane; (6) water reabsorption increases.",
          ar: "الهرمون المضاد لإدرار البول، ويسمى الفازوبريسين أيضاً، يزيد نفاذية الماء في الأنبوب البعيد المتأخر والقنوات الجامعة، ويعمل عبر مستقبل الفازوبريسين الثاني بالخطوات التالية.",
          steps: [
            "يرتبط الهرمون بمستقبله الثاني على الغشاء المواجه للدم.",
            "يُنشّط البروتين المنبّه إنزيم الأدينيليت سايكليز.",
            "يرتفع الأدينوسين أحادي الفوسفات الحلقي داخل الخلية.",
            "يُنشَّط إنزيم البروتين كاينيز أ.",
            "تُدخَل قنوات الماء الثانية إلى الغشاء المواجه للأنبوب.",
            "تزيد استعادة الماء."
          ],
          confuse: "مستقبل الكلية هو المستقبل الثاني، أما المستقبل الأول فعلى الأوعية الدموية ويسبب انقباضها. وقنوات الماء الثانية هنا غير قنوات الماء الأولى المفتوحة دائماً في القريب.",
          clinical: "إذا غاب الهرمون أو تعطلت إحدى هذه الخطوات، كخلل في المستقبل الثاني أو في قنوات الماء الثانية، لا تُدخل القنوات، فيحدث السكري الكاذب.",
          exam: "رتّب الخطوات بحفظ هذا التسلسل: هرمون، مستقبل، بروتين منبّه، إنزيم، رسول حلقي، كاينيز، قنوات، ماء.",
          trick: "هرمون يطرق، والرسول يحمل الأمر، والكاينيز يفتح المخزن، فتخرج القنوات إلى الغشاء.",
          page: 19
        }
      ],
      quiz: [
        {
          q: "Which intracellular second messenger mediates ADH action in collecting duct cells?",
          options: ["IP3", "cAMP", "cGMP", "Calcium-calmodulin only"],
          answer: 1,
          why: "المستقبل الثاني يرتبط ببروتين منبّه ينشط الأدينيليت سايكليز، فيرتفع الأدينوسين أحادي الفوسفات الحلقي وينشط البروتين كاينيز أ."
        },
        {
          q: "The medullary collecting duct reabsorbs less than 5% of filtered water. Why is it still crucial?",
          options: ["It reabsorbs all glucose", "It determines the final urine volume and concentration", "It is the site of NKCC2", "It secretes most drugs"],
          answer: 1,
          why: "البول هو الفرق الصغير بين المرشَّح والمستعاد، فتغيير صغير في آخر جزء يغير حجم البول وتركيزه كثيراً."
        }
      ]
    },
    {
      id: "t13",
      pages: [19, 20, 21, 22],
      term: "Renal clearance",
      title: "التصفية الكلوية: كيف نقيس الترشيح وتدفق البلازما، ونعرف هل أُعيد امتصاص المادة أم أُفرزت؟",
      summary: "التصفية هي حجم البلازما الذي تُنظَّف منه المادة كلياً في الدقيقة. تصفية الإنولين تساوي معدل الترشيح، والكرياتينين يقاربه، وحمض البارا أمينو هيبوريك يقيس تدفق البلازما الفعال. ونعرف مصير أي مادة بمقارنة المرشَّح بالمُخرج.",
      words: [
        { en: "Clearance", pron: "كلي-رنس" },
        { en: "Inulin", pron: "إنيو-لين" },
        { en: "Para-aminohippuric acid", pron: "بارا أمينو-هيبيورك أسيد" },
        { en: "Extraction ratio", pron: "إكستراكشن-ريشيو" },
        { en: "Effective renal plasma flow", pron: "إفكتف رينال-بلازما فلو" },
        { en: "Hematocrit", pron: "هيماتو-كرت" }
      ],
      facts: [
        {
          en: "Clearance is the volume of plasma from which a substance is completely removed by the kidneys per unit of time. The general equation is: Cs = (Us × V) / Ps, where Us is the urine concentration of the substance, V is the urine flow rate, and Ps is its plasma concentration.",
          ar: "التصفية هي حجم البلازما الذي تُزال منه المادة إزالة كاملة بواسطة الكليتين في وحدة الزمن. ومعادلتها: التصفية تساوي تركيز المادة في البول ضرب معدل جريان البول، تقسيم تركيزها في البلازما.",
          why: "البسط هو كمية المادة الخارجة في البول في الدقيقة. وحين نقسمها على تركيزها في البلازما نعرف كم مل من البلازما كان يحمل هذه الكمية، وهذا هو الحجم الذي نُظّف.",
          steps: [
            "مثال: تركيز المادة في البول 10 ملغ لكل مل، والبول 1 مل في الدقيقة، فالخارج 10 ملغ في الدقيقة.",
            "وتركيزها في البلازما 0.1 ملغ لكل مل.",
            "التصفية تساوي 10 تقسيم 0.1، أي 100 مل في الدقيقة."
          ],
          exam: "الوحدة دائماً حجم في زمن، أي مل في الدقيقة، لأنها حجم بلازما وليست كمية مادة.",
          trick: "بول ضرب جريان، على بلازما.",
          src: "guyton",
          page: 19
        },
        {
          en: "Inulin is freely filtered by the glomerulus. It is not reabsorbed or secreted by the tubules. Therefore, the amount of inulin filtered is equal to the amount excreted. This makes inulin clearance an accurate method for measuring GFR. However, inulin must be administered to the patient, so it is not routinely used in everyday clinical practice.",
          ar: "الإنولين يُرشَّح بحرية في الكبيبة، ولا يُستعاد ولا يُفرز في الأنابيب، فالمرشَّح منه يساوي المُخرج. لذلك فتصفيته طريقة دقيقة لقياس معدل الترشيح. لكنه يجب أن يُحقن للمريض، فلا يُستعمل روتينياً في العمل اليومي.",
          steps: [
            "المرشَّح يساوي معدل الترشيح ضرب تركيز الإنولين في البلازما.",
            "المُخرج يساوي تركيزه في البول ضرب جريان البول.",
            "ولأنهما متساويان، فمعدل الترشيح يساوي تركيزه في البول ضرب الجريان تقسيم تركيزه في البلازما، أي تصفيته.",
            "مثال الكتاب: النتيجة 125 مل في الدقيقة."
          ],
          trick: "الإنولين ضيف مؤدب: يدخل من باب الترشيح ويخرج من باب البول، ولا يلمس شيئاً في الطريق.",
          src: "guyton",
          page: 20
        },
        {
          en: "Creatinine is freely filtered and is not significantly reabsorbed. A small amount is secreted by the renal tubules. Therefore, creatinine clearance slightly overestimates GFR. Nevertheless, serum creatinine and estimated GFR are widely used in clinical practice to assess kidney function.",
          ar: "الكرياتينين يُرشَّح بحرية ولا يُستعاد تقريباً، ويُفرز منه قليل، فتزيد تصفيته قليلاً عن معدل الترشيح. ومع ذلك يُستعمل كرياتينين الدم ومعدل الترشيح المقدَّر كثيراً لتقييم وظيفة الكلية.",
          why: "لا يحتاج حقناً، فالعضلات تنتجه بمعدل ثابت تقريباً، وهذا ما يجعله عملياً مع أنه أقل دقة من الإنولين.",
          trick: "الإنولين دقيق لكنه يحتاج حقنة، والكرياتينين قريب ومجاني من العضلات.",
          page: 20
        },
        {
          en: "Under steady-state conditions, if GFR decreases by 50%, serum creatinine may approximately double, assuming creatinine production remains constant. For example, normal serum creatinine 1 mg/dL may rise to approximately 2 mg/dL. This is an approximation, not an immediate response: serum creatinine requires time to reach a new steady state after an acute reduction in GFR.",
          ar: "في الحالة المستقرة، إذا نقص معدل الترشيح إلى النصف تضاعف كرياتينين الدم تقريباً، بشرط أن يبقى إنتاجه ثابتاً: من 1 ملغ في الديسيلتر إلى نحو 2. وهذا تقريب وليس استجابة فورية، لأن كرياتينين الدم يحتاج وقتاً ليصل إلى استقرار جديد بعد هبوط الترشيح المفاجئ.",
          steps: [
            "في الاستقرار يساوي ما يُخرج ما يُنتج.",
            "والخارج تقريباً يساوي معدل الترشيح ضرب كرياتينين الدم.",
            "إذا نقص الترشيح إلى النصف والإنتاج ثابت، فلا بد أن يتضاعف كرياتينين الدم ليبقى الخارج مساوياً للإنتاج."
          ],
          clinical: "في الإصابة الحادة قد يكون الكرياتينين طبيعياً في الساعات الأولى مع أن الترشيح هبط كثيراً، لأنه لم يتراكم بعد. وهبوط صغير في رقم الكرياتينين عند مستوى منخفض يعني تغيراً كبيراً في الترشيح.",
          trick: "الترشيح والكرياتينين على أرجوحة: ينزل أحدهما للنصف فيرتفع الآخر للضعف.",
          page: 21
        },
        {
          en: "Para-aminohippuric acid (PAH) is freely filtered and also actively secreted by the proximal tubule. At low plasma concentrations, the kidneys remove approximately 90% of PAH from the plasma passing through them. Therefore, PAH clearance can be used to estimate effective renal plasma flow. RPF = CPAH / EPAH, where EPAH is the extraction ratio. Renal blood flow can then be calculated using hematocrit: RBF = RPF / (1 − Hct).",
          ar: "حمض البارا أمينو هيبوريك يُرشَّح بحرية ويُفرز بنشاط في القريب. وفي التركيزات المنخفضة تزيل الكليتان نحو 90% منه من البلازما المارة بهما، فتصلح تصفيته لتقدير تدفق البلازما الكلوي الفعال. والتدفق الحقيقي يساوي تصفيته تقسيم نسبة استخلاصه. ثم يُحسب تدفق الدم الكلوي بقسمة تدفق البلازما على واحد ناقص الهيماتوكريت.",
          steps: [
            "مثال الكتاب: تصفية الحمض 585 مل في الدقيقة، ونسبة الاستخلاص 0.9.",
            "تدفق البلازما الحقيقي يساوي 585 تقسيم 0.9، أي 650 مل في الدقيقة.",
            "وإذا كان الهيماتوكريت 0.45، فتدفق الدم يساوي 650 تقسيم 0.55، أي نحو 1182 مل في الدقيقة."
          ],
          why: "ما لا يُرشَّح منه يُفرز تقريباً كله، فتخرج البلازما من الكلية شبه نظيفة منه، فتصفيته تقارب كل البلازما المارة. ونقول فعالاً لأن نحو 10% من البلازما يمر بأجزاء لا تفرز، مثل الأوعية حول اللب، فلا تُنظَّف.",
          confuse: "الإنولين يقيس معدل الترشيح، وحمض البارا أمينو هيبوريك يقيس تدفق البلازما. والدم أكثر من البلازما لأن فيه خلايا، ولهذا نقسم على واحد ناقص الهيماتوكريت.",
          trick: "الإنولين للمصفاة، والبارا أمينو هيبوريك للأنبوب الذي يغذيها.",
          src: "guyton",
          page: 21
        },
        {
          en: "To determine whether a substance is reabsorbed or secreted, compare the amount filtered with the amount excreted. If the kidneys filter 100 units of a substance but excrete only 20 units, then net reabsorption = 100 − 20 = 80. Reabsorption rate = filtered load − excretion rate; secretion rate = excretion rate − filtered load.",
          ar: "لنعرف هل أُعيد امتصاص المادة أم أُفرزت نقارن المرشَّح بالمُخرج: إذا رشّحت الكليتان 100 وحدة وأخرجتا 20 فقط، فصافي إعادة الامتصاص 80. وإعادة الامتصاص تساوي المرشَّح ناقص المُخرج، والإفراز يساوي المُخرج ناقص المرشَّح.",
          steps: [
            "المرشَّح يساوي معدل الترشيح ضرب تركيز المادة في البلازما.",
            "المُخرج يساوي تركيزها في البول ضرب جريان البول.",
            "إذا كان المُخرج أقل فقد أُعيد امتصاصها، وإذا كان أكثر فقد أُفرزت."
          ],
          exam: "وبالتصفية: إذا كانت تصفية مادة حرة الترشيح أقل من معدل الترشيح فقد أُعيد امتصاصها، وإذا كانت أكثر منه فقد أُفرزت، وإذا ساوته فهي مثل الإنولين.",
          trick: "قارن المدخل بالمخرج: نقص يعني رجوعاً، وزيادة تعني إضافة.",
          src: "guyton",
          page: 22
        }
      ],
      quiz: [
        {
          q: "Urine concentration of X is 20 mg/mL, urine flow is 2 mL/min, and plasma concentration is 0.2 mg/mL. GFR is 125 mL/min and X is freely filtered. What happens to X in the tubules?",
          options: ["Net reabsorption", "Net secretion", "Neither reabsorbed nor secreted", "Cannot be determined"],
          answer: 1,
          why: "التصفية تساوي 20 ضرب 2 تقسيم 0.2، أي 200 مل في الدقيقة، وهي أكبر من معدل الترشيح 125، فلا بد أن المادة أُفرزت."
        },
        {
          q: "PAH clearance is 585 mL/min, the PAH extraction ratio is 0.9 and hematocrit is 0.45. What is renal blood flow?",
          options: ["585 mL/min", "650 mL/min", "about 1060 mL/min", "about 1180 mL/min"],
          answer: 3,
          why: "تدفق البلازما 585 تقسيم 0.9 يساوي 650، وتدفق الدم 650 تقسيم 0.55 يساوي نحو 1180 مل في الدقيقة."
        },
        {
          q: "A patient's GFR falls acutely by 50%. Which statement about serum creatinine is correct?",
          options: ["It doubles immediately", "It approximately doubles once a new steady state is reached", "It halves", "It is unchanged because creatinine is secreted"],
          answer: 1,
          why: "الكرياتينين يتراكم تدريجياً حتى يعود الخارج مساوياً للإنتاج، فيتضاعف تقريباً بعد الوصول إلى الاستقرار الجديد، لا فوراً."
        }
      ]
    }
  ]
};
