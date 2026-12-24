/*
  data/study/physiology-kidney-2.js
  ----------------------------------------------------------------
  شرح مخزّن لمحاضرة: Physiology of Kidney، المحاضرة 2 (Glomerular Filtration, the Filtration Barrier, and Regulation of GFR).
  المصدر الأول: ملف ملاحظات الدكتور «Renal Physiology - Session 2» (19 صفحة)، وأرقام الصفحات pages هي صفحات هذا الملف.
  المصدر الثاني: Guyton & Hall 2026، الفصل 27 (المرفوع مع المحاضرة). كل معلومة فيها أرقام أو شرح من Guyton
  وليس في ملف الدكتور عليها src: "guyton"، وتظهر للطالب بعلامة.
  check: true = فيها سطر شرح من خارج الملفين (فهم فسيولوجي معروف لكنه غير مكتوب فيهما)، وتظهر بعلامة.

  كتبه Claude بطلب محمد (23 ديسمبر 2026)، ويُنشر بعد قراءته وموافقته. القواعد نفسها في physiology-kidney-3.js ويتحقق منها tests/data_check.js.
*/
window.STUDY = window.STUDY || {};
STUDY["physiology-kidney-2"] = {
  deep: true,
  topics: [
    {
      id: "t1",
      pages: [1, 2],
      term: "Glomerular filtration and filtration fraction",
      title: "الترشيح الكبيبي: 180 لتراً في اليوم، وخُمس البلازما في كل مرور",
      summary: "الكليتان ترشّحان نحو 125 مل في الدقيقة، أي 180 لتراً في اليوم، ونخرج لتراً أو لترين فقط، فلا بد أن يُستعاد كل الراشح تقريباً. والكسر المرشَّح نحو 20%: خُمس البلازما الداخلة إلى الكبيبة يُرشَّح، والباقي يخرج من الشريّن الصادر.",
      words: [
        { en: "Glomerular filtrate", pron: "غلوميريولر-فيلتريت" },
        { en: "Bowman's capsule", pron: "باومنز-كابسيول" },
        { en: "Afferent arteriole", pron: "أفيرنت-آرتيريول" },
        { en: "Efferent arteriole", pron: "إفيرنت-آرتيريول" },
        { en: "Filtration fraction", pron: "فيلتريشن-فراكشن" }
      ],
      facts: [
        {
          en: "In a healthy adult, the kidneys filter approximately 125 mL of fluid every minute, 7.5 L/h, or about 180 liters per day. However, we normally produce only about 1–2 liters of urine per day. In 1 day the kidneys filter an amount of fluid equal to 4 times the total body water, 15 times the ECF volume, and 60 times the plasma volume.",
          ar: "الكليتان عند البالغ السليم ترشّحان نحو 125 مل في الدقيقة، أي 7.5 لتر في الساعة، أو نحو 180 لتراً في اليوم، بينما نخرج لتراً أو لترين فقط من البول. وما يُرشَّح في اليوم يساوي 4 أضعاف ماء الجسم كله، و15 ضعف السائل خارج الخلايا، و60 ضعف حجم البلازما.",
          steps: [
            "125 مل ضرب 60 دقيقة يساوي 7500 مل، أي 7.5 لتر في الساعة.",
            "7.5 ضرب 24 ساعة يساوي 180 لتراً في اليوم.",
            "180 تقسيم 60 يساوي 3 لترات، وهو حجم البلازما؛ و180 تقسيم 15 يساوي 12 لتراً، وهو السائل خارج الخلايا؛ و180 تقسيم 4 يساوي 45 لتراً، وهو ماء الجسم."
          ],
          why: "الترشيح الضخم يسمح للكلية أن تمر على البلازما كلها عشرات المرات في اليوم، فتزيل الفضلات بسرعة وتضبط الماء والأملاح بدقة. ثمنه أن الأنابيب يجب أن تعيد أكثر من 99% منه.",
          exam: "الأرقام الثلاثة تُسأل مباشرة: 4 لماء الجسم، و15 للسائل خارج الخلايا، و60 للبلازما.",
          trick: "125 في الدقيقة، و180 في اليوم، و4 و15 و60.",
          page: 1
        },
        {
          en: "Glomerular filtration is the first major step in urine formation. Blood enters the glomerulus through the afferent arteriole. The pressure inside these capillaries pushes water and small dissolved substances across the filtration barrier into Bowman's space. Filtration is not the same as secretion: during filtration, fluid moves from the blood into Bowman's space; tubular secretion occurs later, across the tubular epithelium.",
          ar: "الترشيح الكبيبي هو أول خطوة كبيرة في تكوين البول: يدخل الدم الكبيبة من الشريّن الوارد، والضغط داخل شعيراتها يدفع الماء والمواد الذائبة الصغيرة عبر حاجز الترشيح إلى حيز بومان. والترشيح غير الإفراز: في الترشيح ينتقل السائل من الدم إلى حيز بومان، أما الإفراز فيحدث لاحقاً عبر جدار الأنبوب.",
          confuse: "الترشيح يحدث في الكبيبة وتحركه قوى الضغط، ولا يختار المواد إلا بالحجم والشحنة. والإفراز يحدث في الأنابيب بنواقل خاصة، فيختار مادة بعينها.",
          trick: "الترشيح عند الباب بالضغط، والإفراز داخل البيت بالنواقل.",
          page: 1
        },
        {
          en: "The filtration fraction is the fraction of renal plasma flow that is filtered: Filtration fraction = GFR / Renal plasma flow. If renal plasma flow is approximately 625 mL/min and GFR is 125 mL/min, the filtration fraction is 125/625 = 0.20 = 20%. Approximately one-fifth of the plasma entering the glomerular capillaries is filtered in a single passage.",
          ar: "الكسر المرشَّح هو نسبة ما يُرشَّح من البلازما الواصلة إلى الكلية: معدل الترشيح تقسيم تدفق البلازما الكلوي. فإذا كان تدفق البلازما 625 مل في الدقيقة ومعدل الترشيح 125، فالكسر 125 تقسيم 625، أي 0.20 أو 20%. أي أن نحو خُمس البلازما الداخلة إلى الكبيبة يُرشَّح في المرور الواحد.",
          why: "هذا الكسر هو الذي يرفع تركيز البروتين في الدم الخارج من الكبيبة: يُرشَّح خُمس الماء ويبقى البروتين كله، فيرتفع ضغطه الغرواني. وستحتاج هذه الفكرة لفهم أثر الشريّن الصادر وللشعيرات المحيطة بالأنابيب.",
          exam: "إذا ثبت معدل الترشيح ونقص تدفق البلازما، زاد الكسر المرشَّح. وإذا تغيرا بالنسبة نفسها بقي الكسر كما هو.",
          trick: "خُمس يدخل الأنبوب، وأربعة أخماس تكمل في الدم.",
          page: 2
        }
      ],
      quiz: [
        {
          q: "Renal plasma flow is 600 mL/min and GFR is 120 mL/min. What is the filtration fraction?",
          options: ["10%", "20%", "50%", "120%"],
          answer: 1,
          why: "الكسر يساوي معدل الترشيح تقسيم تدفق البلازما: 120 تقسيم 600 يساوي 0.2، أي 20%."
        },
        {
          q: "At a GFR of 125 mL/min, the daily filtrate equals approximately how many times the plasma volume?",
          options: ["4", "15", "60", "180"],
          answer: 2,
          why: "180 لتراً في اليوم تقسيم 3 لترات من البلازما يساوي 60 مرة. والرقم 4 لماء الجسم كله، و15 للسائل خارج الخلايا."
        }
      ]
    },
    {
      id: "t2",
      pages: [2, 3, 4],
      term: "The glomerular filtration barrier",
      title: "حاجز الترشيح: ثلاث طبقات تمرر الماء بسرعة وتمسك البروتين",
      summary: "البطانة المثقبة، ثم الغشاء القاعدي، ثم الخلايا القدمية وشقوقها. معاً تجعل نفاذية الكبيبة نحو 50 ضعف شعيرات العضلات، وتمنع الألبومين والخلايا. والاختيار بالحجم والشحنة معاً، لا بالحجم وحده.",
      words: [
        { en: "Fenestrated endothelium", pron: "فينيستريتد-إندوثيليوم" },
        { en: "Basement membrane", pron: "بيسمنت-ممبرين" },
        { en: "Podocytes", pron: "بودو-سايتس" },
        { en: "Pedicels", pron: "بيدي-سيلز" },
        { en: "Nephrin", pron: "نيف-رين" },
        { en: "Podocin", pron: "بودو-سين" },
        { en: "Mesangial cells", pron: "ميسانجيال-سيلز" }
      ],
      facts: [
        {
          en: "The glomerular capillary membrane is similar to that of other capillaries, except that it has three (instead of the usual two) major layers: fenestrated capillary endothelium, glomerular basement membrane, and podocytes with filtration slits.",
          ar: "غشاء الشعيرات الكبيبية يشبه غشاء الشعيرات الأخرى، لكن فيه ثلاث طبقات رئيسية بدل اثنتين: البطانة الشعرية المثقبة، والغشاء القاعدي الكبيبي، والخلايا القدمية مع شقوق الترشيح.",
          trick: "من الدم إلى البول: ثقوب، ثم شبكة، ثم أصابع متشابكة.",
          page: 2
        },
        {
          en: "The endothelium of the glomerular capillaries is fenestrated, with pores that are 70 to 90 nm in diameter. The endothelial glycocalyx and negatively charged components help restrict plasma proteins. The permeability of the glomerular capillaries is about 50 times that of the capillaries in skeletal muscle.",
          ar: "بطانة الشعيرات الكبيبية مثقبة بفتحات قطرها 70 إلى 90 نانومتر، وطبقة السكريات على سطحها ومكوناتها السالبة الشحنة تساعد على حبس بروتينات البلازما. ونفاذية الشعيرات الكبيبية نحو 50 ضعف نفاذية شعيرات العضلات الهيكلية.",
          why: "الثقوب أكبر بكثير من الألبومين، فهي لا تمنعه بالحجم. لكن شحنتها السالبة تطرد البروتينات السالبة، وهذا جزء من سبب بقاء الألبومين في الدم.",
          confuse: "ثقوب البطانة تمرر الماء بسرعة لكنها ليست الحاجز الأخير أمام البروتين؛ الحاجز يتكون من الطبقات الثلاث معاً.",
          trick: "ثقوب واسعة تحرسها شحنة سالبة.",
          page: 2
        },
        {
          en: "Neutral substances with effective molecular diameters of less than 4 nm are freely filtered, and the filtration of neutral substances with diameters of more than 8 nm approaches zero.",
          ar: "المواد المتعادلة الشحنة التي قطرها الفعلي أقل من 4 نانومتر تُرشَّح بحرية، والتي قطرها أكثر من 8 نانومتر يقترب ترشيحها من الصفر.",
          exam: "رقمان يُحفظان: أقل من 4 يمر بحرية، وأكثر من 8 لا يمر تقريباً، وما بينهما يمر جزئياً حسب الحجم والشحنة.",
          trick: "أربعة تمر، وثمانية تُردّ.",
          page: 3
        },
        {
          en: "Podocytes are specialized epithelial cells on the outer surface of the glomerular capillaries. Their foot processes, called pedicels, interdigitate to form filtration slits approximately 25 nm wide. These gaps are bridged by filtration slit diaphragms containing proteins such as nephrin and podocin. The glomerular basement membrane does not contain visible gaps or pores.",
          ar: "الخلايا القدمية خلايا ظهارية خاصة على السطح الخارجي للشعيرات الكبيبية، وزوائدها القدمية تتشابك فتتكون بينها شقوق ترشيح عرضها نحو 25 نانومتر، يغلقها حجاب رقيق فيه بروتينات مثل النيفرين والبودوسين. أما الغشاء القاعدي فليس فيه فتحات ظاهرة.",
          why: "الماء يمر من بين الزوائد بسهولة، لكن حجاب الشق ببروتيناته يحبس الجزيئات الكبيرة. لذلك فإن أي خلل في النيفرين أو البودوسين، أو انطماس الزوائد القدمية، يفتح الطريق للبروتين.",
          clinical: "الخلل الوراثي في النيفرين أو البودوسين يسبب تسرب البروتين بكثرة إلى البول منذ الصغر، وهذا يبين أن حجاب الشق هو الحارس الأخير.",
          trick: "أصابع متشابكة بينها شباك صيد: الماء يمر، والسمك الكبير يُمسك.",
          check: true,
          page: 3
        },
        {
          en: "Mesangial cells are located between the basal lamina and the endothelium. They are similar to pericytes. The mesangial cells are contractile and play a role in the regulation of glomerular filtration. They secrete the extracellular matrix, take up immune complexes, and are involved in the progression of glomerular disease.",
          ar: "الخلايا المسراقية تقع بين الصفيحة القاعدية والبطانة، وتشبه الخلايا المحيطة بالشعيرات في باقي الجسم. وهي قابلة للانقباض وتشارك في ضبط الترشيح، وتفرز المادة بين الخلايا، وتلتقط المعقدات المناعية، وتشارك في تطور أمراض الكبيبة.",
          why: "حين تنقبض تقلل مساحة الشعيرات المتاحة للترشيح، أي تقلل معامل الترشيح. وحين تلتقط المعقدات المناعية وتفرز المادة بين الخلايا بإفراط يتضخم ما حول الشعيرات، وهذا ما يحدث في بعض أمراض الكبيبة.",
          trick: "المسراقية عاملة متعددة: تنقبض، وتبني، وتنظف.",
          page: 3
        },
        {
          en: "Two important factors determine which substances can pass: molecular size and electrical charge. Small molecules such as sodium, glucose and water are filtered freely. Larger molecules are filtered less easily as their size increases. Negatively charged molecules, particularly large proteins such as albumin, are restricted by the charge properties of the filtration barrier.",
          ar: "عاملان يحددان ما يمر: حجم الجزيء وشحنته. الجزيئات الصغيرة مثل الصوديوم والغلوكوز والماء تُرشَّح بحرية، والأكبر يقل ترشيحها كلما كبر حجمها، والجزيئات السالبة الشحنة، وخصوصاً البروتينات الكبيرة مثل الألبومين، يحبسها الحاجز بشحنته.",
          steps: [
            "قطر الألبومين الفعلي نحو 6 نانومتر، فهو بين 4 و8، ولو كان متعادلاً لمرّ منه جزء.",
            "لكنه سالب الشحنة، والحاجز سالب، فيُطرد ولا يمر إلا قليل جداً."
          ],
          clinical: "إذا فقد الحاجز شحنته السالبة يتسرب الألبومين مع أن الثقوب لم تتسع، وهذا يفسر بعض حالات تسرب البروتين بلا تغير واضح تحت المجهر العادي.",
          trick: "الحجم يقرر من يقترب من الباب، والشحنة تقرر من يدخل.",
          src: "guyton",
          page: 3
        },
        {
          en: "The filtrate resembles plasma in its concentrations of many small dissolved substances, but it contains very little protein and normally no blood cells. The filtration barrier is not simply a sieve with holes of a particular size; its selectivity depends on the combined properties of its layers.",
          ar: "الراشح يشبه البلازما في تراكيز كثير من المواد الصغيرة الذائبة، لكن فيه قليل جداً من البروتين ولا خلايا دم فيه طبيعياً. وحاجز الترشيح ليس منخلاً بثقوب ذات حجم محدد، بل انتقائيته تأتي من صفات طبقاته مجتمعة.",
          confuse: "الراشح ليس بولاً، بل هو بلازما بلا بروتين تقريباً. ما يحدد شكل البول هو ما تفعله الأنابيب بعد ذلك.",
          trick: "الراشح بلازما خلعت بروتينها.",
          page: 4
        }
      ],
      quiz: [
        {
          q: "Which structure contains nephrin and podocin?",
          options: ["Endothelial fenestrations", "Filtration slit diaphragm", "Mesangial matrix", "Efferent arteriole"],
          answer: 1,
          why: "النيفرين والبودوسين بروتينات حجاب شقوق الترشيح بين زوائد الخلايا القدمية."
        },
        {
          q: "Why is albumin (effective diameter about 6 nm) normally almost absent from the filtrate?",
          options: ["It is larger than the endothelial fenestrations", "Its negative charge is repelled by the negatively charged barrier", "It is actively reabsorbed in Bowman's capsule", "It is bound to red blood cells"],
          answer: 1,
          why: "حجمه بين 4 و8 نانومتر فكان يمكن أن يمر جزء منه، لكن شحنته السالبة تطرده من الحاجز السالب، والثقوب أكبر منه كثيراً فهي ليست السبب."
        },
        {
          q: "Neutral molecules with an effective diameter of less than about 4 nm are:",
          options: ["Not filtered", "Freely filtered", "Filtered only if positively charged", "Secreted"],
          answer: 1,
          why: "ما قطره أقل من 4 نانومتر يُرشَّح بحرية، وما فوق 8 يقترب ترشيحه من الصفر."
        }
      ]
    },
    {
      id: "t3",
      pages: [4],
      term: "Clinical correlation: proteinuria and hematuria",
      title: "البروتين والدم في البول: ماذا يعني كل منهما؟",
      summary: "الألبومين في البول يعني غالباً أن حاجز الترشيح لم يعد يحبسه، كما في مرض التغيرات الطفيفة والسكري. والدم في البول ليس طبيعياً أبداً، وقد يأتي من الكبيبة أو من أي مكان آخر في المسالك.",
      words: [
        { en: "Albuminuria", pron: "ألبيو-مينيوريا" },
        { en: "Minimal-change disease", pron: "مينيمل تشينج-ديزيز" },
        { en: "Electron microscopy", pron: "إليكترون-مايكروسكوبي" },
        { en: "Hematuria", pron: "هيما-تيوريا" }
      ],
      facts: [
        {
          en: "When the barrier loses its ability to restrict proteins, albumin passes into the filtrate and appears in the urine. This is called albuminuria. A classic example is minimal-change disease, in which podocyte foot processes become flattened or damaged. The glomeruli may appear almost normal under a routine light microscope, but electron microscopy can reveal the podocyte changes. Proteinuria can also occur in diabetic kidney disease and other glomerular diseases.",
          ar: "حين يفقد الحاجز قدرته على حبس البروتين يمر الألبومين إلى الراشح ويظهر في البول، وهذا يسمى بيلة الألبومين. ومثالها الكلاسيكي مرض التغيرات الطفيفة، حيث تنطمس الزوائد القدمية للخلايا القدمية أو تتضرر. وقد تبدو الكبيبات طبيعية تقريباً تحت المجهر الضوئي، لكن المجهر الإلكتروني يكشف تغيرات الخلايا القدمية. ويحدث تسرب البروتين أيضاً في مرض الكلى السكري وأمراض الكبيبة الأخرى.",
          why: "الزوائد القدمية حين تنطمس يختفي تشابكها وتضيع شقوق الترشيح بأحجبتها، وهي الحارس الأخير أمام البروتين. والتغير صغير الحجم فلا يُرى إلا بالمجهر الإلكتروني.",
          confuse: "مرض التغيرات الطفيفة طبيعي تقريباً تحت المجهر الضوئي، والفرق يظهر بالإلكتروني فقط. وبروتين الأنابيب صغير الحجم كما في المحاضرة الثالثة، أما بروتين الكبيبة فكبير مثل الألبومين.",
          exam: "إذا ذكر السؤال تسرب بروتين مع مجهر ضوئي طبيعي وانطماس الزوائد القدمية بالمجهر الإلكتروني، فالجواب مرض التغيرات الطفيفة.",
          trick: "طفيف تحت الضوء، واضح تحت الإلكترون.",
          page: 4
        },
        {
          en: "If red blood cells are found in urine, is this a normal feature of glomerular filtration? No. Blood cells are normally retained in the circulation. Hematuria requires evaluation because it may arise from glomerular injury or from another part of the urinary tract.",
          ar: "هل وجود كريات الدم الحمراء في البول جزء طبيعي من الترشيح؟ لا، فخلايا الدم تبقى في الدورة طبيعياً. والدم في البول يحتاج تقييماً، لأنه قد يأتي من إصابة الكبيبة أو من أي جزء آخر من المسالك البولية.",
          why: "الخلية الحمراء قطرها نحو 7 آلاف نانومتر، وأكبر ثقب في الحاجز أقل من 100، فلا تمر إلا إذا تمزق الحاجز أو نزفت المسالك نفسها.",
          trick: "الخلية لا تمر من الثقب، فإن ظهرت في البول فهناك جرح.",
          check: true,
          page: 4
        }
      ],
      quiz: [
        {
          q: "A child has heavy proteinuria. Light microscopy of the glomeruli is nearly normal, but electron microscopy shows flattened podocyte foot processes. The most likely diagnosis is:",
          options: ["Minimal-change disease", "Acute tubular necrosis", "Urinary obstruction", "Renal artery stenosis"],
          answer: 0,
          why: "تسرب بروتين مع مجهر ضوئي طبيعي تقريباً وانطماس الزوائد القدمية بالمجهر الإلكتروني هو صورة مرض التغيرات الطفيفة."
        },
        {
          q: "Red blood cells in the urine indicate:",
          options: ["Normal glomerular filtration", "An abnormality that requires evaluation", "Increased filtration fraction only", "Normal tubular secretion"],
          answer: 1,
          why: "خلايا الدم لا تُرشَّح طبيعياً، فوجودها في البول يعني إصابة في الكبيبة أو نزفاً في مكان آخر من المسالك."
        }
      ]
    },
    {
      id: "t4",
      pages: [4, 5],
      term: "GFR = Kf × net filtration pressure",
      title: "معدل الترشيح يساوي معامل الترشيح ضرب صافي ضغط الترشيح",
      summary: "معامل الترشيح يجمع نفاذية الشعيرات ومساحتها، وهو في الكبيبة نحو 400 ضعف غيرها، ولهذا تُرشّح بسرعة بضغط صافٍ صغير. والمرض ينقص المعامل، لكن الضبط اليومي يتم بالضغط لا بالمعامل.",
      words: [
        { en: "Filtration coefficient", pron: "فيلتريشن-كوإفيشنت" },
        { en: "Net filtration pressure", pron: "نت فيلتريشن-بريشر" },
        { en: "Hydraulic conductivity", pron: "هايدرولك-كونداكتيفيتي" }
      ],
      facts: [
        {
          en: "GFR depends on two main factors: the net filtration pressure across the glomerular capillaries and the filtration coefficient (Kf). GFR = Kf × Net filtration pressure (NFP).",
          ar: "معدل الترشيح يعتمد على عاملين: صافي ضغط الترشيح عبر الشعيرات الكبيبية، ومعامل الترشيح. فمعدل الترشيح يساوي معامل الترشيح ضرب صافي ضغط الترشيح.",
          why: "الضغط هو القوة التي تدفع السائل، والمعامل هو سهولة مرور السائل. كمية الماء الخارجة من خرطوم مثقوب تعتمد على ضغط الماء فيه وعلى عدد الثقوب وسعتها.",
          trick: "ترشيح يساوي باب ضرب دفع.",
          page: 4
        },
        {
          en: "The Kf is a measure of the product of the hydraulic conductivity and surface area of the glomerular capillaries. It reflects their permeability to water and their total available surface area for filtration. Because the total GFR for both kidneys is about 125 mL/min and the net filtration pressure is 10 mm Hg, the normal Kf is about 12.5 mL/min per mm Hg. Per 100 grams of kidney weight it averages about 4.2 mL/min per mm Hg, about 400 times as high as the Kf of most other capillary systems.",
          ar: "معامل الترشيح هو حاصل ضرب نفاذية الشعيرات الكبيبية للماء في مساحتها الكلية المتاحة للترشيح. ولأن معدل الترشيح للكليتين نحو 125 مل في الدقيقة وصافي الضغط 10 ملم زئبق، فالمعامل الطبيعي نحو 12.5 مل في الدقيقة لكل ملم زئبق. ولكل 100 غرام من الكلية يبلغ نحو 4.2، وهذا نحو 400 ضعف معامل معظم الشعيرات الأخرى.",
          steps: [
            "المعامل يساوي معدل الترشيح تقسيم صافي الضغط.",
            "125 تقسيم 10 يساوي 12.5 مل في الدقيقة لكل ملم زئبق."
          ],
          why: "لهذا تستطيع الكبيبة أن ترشّح 125 مل في الدقيقة بضغط صافٍ قدره 10 فقط: الباب واسع جداً، فلا تحتاج دفعاً كبيراً.",
          trick: "125 على 10 يساوي 12.5، والكبيبة أوسع بابٍ في الجسم بأربعمئة ضعف.",
          page: 5
        },
        {
          en: "Diseases that damage glomerular capillaries or reduce the number of functioning filtration surfaces can decrease Kf. Long-standing uncontrolled hypertension and diabetes can increase the thickness of the glomerular capillary basement membrane and eventually damage the capillaries. Changes in Kf are not the principal mechanism used for moment-to-moment physiological regulation of GFR; changes in pressure, especially glomerular capillary hydrostatic pressure, are more important.",
          ar: "الأمراض التي تتلف الشعيرات الكبيبية أو تنقص عدد سطوح الترشيح العاملة تنقص معامل الترشيح. وارتفاع الضغط والسكري غير المنضبطين لمدة طويلة يزيدان سماكة الغشاء القاعدي للشعيرات ثم يتلفانها. لكن تغيير المعامل ليس الطريقة الرئيسية لضبط الترشيح لحظة بلحظة؛ الضبط السريع يتم بتغيير الضغط، وخصوصاً الضغط المائي في الشعيرات الكبيبية.",
          why: "المعامل صفة بنائية للشعيرات: سماكة الغشاء وعدد الكبيبات. البناء لا يتغير في ثوانٍ، أما الضغط فيتغير فوراً بانقباض الشريّنين.",
          clinical: "في مرض الكلى المزمن تنقص الكبيبات العاملة، فينقص المعامل ويهبط معدل الترشيح هبوطاً دائماً لا يصححه الضبط اليومي.",
          confuse: "نقص المعامل يعني مرضاً وتلفاً مزمناً، وتغير الضغط يعني ضبطاً طبيعياً سريعاً.",
          trick: "المعامل هو البناء ويتغير بالمرض، والضغط هو المقبض ويتغير كل لحظة.",
          page: 5
        }
      ],
      quiz: [
        {
          q: "GFR is 125 mL/min and net filtration pressure is 10 mm Hg. What is Kf?",
          options: ["1.25 mL/min/mm Hg", "12.5 mL/min/mm Hg", "125 mL/min/mm Hg", "1250 mL/min/mm Hg"],
          answer: 1,
          why: "المعامل يساوي معدل الترشيح تقسيم صافي الضغط: 125 تقسيم 10 يساوي 12.5."
        },
        {
          q: "Moment-to-moment physiological regulation of GFR is achieved mainly by changes in:",
          options: ["Kf", "Glomerular capillary hydrostatic pressure", "Bowman's capsule colloid osmotic pressure", "The number of nephrons"],
          answer: 1,
          why: "المعامل صفة بنائية تتغير بالمرض، أما الضبط السريع فيتم بتغيير الضغط المائي في الكبيبة عبر الشريّنين."
        }
      ]
    },
    {
      id: "t5",
      pages: [5, 6, 7, 8, 9],
      term: "The four forces affecting glomerular filtration",
      title: "القوى الأربع: ضغطان يدفعان وضغطان يسحبان، والصافي 10 فقط",
      summary: "الضغط المائي في الكبيبة يدفع إلى الخارج، والضغط المائي في محفظة بومان يردّ، والضغط الغرواني في الكبيبة يسحب الماء إلى الدم، والضغط الغرواني في المحفظة صفر تقريباً. الحساب: 60 ناقص 18 ناقص 32 يساوي 10.",
      words: [
        { en: "Hydrostatic pressure", pron: "هايدرو-ستاتك بريشر" },
        { en: "Colloid osmotic pressure", pron: "كولويد أوزموتك-بريشر" },
        { en: "Hydronephrosis", pron: "هايدرو-نيفروسيس" },
        { en: "Donnan effect", pron: "دونان-إفكت" }
      ],
      facts: [
        {
          en: "NFP is the balance between forces that promote filtration and forces that oppose it: NFP = PG − PB − ΠG + ΠB. Therefore GFR = Kf (PG − PB − ΠG + ΠB). Under normal conditions, the protein concentration in Bowman's space is very low, so ΠB is approximately zero.",
          ar: "صافي ضغط الترشيح هو محصلة القوى التي تدفع الترشيح والتي تعاكسه: الضغط المائي في الكبيبة، ناقص الضغط المائي في محفظة بومان، ناقص الضغط الغرواني في الكبيبة، زائد الضغط الغرواني في المحفظة. وبما أن البروتين في حيز بومان قليل جداً، يُعدّ الضغط الغرواني فيه صفراً تقريباً.",
          why: "كل ضغط يدفع السائل بعيداً عن مكانه: الضغط المائي في الكبيبة يدفعه خارجها، والضغط المائي في المحفظة يدفعه عائداً. أما الضغط الغرواني فيسحب الماء نحو مكان البروتين: في الكبيبة يسحبه إلى الدم، وفي المحفظة يسحبه إليها.",
          exam: "احفظ الاتجاهات قبل المعادلة، كما ينصح الدكتور: المائي يدفع من مكانه، والغرواني يسحب إلى مكانه.",
          trick: "الماء يدفع، والبروتين يسحب.",
          page: 6
        },
        {
          en: "The glomerular capillary hydrostatic pressure has been estimated to be about 60 mm Hg. Changes in glomerular hydrostatic pressure serve as the primary means for physiological regulation of GFR. It is determined by three variables, each under physiological control: arterial pressure, afferent arteriolar resistance, and efferent arteriolar resistance.",
          ar: "الضغط المائي في الشعيرات الكبيبية نحو 60 ملم زئبق، وتغييره هو الطريقة الرئيسية لضبط معدل الترشيح فسيولوجياً. ويتحدد بثلاثة متغيرات كلها تحت السيطرة: الضغط الشرياني، ومقاومة الشريّن الوارد، ومقاومة الشريّن الصادر.",
          why: "الكبيبة بين شريّنين، فضغطها يشبه ضغط الماء في جزء من أنبوب بين صنبورين: يرتفع إذا فتحت صنبور الدخول أو أغلقت صنبور الخروج، وينخفض في الحالتين المعاكستين.",
          exam: "إذا سُئلت ما أهم قوة في ضبط الترشيح، فهي الضغط المائي في الكبيبة.",
          trick: "ثلاثة تتحكم في الضغط الكبيبي: القلب، والصنبور الأول، والصنبور الثاني.",
          page: 6
        },
        {
          en: "Bowman's capsule hydrostatic pressure is typically about 18 mmHg and opposes filtration. In obstruction of the urinary tract, for example by a stone of calcium or uric acid lodged in the ureter, Bowman capsule pressure can increase markedly, causing serious reduction of GFR, and eventually hydronephrosis (distention and dilation of the renal pelvis and calyces) and kidney damage unless the obstruction is relieved.",
          ar: "الضغط المائي في محفظة بومان نحو 18 ملم زئبق، ويعاكس الترشيح. وفي انسداد المسالك، كحصاة كالسيوم أو حمض اليوريك عالقة في الحالب، يرتفع هذا الضغط كثيراً فيهبط معدل الترشيح بشدة، وقد يحدث استسقاء الكلية، أي توسع الحويضة والكؤوس، ثم تتلف الكلية إن لم يُرفع الانسداد.",
          why: "البول المحبوس خلف الحصاة يرفع الضغط في الحالب ثم الأنابيب ثم المحفظة، فيصير ما يدفع الترشيح وما يعاكسه أقرب إلى التعادل.",
          trick: "سُدّ المصرف فيرتفع الماء في الحوض ولا ينزل ماء جديد.",
          page: 7
        },
        {
          en: "The colloid osmotic pressure of plasma entering the glomerular capillaries is about 28 mm Hg and usually rises to about 36 mm Hg by the efferent end, so the average is about 32 mm Hg. It opposes filtration. Two factors influence it: the arterial plasma colloid osmotic pressure and the filtration fraction.",
          ar: "الضغط الغرواني للبلازما الداخلة إلى الكبيبة نحو 28 ملم زئبق، ويرتفع إلى نحو 36 عند نهايتها الصادرة، فمتوسطه نحو 32، وهو يعاكس الترشيح. ويتأثر بعاملين: الضغط الغرواني للبلازما الشريانية، والكسر المرشَّح.",
          why: "كلما رُشّح ماء على طول الشعيرة بقي البروتين وارتفع تركيزه، فيزيد سحبه للماء. وكلما زاد الكسر المرشَّح زاد هذا الارتفاع.",
          clinical: "في الجفاف الشديد يرتفع تركيز بروتين البلازما، فيزيد الضغط الغرواني ويقل الترشيح قليلاً. وفي نقص البروتين يحدث العكس.",
          trick: "يدخل 28 ويخرج 36، والمتوسط 32.",
          check: true,
          page: 8
        },
        {
          en: "Bowman's capsule colloid osmotic pressure is approximately 0 mmHg because the normal filtrate contains very little protein; it may become more relevant when the filtration barrier is severely damaged. Thus NFP = 60 − 18 − 32 + 0 = 10 mmHg. The net pressure is only 10 mmHg even though the individual pressures are much larger, because the opposing forces cancel much of the force promoting filtration.",
          ar: "الضغط الغرواني في محفظة بومان صفر تقريباً لأن الراشح الطبيعي فيه قليل جداً من البروتين، وقد يصبح مهماً إذا تلف الحاجز بشدة. فصافي ضغط الترشيح يساوي 60 ناقص 18 ناقص 32 زائد صفر، أي 10 ملم زئبق. الصافي صغير مع أن القوى المفردة كبيرة، لأن القوى المعاكسة تلغي معظم القوة الدافعة.",
          steps: [
            "يدفع: 60 من الضغط المائي في الكبيبة.",
            "يعاكس: 18 من الضغط المائي في المحفظة، و32 من الضغط الغرواني في الكبيبة، فالمجموع 50.",
            "الصافي 60 ناقص 50، أي 10 ملم زئبق نحو الخارج."
          ],
          why: "صغر الصافي يعني أن تغيراً صغيراً في أي قوة يغير الترشيح بنسبة كبيرة: لو نقص الضغط الكبيبي 5 فقط لنقص الصافي إلى النصف.",
          exam: "هذه القيم تقديرات من الكتاب وليست قياسات روتينية عند الإنسان السليم، كما ينبه الدكتور، لكنها تُسأل بأرقامها.",
          trick: "ستون ناقص ثمانية عشر ناقص اثنين وثلاثين يساوي عشرة.",
          page: 9
        },
        {
          en: "Increased PG increases GFR; increased PB decreases GFR; increased ΠG decreases GFR; increased ΠB increases GFR; increased Kf increases GFR; decreased Kf decreases GFR.",
          ar: "زيادة الضغط المائي في الكبيبة تزيد الترشيح، وزيادة الضغط المائي في المحفظة تنقصه، وزيادة الضغط الغرواني في الكبيبة تنقصه، وزيادة الضغط الغرواني في المحفظة تزيده، وزيادة المعامل تزيده، ونقصه ينقصه.",
          exam: "سؤال الجدول يأتي بحالة: حصاة في الحالب ترفع ضغط المحفظة، وجفاف يرفع الضغط الغرواني، وتسرب بروتين شديد قد يرفع الضغط الغرواني في المحفظة.",
          trick: "كل ما في الكبيبة يدفع إلا البروتين، وكل ما في المحفظة يردّ إلا البروتين.",
          page: 9
        }
      ],
      quiz: [
        {
          q: "PG = 60 mm Hg, PB = 18 mm Hg, ΠG = 32 mm Hg, ΠB = 0. A ureteric stone raises PB to 30 mm Hg. What is the new net filtration pressure?",
          options: ["10 mm Hg", "-2 mm Hg", "22 mm Hg", "0 mm Hg"],
          answer: 1,
          why: "60 ناقص 30 ناقص 32 يساوي سالب 2؛ أي أن القوى المعاكسة صارت أكبر، فيتوقف الترشيح تقريباً."
        },
        {
          q: "Which change increases GFR?",
          options: ["Increased Bowman's capsule hydrostatic pressure", "Increased glomerular capillary colloid osmotic pressure", "Increased glomerular capillary hydrostatic pressure", "Decreased Kf"],
          answer: 2,
          why: "الضغط المائي في الكبيبة هو القوة الدافعة الرئيسية، فزيادته تزيد الترشيح، والخيارات الأخرى تنقصه."
        },
        {
          q: "Why does glomerular capillary colloid osmotic pressure rise from about 28 to 36 mm Hg along the capillary?",
          options: ["Proteins are secreted into the capillary", "Water is filtered out while proteins remain", "Bowman's pressure falls", "The efferent arteriole adds protein"],
          answer: 1,
          why: "الماء يُرشَّح على طول الشعيرة والبروتين يبقى، فيرتفع تركيزه ويرتفع ضغطه الغرواني."
        }
      ]
    },
    {
      id: "t6",
      pages: [9, 10],
      term: "Why filtration changes along the glomerular capillary",
      title: "لماذا يقل الترشيح على طول الشعيرة؟ وكيف يؤثر تدفق البلازما؟",
      summary: "الماء يخرج والبروتين يبقى، فيرتفع الضغط الغرواني تدريجياً ويعاكس الترشيح أكثر. فإذا قل تدفق البلازما زاد الكسر المرشَّح وارتفع البروتين أسرع، فيقل الترشيح. ولهذا يرتبط تدفق الدم بالترشيح، لكنهما ليسا الشيء نفسه.",
      words: [
        { en: "Renal plasma flow", pron: "رينال بلازما-فلو" },
        { en: "Oncotic pressure", pron: "أونكوتك-بريشر" }
      ],
      facts: [
        {
          en: "As blood travels from the afferent end to the efferent end of the glomerular capillaries, water is filtered out, but most plasma proteins remain in the blood. The concentration of proteins in the remaining plasma increases, so the glomerular capillary colloid osmotic pressure also increases along the capillary and progressively opposes filtration.",
          ar: "حين يسير الدم من النهاية الواردة إلى النهاية الصادرة للشعيرات الكبيبية يُرشَّح منه الماء ويبقى معظم البروتين، فيرتفع تركيز البروتين في البلازما الباقية، ويرتفع الضغط الغرواني على طول الشعيرة، فيعاكس الترشيح أكثر فأكثر.",
          why: "في أول الشعيرة يكون الدفع أكبر من المعاكسة بفرق جيد، وفي آخرها يضيق الفرق لأن الضغط الغرواني ارتفع، فيقل الترشيح في الجزء الأخير.",
          trick: "أول الشعيرة كريم، وآخرها بخيل.",
          page: 9
        },
        {
          en: "If renal plasma flow decreases while GFR initially remains unchanged, a larger fraction of the incoming plasma is filtered. The proteins become more concentrated along the glomerular capillary, increasing colloid osmotic pressure and tending to reduce filtration. Conversely, greater renal plasma flow slows the rise in protein concentration and can support a higher GFR. This is why renal blood flow and GFR are related, but they are not the same variable.",
          ar: "إذا نقص تدفق البلازما الكلوي وبقي معدل الترشيح كما هو في البداية، يُرشَّح كسر أكبر من البلازما الداخلة، فيتركز البروتين أكثر على طول الشعيرة، ويرتفع الضغط الغرواني فيميل الترشيح إلى النقص. وبالعكس، زيادة تدفق البلازما تبطئ ارتفاع البروتين وتدعم ترشيحاً أعلى. ولهذا يرتبط تدفق الدم الكلوي بمعدل الترشيح، لكنهما ليسا متغيراً واحداً.",
          steps: [
            "تدفق 625 مل وترشيح 125: يُرشَّح خُمس البلازما.",
            "لو نقص التدفق إلى 500 وبقي الترشيح 125: يُرشَّح ربع البلازما، فيرتفع البروتين أكثر.",
            "الضغط الغرواني الأعلى يعاكس الترشيح، فيميل الترشيح إلى الهبوط."
          ],
          confuse: "تدفق الدم الكلوي هو كمية الدم المارة، ومعدل الترشيح هو ما يُرشَّح منها. يمكن أن ينقص التدفق ويبقى الترشيح ثابتاً، كما في انقباض الشريّن الصادر المعتدل.",
          trick: "كلما قلّ الماء المار في الإبريق، صار الشاي أثقل أسرع.",
          page: 10
        }
      ],
      quiz: [
        {
          q: "Renal plasma flow falls from 625 to 500 mL/min while GFR initially stays at 125 mL/min. What happens to the filtration fraction?",
          options: ["Falls to 15%", "Stays at 20%", "Rises to 25%", "Rises to 50%"],
          answer: 2,
          why: "125 تقسيم 500 يساوي 0.25، أي 25% بدل 20%، فيتركز البروتين أكثر ويعاكس الترشيح."
        },
        {
          q: "Increasing renal plasma flow, with other determinants unchanged, tends to:",
          options: ["Decrease GFR by raising oncotic pressure faster", "Support a higher GFR by slowing the rise in oncotic pressure", "Have no effect on GFR", "Stop filtration"],
          answer: 1,
          why: "تدفق أكبر يعني أن الكسر المرشَّح أصغر، فيرتفع البروتين أبطأ على طول الشعيرة، ويبقى الترشيح أعلى."
        }
      ]
    },
    {
      id: "t7",
      pages: [10, 11],
      term: "The afferent and efferent arterioles: the main control points",
      title: "الشريّنان الوارد والصادر: صنبور الدخول وصنبور الخروج",
      summary: "انقباض الوارد ينقص الضغط والتدفق والترشيح. وانقباض الصادر يرفع الضغط وينقص التدفق، فيزيد الترشيح قليلاً إذا كان معتدلاً، وينقصه إذا كان شديداً لأن البروتين يتركز كثيراً. وهذا هو الأثر ثنائي الطور.",
      words: [
        { en: "Constriction", pron: "كونس-تركشن" },
        { en: "Dilation", pron: "داي-ليشن" },
        { en: "Biphasic effect", pron: "باي-فيزك إفكت" },
        { en: "Resistance", pron: "ري-زستنس" }
      ],
      facts: [
        {
          en: "The glomerulus lies between two arterioles. Afferent constriction: less blood enters the glomerulus, glomerular hydrostatic pressure decreases, renal blood flow decreases, and GFR generally decreases. Afferent dilation: glomerular hydrostatic pressure rises and GFR generally increases.",
          ar: "الكبيبة تقع بين شريّنين. انقباض الوارد: يدخل دم أقل، فينخفض الضغط المائي الكبيبي ويقل تدفق الدم الكلوي، ويقل الترشيح غالباً. وتوسع الوارد: يرتفع الضغط الكبيبي ويزيد الترشيح غالباً.",
          why: "الوارد قبل الكبيبة، فما يفعله يصيب الضغط والتدفق معاً في الاتجاه نفسه.",
          trick: "أغلق صنبور الدخول فيقل كل شيء.",
          page: 11
        },
        {
          en: "Efferent constriction: blood encounters greater resistance when leaving the glomerulus; glomerular hydrostatic pressure tends to increase, but renal blood flow decreases. Efferent dilation: blood leaves more easily, glomerular hydrostatic pressure tends to decrease, which can reduce GFR.",
          ar: "انقباض الصادر: يواجه الدم مقاومة أكبر وهو يخرج من الكبيبة، فيميل الضغط الكبيبي إلى الارتفاع، لكن تدفق الدم الكلوي يقل. وتوسع الصادر: يخرج الدم بسهولة، فيميل الضغط الكبيبي إلى الانخفاض، وقد يقل الترشيح.",
          why: "الصادر بعد الكبيبة، فانقباضه يحبس الدم فيها فيرتفع ضغطها، لكنه يبطئ مرور الدم في الكلية كلها.",
          confuse: "الوارد يحرّك الضغط والتدفق في الاتجاه نفسه، والصادر يحرّكهما في اتجاهين متعاكسين.",
          trick: "أغلق صنبور الخروج فيرتفع الماء في الحوض، لكن الجريان يبطؤ.",
          page: 11
        },
        {
          en: "Efferent constriction has a biphasic effect. Moderate constriction: glomerular capillary pressure rises, so GFR may increase slightly or be maintained. Severe constriction (more than about a 3-fold increase in efferent resistance): renal plasma flow falls substantially, the filtration fraction and glomerular protein concentration rise, and there is a rapid nonlinear increase in colloid osmotic pressure caused by the Donnan effect; GFR may then decrease.",
          ar: "انقباض الصادر له أثر ثنائي الطور: الانقباض المعتدل يرفع الضغط الكبيبي فيزيد الترشيح قليلاً أو يبقى ثابتاً. والانقباض الشديد، أي زيادة مقاومة الصادر أكثر من 3 أضعاف تقريباً، ينقص تدفق البلازما كثيراً، فيرتفع الكسر المرشَّح وتركيز البروتين، ويرتفع الضغط الغرواني ارتفاعاً سريعاً غير خطي بسبب أثر دونان، فيقل الترشيح.",
          steps: [
            "معتدل: الضغط الكبيبي يرتفع، والضغط الغرواني يرتفع قليلاً، فالصافي يزيد قليلاً.",
            "شديد: التدفق ينهار، والكسر المرشَّح يكبر كثيراً، فيقفز الضغط الغرواني.",
            "أثر دونان: الأيونات المرتبطة بالبروتين لها أثر تناضحي أيضاً، فكلما زاد البروتين زاد ضغطه الغرواني أسرع من زيادته هو.",
            "حين يفوق ارتفاع الضغط الغرواني ارتفاع الضغط المائي ينقص الصافي، فيقل الترشيح."
          ],
          exam: "لا تقل إن انقباض الصادر يزيد الترشيح دائماً؛ الجواب يعتمد على شدته، والحد الفاصل نحو 3 أضعاف المقاومة.",
          trick: "قليل من الصادر يرفع الترشيح، وكثيره يخنقه.",
          page: 11
        },
        {
          en: "Afferent constriction: renal blood flow decreases, GFR decreases. Afferent dilation: both increase. Moderate efferent constriction: renal blood flow decreases, GFR often maintained or slightly increased. Severe efferent constriction: renal blood flow markedly decreases, GFR can decrease. Efferent dilation: renal blood flow usually increases, GFR tends to decrease.",
          ar: "خلاصة الجدول: انقباض الوارد ينقص التدفق والترشيح، وتوسعه يزيدهما. وانقباض الصادر المعتدل ينقص التدفق ويبقي الترشيح أو يزيده قليلاً، والشديد ينقص التدفق كثيراً وقد ينقص الترشيح. وتوسع الصادر يزيد التدفق غالباً وينقص الترشيح.",
          exam: "هذا الجدول يأتي بأسماء الأدوية والهرمونات: الأنجيوتنسين الثاني يقبض الصادر، ومثبطات الإنزيم المحول توسع الصادر، ومضادات الالتهاب غير الستيرويدية تحرم الوارد من التوسع.",
          trick: "الوارد يحمل الاثنين معاً، والصادر يفرّق بينهما.",
          page: 11
        }
      ],
      quiz: [
        {
          q: "Moderate efferent arteriolar constriction typically causes:",
          options: ["Decreased RBF and decreased GFR", "Decreased RBF and maintained or slightly increased GFR", "Increased RBF and increased GFR", "No change in RBF"],
          answer: 1,
          why: "الصادر يحبس الدم في الكبيبة فيرتفع ضغطها، لكنه يبطئ مرور الدم فيقل التدفق، والترشيح يبقى أو يزيد قليلاً."
        },
        {
          q: "Why does severe efferent constriction (more than 3-fold) reduce GFR?",
          options: ["Glomerular hydrostatic pressure falls", "Bowman's pressure rises", "Plasma flow falls, filtration fraction rises and oncotic pressure increases nonlinearly", "Kf increases"],
          answer: 2,
          why: "التدفق ينهار والكسر المرشَّح يكبر، فيقفز الضغط الغرواني بأثر دونان حتى يفوق ارتفاع الضغط المائي، فينقص الصافي."
        },
        {
          q: "Afferent arteriolar dilation will:",
          options: ["Decrease GFR and RBF", "Increase GFR and RBF", "Increase GFR and decrease RBF", "Decrease GFR and increase RBF"],
          answer: 1,
          why: "الوارد قبل الكبيبة، فتوسعه يزيد الدم الداخل، فيرتفع الضغط الكبيبي والتدفق معاً."
        }
      ]
    },
    {
      id: "t8",
      pages: [11, 12, 13],
      term: "Renal autoregulation and the myogenic mechanism",
      title: "التنظيم الذاتي: الكلية تثبت ترشيحها مع تغير الضغط",
      summary: "بين ضغط 75 و160 تقريباً يتغير الترشيح أقل من 10%. لولا ذلك لرفع ارتفاع الضغط من 100 إلى 125 البول من 1.5 إلى 46.5 لتراً في اليوم. والآلية العضلية أسرعها: جدار الوارد يتمدد فيدخل الكالسيوم فينقبض.",
      words: [
        { en: "Autoregulation", pron: "أوتو-ريغيوليشن" },
        { en: "Myogenic mechanism", pron: "مايو-جينك ميكانيزم" },
        { en: "Glomerulotubular balance", pron: "غلوميريولو-تيوبيولر بالانس" },
        { en: "Stretch-activated channels", pron: "ستريتش أكتيفيتد-تشانلز" }
      ],
      facts: [
        {
          en: "Autoregulation means that the kidneys can maintain relatively stable renal blood flow and GFR despite changes in arterial blood pressure. It is an intrinsic property of the kidneys, operating without continuous instructions from the brain. A decrease in arterial pressure to as low as 70 to 75 mm Hg or an increase to as high as 160 to 180 mm Hg usually changes the GFR less than 10%.",
          ar: "التنظيم الذاتي يعني أن الكليتين تحافظان على تدفق دم وترشيح ثابتين نسبياً مع تغير ضغط الدم الشرياني، وهو صفة داخلية في الكلية تعمل بلا أوامر مستمرة من الدماغ. فهبوط الضغط إلى 70 أو 75 ملم زئبق، أو ارتفاعه إلى 160 أو 180، يغير الترشيح عادة أقل من 10%.",
          why: "ضغط الدم يتغير حين نقف أو نتمرن أو ننام أو نتوتر. لو تبعه الترشيح لتأرجح البول والأملاح بشدة مع كل حركة.",
          clinical: "خارج هذا المدى يفشل التنظيم: في الصدمة يهبط الضغط تحت 70 فيهبط الترشيح ويقل البول.",
          trick: "من 75 إلى 160 الكلية لا تهتز.",
          page: 13
        },
        {
          en: "Normally GFR is about 180 L/day and tubular reabsorption is 178.5 L/day, leaving 1.5 L/day. In the absence of autoregulation, a relatively small increase in blood pressure (from 100 to 125 mm Hg) would cause a similar 25% increase in GFR (from about 180 to 225 L/day). If tubular reabsorption remained constant at 178.5 L/day, urine flow would increase to 46.5 L/day, a total increase of more than 30-fold, and the 3-liter plasma volume would quickly be depleted.",
          ar: "الطبيعي: ترشيح 180 لتراً وإعادة 178.5، فيبقى 1.5 لتر بول. ولولا التنظيم الذاتي، فإن ارتفاع الضغط من 100 إلى 125 فقط يرفع الترشيح 25%، من 180 إلى 225 لتراً. ولو بقيت الإعادة 178.5 لصار البول 46.5 لتراً في اليوم، أي أكثر من 30 ضعفاً، ولنفدت البلازما وحجمها 3 لترات بسرعة.",
          steps: [
            "125 تقسيم 100 يساوي 1.25، أي زيادة 25%.",
            "180 ضرب 1.25 يساوي 225 لتراً.",
            "225 ناقص 178.5 يساوي 46.5 لتراً، و46.5 تقسيم 1.5 يساوي 31 ضعفاً."
          ],
          why: "في الواقع لا يحدث هذا لسببين: التنظيم الذاتي يمنع تغيراً كبيراً في الترشيح، والأنابيب نفسها تزيد إعادتها حين يزيد الترشيح، وهذا يسمى التوازن الكبيبي الأنبوبي.",
          trick: "ربع زيادة في الضغط تصير ثلاثين ضعفاً في البول لولا الحارسان.",
          page: 13
        },
        {
          en: "The myogenic mechanism is the ability of individual blood vessels to resist stretching during increased arterial pressure. Stretch of the vascular wall allows increased movement of calcium ions from the extracellular fluid into the cells, through stretch-activated Ca2+ channels, causing contraction. When arterial pressure rises, the afferent arteriole stretches, contracts, and its resistance increases, limiting the transmission of the increased pressure to the glomerular capillaries. When pressure decreases, the afferent arteriole relaxes.",
          ar: "الآلية العضلية هي قدرة الأوعية على مقاومة التمدد حين يرتفع الضغط: تمدد الجدار يفتح قنوات كالسيوم تُفتح بالتمدد، فيدخل الكالسيوم إلى الخلايا العضلية فتنقبض. فحين يرتفع الضغط الشرياني يتمدد الشريّن الوارد ثم ينقبض، فتزيد مقاومته، فلا يصل الضغط الزائد إلى الشعيرات الكبيبية. وحين ينخفض الضغط يرتخي الوارد.",
          why: "الوارد يعمل كصمام يرد على الضغط مباشرة: ضغط أعلى يعني انقباضاً أكبر، فيبقى الضغط بعده ثابتاً تقريباً. وهي سريعة لأنها لا تحتاج إشارة من مكان آخر.",
          clinical: "ارتفاع الضغط المزمن يتلف الشعيرات الكبيبية؛ التنظيم يحمي الكلية لكنه لا يمنع الضرر تماماً إذا طال ارتفاع الضغط أو اشتد.",
          confuse: "الآلية العضلية تستشعر تمدد جدار الوعاء، والتلقيم الراجع الأنبوبي الكبيبي يستشعر الملح في الأنبوب.",
          trick: "شُدّ الجدار يقاومك: تمدد، ثم كالسيوم، ثم انقباض.",
          page: 12
        }
      ],
      quiz: [
        {
          q: "Without autoregulation, arterial pressure rises from 100 to 125 mm Hg and GFR rises 25%. If reabsorption stays at 178.5 L/day, urine output becomes about:",
          options: ["1.5 L/day", "19.3 L/day", "46.5 L/day", "225 L/day"],
          answer: 2,
          why: "الترشيح يصير 180 ضرب 1.25، أي 225 لتراً، ناقص 178.5 يساوي 46.5 لتراً في اليوم."
        },
        {
          q: "The myogenic response of the afferent arteriole to increased arterial pressure is triggered by:",
          options: ["Increased NaCl at the macula densa", "Stretch of the vessel wall opening calcium channels", "Sympathetic nerve stimulation", "Increased angiotensin II"],
          answer: 1,
          why: "التمدد يفتح قنوات الكالسيوم في العضلات الملساء فتنقبض، بلا حاجة إلى إشارة من الأنبوب أو الأعصاب."
        },
        {
          q: "Within which approximate range of arterial pressure does GFR change by less than 10%?",
          options: ["20–50 mm Hg", "75–160 mm Hg", "180–250 mm Hg", "Only at exactly 100 mm Hg"],
          answer: 1,
          why: "في المحاضرة: من 70 أو 75 إلى 160 أو 180 ملم زئبق يتغير الترشيح عادة أقل من 10%."
        }
      ]
    },
    {
      id: "t9",
      pages: [13, 14, 15],
      term: "Tubuloglomerular feedback (macula densa feedback)",
      title: "التلقيم الراجع الأنبوبي الكبيبي: البقعة الكثيفة تقيس الملح وتضبط الشريّنين",
      summary: "البقعة الكثيفة في أول الأنبوب البعيد تقيس كلوريد الصوديوم الواصل إليها. ملح أكثر يعني ترشيحاً زائداً، فتقبض الوارد بالأدينوسين وتنقص الرينين. وملح أقل يعني ترشيحاً ناقصاً، فتوسع الوارد وتزيد الرينين، والأنجيوتنسين الثاني يقبض الصادر.",
      words: [
        { en: "Macula densa", pron: "ماكيولا-دينسا" },
        { en: "Juxtaglomerular apparatus", pron: "جكستا-غلوميريولر أباراتس" },
        { en: "Adenosine", pron: "أدينو-سين" },
        { en: "Renin", pron: "ري-نن" },
        { en: "Angiotensin II", pron: "أنجيو-تنسين تو" }
      ],
      facts: [
        {
          en: "Unlike the myogenic mechanism, tubuloglomerular feedback (TGF) uses information from the renal tubule. The kidney needs to know how much sodium chloride is reaching the early distal tubule. The key sensor is a group of specialized cells called the macula densa, part of the juxtaglomerular apparatus, where the distal tubule comes close to the afferent arteriole. The juxtaglomerular complex consists of macula densa cells in the initial portion of the distal tubule and juxtaglomerular cells in the walls of the afferent and efferent arterioles.",
          ar: "على عكس الآلية العضلية، يأخذ التلقيم الراجع الأنبوبي الكبيبي معلومته من الأنبوب: الكلية تحتاج أن تعرف كم يصل من كلوريد الصوديوم إلى أول الأنبوب البعيد. والمستشعر خلايا خاصة اسمها البقعة الكثيفة، وهي جزء من الجهاز المجاور للكبيبة حيث يلامس الأنبوب البعيد الشريّن الوارد. ويتكون هذا الجهاز من خلايا البقعة الكثيفة في أول الأنبوب البعيد، والخلايا المجاورة للكبيبة في جدار الشريّنين.",
          why: "الأنبوب البعيد يعود في مساره ليلامس كبيبته نفسها، فتستطيع كل كُلْيون أن تراقب نتيجة ترشيحها وتصححه.",
          trick: "الأنبوب يعود إلى بيته ليخبر الكبيبة: وصلني ملح كثير أو قليل.",
          page: 13
        },
        {
          en: "When GFR rises, more fluid and sodium chloride reach the macula densa. The macula densa senses the increased delivery and activates signaling that includes ATP and adenosine. Adenosine contributes to constriction of the afferent arteriole. The macula densa also reduces renin release. This is a negative-feedback mechanism: the response opposes the original increase in GFR.",
          ar: "حين يزيد الترشيح يصل إلى البقعة الكثيفة سائل وكلوريد صوديوم أكثر، فتستشعر الزيادة وتطلق إشارات منها جزيء الطاقة والأدينوسين. والأدينوسين يساهم في قبض الشريّن الوارد. وتقلل البقعة الكثيفة أيضاً إفراز الرينين. وهذا تلقيم راجع سلبي: الاستجابة تعاكس الزيادة الأولى في الترشيح.",
          steps: [
            "ترشيح أكثر.",
            "ملح أكثر يصل إلى البقعة الكثيفة.",
            "أدينوسين، فينقبض الوارد، ويقل الرينين.",
            "ينخفض الضغط الكبيبي، فيعود الترشيح نحو طبيعته."
          ],
          confuse: "الأدينوسين يوسع معظم أوعية الجسم، لكنه في الشريّن الوارد للكلية يقبضه.",
          trick: "ملح كثير، أدينوسين، وارد يُغلق.",
          page: 14
        },
        {
          en: "When GFR falls, less sodium chloride reaches the macula densa. The response tends to dilate the afferent arteriole, increase renin release from juxtaglomerular cells, and increase angiotensin II formation, which can constrict the efferent arteriole and help preserve glomerular pressure. Together these responses bring GFR toward its previous level.",
          ar: "حين يقل الترشيح يصل ملح أقل إلى البقعة الكثيفة، فتكون الاستجابة: توسيع الشريّن الوارد، وزيادة إفراز الرينين من الخلايا المجاورة للكبيبة، فيزيد تكوين الأنجيوتنسين الثاني الذي يقبض الشريّن الصادر ويحفظ الضغط الكبيبي. وهذه الاستجابات معاً تعيد الترشيح نحو مستواه السابق.",
          why: "توسيع الصنبور الأول وتضييق الصنبور الثاني يرفعان الضغط بين الصنبورين معاً، فهي ضربة مزدوجة للحفاظ على الترشيح.",
          clinical: "مريض يعتمد ترشيحه على هذا الأنجيوتنسين، كما في تضيق الشريانين الكلويين، يهبط ترشيحه إذا أُعطي مثبط الإنزيم المحول.",
          trick: "ملح قليل: افتح الدخول بنفسك، وأغلق الخروج بالأنجيوتنسين.",
          page: 15
        },
        {
          en: "The main signal for tubuloglomerular feedback is sodium chloride delivery to the macula densa, not simply a direct measurement of GFR. Changes in tubular sodium chloride reabsorption can therefore alter feedback even when the initial change did not originate in the glomerulus.",
          ar: "الإشارة الرئيسية للتلقيم الراجع هي كمية كلوريد الصوديوم الواصلة إلى البقعة الكثيفة، لا قياس مباشر لمعدل الترشيح. ولهذا فإن أي تغير في إعادة امتصاص الملح في الأنابيب يغير التلقيم، حتى لو لم يبدأ التغير في الكبيبة.",
          exam: "هذه الفكرة تفسر وجبة البروتين والسكري في الصفحات القادمة: الأنبوب القريب يعيد ملحاً أكثر، فيصل ملح أقل إلى البقعة الكثيفة، فتظن أن الترشيح ناقص، فتزيده.",
          trick: "البقعة الكثيفة لا ترى الكبيبة، بل ترى الملح فقط.",
          page: 15
        }
      ],
      quiz: [
        {
          q: "Increased NaCl delivery to the macula densa causes:",
          options: ["Afferent dilation and increased renin", "Afferent constriction and decreased renin", "Efferent dilation only", "Increased GFR"],
          answer: 1,
          why: "الملح الزائد يعني ترشيحاً زائداً، فتطلق البقعة الكثيفة الأدينوسين فينقبض الوارد، ويقل الرينين، فيعود الترشيح إلى الطبيعي."
        },
        {
          q: "Which mediator released by the macula densa signaling constricts the afferent arteriole?",
          options: ["Nitric oxide", "Adenosine", "Prostaglandin E2", "Bradykinin"],
          answer: 1,
          why: "الأدينوسين يقبض الشريّن الوارد في الكلية مع أنه يوسع معظم أوعية الجسم."
        },
        {
          q: "The primary variable sensed in tubuloglomerular feedback is:",
          options: ["Arterial pressure", "Afferent wall stretch", "NaCl delivery to the macula densa", "Plasma protein concentration"],
          answer: 2,
          why: "البقعة الكثيفة تستشعر الملح الواصل إليها، لا الترشيح مباشرة ولا تمدد الجدار؛ التمدد إشارة الآلية العضلية."
        }
      ]
    },
    {
      id: "t10",
      pages: [15, 16],
      term: "Hormones and local mediators that influence GFR",
      title: "الهرمونات والوسائط: من يقبض ومن يوسع، ولماذا يحمي الأنجيوتنسين الترشيح",
      summary: "التنبيه الودي القوي والنورأدرينالين والإندوثيلين تقبض الشريّنات فتنقص الترشيح. الأنجيوتنسين الثاني يقبض الصادر أكثر، فيحفظ الترشيح حين يقل الدم. وأكسيد النيتريك والبروستاغلاندينات توسع وتحمي التروية، خصوصاً تحت الضغط.",
      words: [
        { en: "Norepinephrine", pron: "نور-إبينفرين" },
        { en: "Endothelin", pron: "إندو-ثيلين" },
        { en: "Nitric oxide", pron: "نايترك-أوكسايد" },
        { en: "Prostaglandins", pron: "بروستا-غلاندينز" },
        { en: "Hemorrhage", pron: "هيمو-ريج" }
      ],
      facts: [
        {
          en: "Strong sympathetic stimulation constricts renal arterioles and decreases GFR; norepinephrine and epinephrine cause vasoconstriction and decrease GFR; endothelin is a potent vasoconstrictor and usually decreases GFR; nitric oxide causes vasodilation and tends to increase GFR; prostaglandins, especially PGE2 and PGI2, help preserve renal vasodilation and support GFR, particularly during stress.",
          ar: "التنبيه الودي القوي يقبض الشريّنات الكلوية وينقص الترشيح، والنورأدرينالين والأدرينالين يقبضان الأوعية وينقصانه، والإندوثيلين قابض قوي وينقصه غالباً، وأكسيد النيتريك موسّع ويميل إلى زيادته، والبروستاغلاندينات، وخصوصاً من النوعين هـ2 وأ2، تحفظ توسع الأوعية الكلوية وتدعم الترشيح، وخصوصاً تحت الضغط.",
          trick: "القابضون ثلاثة: الأعصاب الودية وهرموناتها والإندوثيلين. والموسّعان اثنان: أكسيد النيتريك والبروستاغلاندينات.",
          page: 15
        },
        {
          en: "Most kidney blood vessels, including the afferent and efferent arterioles, are richly innervated by sympathetic fibers. Strong activation can constrict the renal arterioles and decrease renal blood flow and GFR; moderate or mild stimulation has little influence. During severe hemorrhage or other severe stress, the immediate priority is to maintain arterial pressure and blood flow to vital organs such as the heart and brain; reduced renal blood flow also helps limit urinary loss of water and sodium.",
          ar: "معظم أوعية الكلية، ومنها الشريّنان الوارد والصادر، غنية بالأعصاب الودية. التنبيه القوي يقبضها فيقل تدفق الدم والترشيح، أما التنبيه الخفيف أو المعتدل فأثره قليل. وفي النزف الشديد أو الضغط الشديد تكون الأولوية للحفاظ على ضغط الدم وتروية الأعضاء الحيوية كالقلب والدماغ، وقلة تدفق الدم الكلوي تقلل أيضاً فقدان الماء والصوديوم في البول.",
          why: "الكلية تأخذ في الراحة نحو خُمس ما يضخه القلب، وهو كثير بالنسبة لحجمها. في النزف يُعاد توزيع هذا الدم إلى الدماغ والقلب، ويُحفظ الماء والملح في الجسم بدل خسارتهما في البول.",
          clinical: "لهذا يقل البول في الصدمة النزفية، وطول هذه الحالة قد يتلف الكلية.",
          trick: "في الطوارئ الكلية تتنازل عن دمها للقلب والدماغ.",
          check: true,
          page: 16
        },
        {
          en: "Angiotensin II is particularly important when blood volume or renal perfusion decreases. Under many physiological conditions it constricts the efferent arteriole more strongly than the afferent arteriole. This reduces renal blood flow and helps maintain glomerular capillary pressure and GFR. It also promotes sodium and water retention. However, very high angiotensin II activity or severe efferent constriction can ultimately reduce GFR.",
          ar: "الأنجيوتنسين الثاني مهم خصوصاً حين يقل حجم الدم أو تروية الكلية. وهو في كثير من الحالات يقبض الشريّن الصادر أكثر من الوارد، فيقل تدفق الدم الكلوي ويُحفظ الضغط الكبيبي والترشيح. ويزيد أيضاً احتباس الصوديوم والماء. لكن نشاطه المفرط أو الانقباض الشديد للصادر قد ينقص الترشيح في النهاية.",
          why: "في الكتاب أن الشريّن الوارد محمي نسبياً من أثر الأنجيوتنسين الثاني لأنه يطلق موسّعات، وخصوصاً أكسيد النيتريك والبروستاغلاندينات، تعاكس الانقباض فيه، بينما الصادر حساس جداً له. فيبقى الدخول مفتوحاً ويضيق الخروج، فيرتفع الضغط بينهما.",
          exam: "تذكّر الأثر ثنائي الطور: الأنجيوتنسين بكمية معتدلة يحفظ الترشيح، وبكمية مفرطة قد ينقصه.",
          trick: "الأنجيوتنسين يضيّق باب الخروج والموسّعات تحرس باب الدخول.",
          src: "guyton",
          page: 16
        },
        {
          en: "Nitric oxide helps maintain renal vasodilation and normal renal blood flow. Prostaglandins also help protect renal perfusion, especially when the sympathetic nervous system or angiotensin II is causing vasoconstriction. These local mediators are important clinically because some drugs inhibit their production.",
          ar: "أكسيد النيتريك يحفظ توسع الأوعية الكلوية وتدفق الدم الطبيعي، والبروستاغلاندينات تحمي التروية أيضاً، خصوصاً حين يقبض الجهاز الودي أو الأنجيوتنسين الثاني الأوعية. وهذه الوسائط مهمة سريرياً لأن بعض الأدوية تمنع تكوينها.",
          why: "حين يزداد القبض تزيد الكلية إفراز البروستاغلاندينات لتحمي الشريّن الوارد. فهي فرامل على القبض، تظهر أهميتها حين يكون القبض قوياً.",
          trick: "البروستاغلاندينات مظلة الوارد وقت العاصفة.",
          page: 16
        }
      ],
      quiz: [
        {
          q: "Why does angiotensin II help maintain GFR when renal perfusion falls?",
          options: ["It dilates the efferent arteriole", "It constricts the efferent arteriole more than the afferent", "It increases Kf", "It decreases plasma oncotic pressure"],
          answer: 1,
          why: "الوارد محمي بالموسّعات والصادر حساس له، فيضيق الخروج ويبقى الدخول مفتوحاً، فيرتفع الضغط الكبيبي ويُحفظ الترشيح."
        },
        {
          q: "Mild sympathetic stimulation of the kidney typically has:",
          options: ["A large effect, stopping filtration", "Little influence on renal blood flow and GFR", "A vasodilator effect", "An effect only on Kf"],
          answer: 1,
          why: "التنبيه الخفيف أثره قليل، والقوي فقط كما في النزف الشديد يقبض الشريّنات وينقص الترشيح."
        }
      ]
    },
    {
      id: "t11",
      pages: [16, 17],
      term: "Clinical pharmacology: why some drugs reduce GFR",
      title: "أدوية تنقص الترشيح: مضادات الالتهاب ومثبطات الأنجيوتنسين",
      summary: "مضاد الالتهاب غير الستيرويدي يمنع البروستاغلاندينات التي تحمي الوارد، فيهبط الترشيح عند الجفاف. ومثبط الإنزيم المحول أو حاصر المستقبل يرخي الصادر، فيهبط الترشيح عند من يعتمد على الأنجيوتنسين، مثل تضيق الشريانين الكلويين.",
      words: [
        { en: "Nonsteroidal anti-inflammatory drugs", pron: "نون ستيرويدل-أنتي إنفلاماتوري" },
        { en: "Ibuprofen", pron: "آيبيو-بروفين" },
        { en: "ACE inhibitors", pron: "إيس-إنهيبيتورز" },
        { en: "Angiotensin receptor blockers", pron: "أنجيوتنسين ريسبتور-بلوكرز" },
        { en: "Renal artery stenosis", pron: "رينال آرتري-ستينوسيس" }
      ],
      facts: [
        {
          en: "A patient with dehydration takes an NSAID such as ibuprofen. During dehydration, the kidneys may depend more heavily on local vasodilators, including prostaglandins, to preserve renal blood flow. NSAIDs inhibit prostaglandin synthesis, allowing greater renal vasoconstriction, reduced renal blood flow and lower GFR. The risk is particularly important in volume depletion and chronic kidney disease. NSAIDs do not reduce GFR simply because they are filtered by the kidney.",
          ar: "مريض مصاب بالجفاف يتناول مضاد التهاب غير ستيرويدي مثل الآيبوبروفين. في الجفاف تعتمد الكلية أكثر على الموسّعات المحلية ومنها البروستاغلاندينات لتحفظ تدفق الدم. والدواء يمنع تكوين البروستاغلاندينات، فيشتد قبض الأوعية الكلوية ويقل تدفق الدم والترشيح. والخطر أكبر في نقص الحجم ومرض الكلى المزمن. والدواء لا ينقص الترشيح لأنه يُرشَّح، بل لأنه يغيّر توتر الأوعية.",
          steps: [
            "الجفاف يرفع الأنجيوتنسين والتنبيه الودي، فيقبضان الأوعية.",
            "الكلية تطلق البروستاغلاندينات لتحمي الشريّن الوارد.",
            "الدواء يمنعها، فيبقى القبض بلا معاكس، فينقبض الوارد ويهبط الترشيح."
          ],
          clinical: "انتبه لمريض مسن مصاب بالقيء أو الإسهال يتناول هذه الأدوية للألم: قد يصاب بإصابة كلوية حادة.",
          trick: "الجفاف ينزع المظلة الأولى، والدواء ينزع الثانية.",
          page: 17
        },
        {
          en: "ACE inhibitors and ARBs reduce the effects of angiotensin II. In a patient whose kidney function depends strongly on angiotensin II–mediated efferent constriction, sudden blockade may dilate the efferent arteriole, glomerular capillary pressure can fall, and GFR decreases. This is particularly important in significant bilateral renal artery stenosis, renal artery stenosis of a solitary functioning kidney, severe volume depletion, and other states of reduced renal perfusion.",
          ar: "مثبطات الإنزيم المحول للأنجيوتنسين وحاصرات مستقبله تمنع أثر الأنجيوتنسين الثاني. فإذا كان ترشيح المريض يعتمد بقوة على قبض الصادر بالأنجيوتنسين، فإن منعه فجأة يرخي الصادر فيهبط الضغط الكبيبي ويقل الترشيح. وهذا مهم خصوصاً في تضيق الشريانين الكلويين المهم، وتضيق شريان الكلية الوحيدة العاملة، والجفاف الشديد، وأي حالة نقص في تروية الكلية.",
          why: "في التضيق يصل إلى الكبيبة ضغط قليل، فتعتمد على الأنجيوتنسين ليضيّق باب الخروج ويحفظ الضغط بين البابين. إذا فُتح باب الخروج فجأة هبط الضغط.",
          clinical: "هبوط معتدل في الترشيح بعد بدء هذه الأدوية قد يحدث ولا يعني بالضرورة إصابة كلوية، لكن يجب متابعة وظيفة الكلية والبوتاسيوم، والهبوط الكبير أو المستمر يحتاج تقييماً.",
          exam: "إذا ذُكر في السؤال ارتفاع كبير في الكرياتينين بعد بدء مثبط الإنزيم المحول، ففكّر في تضيق الشريانين الكلويين.",
          trick: "الكلية الضعيفة الإمداد تمسك باب الخروج بالأنجيوتنسين؛ لا تفتحه فجأة.",
          page: 17
        }
      ],
      quiz: [
        {
          q: "An elderly patient with diarrhea and dehydration takes ibuprofen for pain and develops acute kidney injury. The main mechanism is:",
          options: ["Ibuprofen is nephrotoxic only because it is filtered", "Loss of prostaglandin-mediated afferent vasodilation", "Efferent dilation by ibuprofen", "Increased Kf"],
          answer: 1,
          why: "في الجفاف تحمي البروستاغلاندينات الشريّن الوارد، والدواء يمنعها فيشتد القبض ويهبط الترشيح."
        },
        {
          q: "Serum creatinine rises sharply after starting an ACE inhibitor. Which condition is most likely?",
          options: ["Bilateral renal artery stenosis", "Minimal-change disease", "High-protein diet", "Hyperaldosteronism"],
          answer: 0,
          why: "مع التضيق يعتمد الترشيح على قبض الصادر بالأنجيوتنسين، فمنعه يرخي الصادر فيهبط الضغط الكبيبي والترشيح ويرتفع الكرياتينين."
        }
      ]
    },
    {
      id: "t12",
      pages: [17, 18],
      term: "High-protein meals, diabetes, and GFR",
      title: "وجبة البروتين والسكري: لماذا يزيد الترشيح؟",
      summary: "الأحماض الأمينية أو الغلوكوز الزائدة تُستعاد في القريب مع الصوديوم، فيصل ملح أقل إلى البقعة الكثيفة، فتوسع الوارد ويزيد الترشيح. هذا يفسر فرط الترشيح في أول السكري، الذي قد يتلف الكلية مع الوقت.",
      words: [
        { en: "Hyperfiltration", pron: "هايبر-فلتريشن" },
        { en: "Hyperglycemia", pron: "هايبر-غلايسيميا" },
        { en: "Diabetic kidney disease", pron: "دايابتك كيدني-ديزيز" }
      ],
      facts: [
        {
          en: "After a high-protein meal, amino acid delivery to the proximal tubule increases. Amino acids are reabsorbed along with sodium. This can reduce sodium chloride delivery to the macula densa, leading to tubuloglomerular feedback–mediated afferent arteriolar dilation and an increase in renal blood flow and GFR. The response helps accommodate the increased load of protein metabolism, including urea production.",
          ar: "بعد وجبة غنية بالبروتين يصل إلى الأنبوب القريب أحماض أمينية أكثر، وهي تُستعاد مع الصوديوم، فيصل كلوريد صوديوم أقل إلى البقعة الكثيفة، فيتوسع الشريّن الوارد بالتلقيم الراجع ويزيد تدفق الدم والترشيح. وهذه الاستجابة تساعد الكلية على التعامل مع زيادة فضلات البروتين ومنها اليوريا.",
          steps: [
            "أحماض أمينية أكثر.",
            "صوديوم أكثر يُستعاد معها في القريب.",
            "ملح أقل يصل إلى البقعة الكثيفة.",
            "توسع الوارد، فيزيد الترشيح."
          ],
          trick: "البروتين يأخذ الملح في الطريق، فتظن البقعة الكثيفة أن الترشيح ناقص.",
          page: 18
        },
        {
          en: "In uncontrolled diabetes, increased glucose delivery to the proximal tubule can increase sodium–glucose reabsorption. This may reduce sodium chloride delivery to the macula densa, contributing to afferent arteriolar dilation and increased GFR. This helps explain why glomerular hyperfiltration can occur in early diabetes. Persistent hyperfiltration and other abnormalities can contribute to progressive kidney damage. Not every patient with diabetes develops hyperfiltration, and GFR can decline as diabetic kidney disease advances.",
          ar: "في السكري غير المنضبط يصل إلى القريب غلوكوز أكثر، فيزيد امتصاص الصوديوم معه، فيصل ملح أقل إلى البقعة الكثيفة، فيتوسع الوارد ويزيد الترشيح. وهذا يفسر فرط الترشيح في أول السكري. واستمرار فرط الترشيح مع اضطرابات أخرى قد يتلف الكلية تدريجياً. وليس كل مريض سكري يصاب بفرط الترشيح، والترشيح يهبط مع تقدم مرض الكلى السكري.",
          why: "الآلية نفسها كوجبة البروتين، لكن الغلوكوز يبقى مرتفعاً أشهراً وسنوات، فيبقى الضغط الكبيبي عالياً ويتعب الكبيبات.",
          clinical: "هذا الربط بين امتصاص الغلوكوز مع الصوديوم والبقعة الكثيفة هو جزء من سبب حماية مثبطات ناقل الصوديوم والغلوكوز من النوع الثاني للكلية: تعيد الملح إلى البقعة الكثيفة فيعود الوارد إلى طبيعته.",
          confuse: "أول السكري ترشيح أعلى من الطبيعي، وآخره ترشيح أقل؛ لا تخلط بين المرحلتين.",
          trick: "السكري يرفع الترشيح أولاً ثم يكسره.",
          check: true,
          page: 18
        }
      ],
      quiz: [
        {
          q: "A high-protein meal increases GFR mainly by:",
          options: ["Increasing plasma oncotic pressure", "Reducing NaCl delivery to the macula densa, causing afferent dilation", "Constricting the afferent arteriole", "Increasing Bowman's capsule pressure"],
          answer: 1,
          why: "الأحماض الأمينية تُستعاد مع الصوديوم في القريب، فيقل الملح الواصل إلى البقعة الكثيفة، فتوسع الوارد ويزيد الترشيح."
        },
        {
          q: "Glomerular hyperfiltration in early diabetes is explained by:",
          options: ["Decreased proximal sodium-glucose reabsorption", "Increased proximal sodium-glucose reabsorption lowering macula densa NaCl", "Loss of podocytes", "Ureteric obstruction"],
          answer: 1,
          why: "الغلوكوز الزائد يُستعاد مع الصوديوم، فيقل الملح الواصل إلى البقعة الكثيفة، فيتوسع الوارد ويزيد الترشيح."
        }
      ]
    },
    {
      id: "t13",
      pages: [18, 19],
      term: "Clinical application: urinary obstruction",
      title: "انسداد المسالك: أي قوة تتغير أولاً؟",
      summary: "حصاة في الحالب تحبس البول، فيرتفع الضغط إلى الأعلى حتى محفظة بومان. يرتفع الضغط المائي في المحفظة، فيقل صافي الضغط والترشيح، وطول الانسداد يسبب استسقاء الكلية وتلفها.",
      words: [
        { en: "Ureteric stone", pron: "يوريتريك-ستون" },
        { en: "Obstruction", pron: "أوب-ستركشن" },
        { en: "Renal pelvis", pron: "رينال-بيلفيس" },
        { en: "Calyces", pron: "كالي-سيز" }
      ],
      facts: [
        {
          en: "In a patient with a ureteric stone, urine cannot flow normally from the kidney to the bladder. Pressure rises upstream of the obstruction and is transmitted back toward the renal tubules and Bowman's space. This increases PB, the hydrostatic pressure opposing filtration. The net filtration pressure decreases, so GFR falls. If obstruction persists, dilation of the renal pelvis and calyces (hydronephrosis) can develop, and prolonged obstruction can cause lasting renal damage.",
          ar: "في مريض لديه حصاة في الحالب لا يستطيع البول أن ينزل من الكلية إلى المثانة، فيرتفع الضغط فوق الانسداد وينتقل عائداً إلى الأنابيب وحيز بومان. فيرتفع الضغط المائي في المحفظة، وهو القوة المعاكسة للترشيح، فيقل صافي الضغط ويهبط الترشيح. وإذا استمر الانسداد تتوسع الحويضة والكؤوس، وهذا استسقاء الكلية، والانسداد الطويل قد يسبب تلفاً دائماً.",
          steps: [
            "حصاة تسد الحالب.",
            "ضغط أعلى فوقها في الحالب ثم الأنابيب ثم المحفظة.",
            "الضغط المائي في المحفظة يرتفع، من 18 مثلاً إلى 30.",
            "صافي الضغط ينقص من 10 إلى قريب من الصفر، فيتوقف الترشيح تقريباً."
          ],
          exam: "سؤال الدكتور: أي قوة تتغير أولاً في هذا المثال؟ الجواب: الضغط المائي في محفظة بومان يرتفع. وهو اختبار لفهم المعادلة لا لحفظها.",
          clinical: "انسداد كلية واحدة لا يرفع الكرياتينين كثيراً لأن الكلية الأخرى تعوّض، أما انسداد الاثنتين أو الكلية الوحيدة فيسبب إصابة كلوية حادة.",
          trick: "الحصاة لا تلمس الكبيبة، لكنها ترفع الضغط خلفها حتى يصل إلى باب المحفظة.",
          check: true,
          page: 18
        }
      ],
      quiz: [
        {
          q: "In acute ureteric obstruction, which filtration force changes first?",
          options: ["Glomerular capillary hydrostatic pressure decreases", "Bowman's capsule hydrostatic pressure increases", "Glomerular oncotic pressure decreases", "Kf increases"],
          answer: 1,
          why: "البول المحبوس يرفع الضغط إلى الأعلى حتى يصل إلى محفظة بومان، فيرتفع الضغط المائي فيها أولاً ويعاكس الترشيح."
        },
        {
          q: "Prolonged obstruction leading to dilation of the renal pelvis and calyces is called:",
          options: ["Hydronephrosis", "Nephrotic syndrome", "Glomerulotubular balance", "Hyperfiltration"],
          answer: 0,
          why: "توسع الحويضة والكؤوس بسبب الانسداد المستمر يسمى استسقاء الكلية، وقد يتلف الكلية إن لم يُرفع الانسداد."
        }
      ]
    }
  ]
};
