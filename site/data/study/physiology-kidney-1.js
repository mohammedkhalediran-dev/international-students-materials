/*
  data/study/physiology-kidney-1.js
  ----------------------------------------------------------------
  شرح مخزّن لمحاضرة: Physiology of Kidney، المحاضرة 1 (Introduction to kidney functions, renal organization,
  and the basic mechanisms of urine formation)، ثم أسئلة السنوات السابقة (31 سؤالاً، Dr. Ashrafpour).
  المصدر الأول: ملف ملاحظات الدكتور «Renal Physiology - Session 1» (13 صفحة)، وأرقام الصفحات pages هي صفحات هذا الملف.
  المصدر الثاني: Guyton & Hall 2026، الفصل 26 (المرفوع مع المحاضرة). كل معلومة فيها أرقام أو شرح من Guyton
  وليس في ملف الدكتور عليها src: "guyton"، وتظهر للطالب بعلامة.
  تنبيه: ملف الدكتور يقول إن الكُليونات في الثمانين «تنقص إلى 40%»، والكتاب يقول «40% أقل»؛ ذُكر الفرق في المعلومة.
  أسئلة السنوات السابقة: تم تصحيح السؤال 20: الإجابة الصحيحة هي الكأس الصغير (Minor calyx).

  كتبه Claude بطلب محمد (24 ديسمبر 2026)، ويُنشر بعد قراءته وموافقته.

  قواعد الكتابة (يتحقق منها tests/data_check.js):
    - en: الجملة الإنجليزية من المادة، وتظهر في سطر مستقل.
    - ar و why و steps و clinical و confuse و exam و trick: عربي فقط بلا أي حرف لاتيني.
    - لكل معلومة (fact) حيلة حفظ (trick). والسطور الأخرى اختيارية: تُكتب فقط حين يوجد شيء حقيقي يقال.
    - words: الكلمات الصعبة مع نطقها بحروف عربية، مقسوماً بشرطة إلى جزأين (ثلاثة للكلمة الطويلة).
    - quiz: أسئلة اختيار من متعدد بالإنجليزية (لغة الامتحان)، وanswer رقم الخيار الصحيح بدءاً من 0، وwhy السبب بالعربية.
*/
window.STUDY = window.STUDY || {};
STUDY["physiology-kidney-1"] = {
  deep: true,
  topics: [
    {
      id: "t1",
      pages: [1],
      term: "Why do we need kidneys? Homeostasis",
      title: "لماذا نحتاج الكلية؟ الكلية حارسة البيئة الداخلية",
      summary: "الكلية ليست مصنع بول فقط. هي تضبط كمية الماء والأملاح والحموضة وضغط الدم، وتخرج الفضلات، حتى تبقى البيئة التي تعيش فيها الخلايا ثابتة مهما تغيّر الأكل والشرب والجو.",
      words: [
        { en: "Homeostasis", pron: "هوميو-ستاسيس" },
        { en: "Composition", pron: "كومبو-زيشن" },
        { en: "Electrolytes", pron: "إليكترو-لايتس" },
        { en: "Metabolic waste", pron: "ميتا-بوليك ويست" }
      ],
      facts: [
        {
          en: "The kidneys do much more than produce urine. They control the amount of water in the body, regulate important electrolytes, help control blood pressure, remove metabolic waste products, and maintain the chemical environment required for cells to function.",
          ar: "الكلية تفعل أكثر بكثير من صنع البول: تضبط كمية الماء في الجسم، وتنظّم الأملاح المهمة، وتساعد في ضبط ضغط الدم، وتخرج فضلات الأيض، وتحافظ على البيئة الكيميائية التي تحتاجها الخلايا لتعمل.",
          why: "البول هو الأداة لا الهدف. الكلية تقرر كل دقيقة كم تخرج من كل مادة، فتبقي ما يحتاجه الجسم وتطرح الزائد، والبول هو ما يبقى بعد هذا القرار.",
          trick: "خمس مهام في كلمة واحدة: ماء، ملح، ضغط، فضلات، كيمياء.",
          page: 1
        },
        {
          en: "The primary physiological role of the kidneys is to maintain homeostasis by regulating the composition and volume of body fluids and by removing waste products.",
          ar: "الدور الأساسي للكلية هو حفظ ثبات البيئة الداخلية، بضبط تركيب سوائل الجسم وحجمها، وبإخراج الفضلات.",
          exam: "إذا سُئلت عن الوظيفة الأساسية للكلية فالجواب حفظ ثبات البيئة الداخلية بضبط تركيب السوائل وحجمها، لا مجرد صنع البول.",
          trick: "تركيب وحجم وتنظيف: ثلاث كلمات تختصر دور الكلية.",
          page: 1
        },
        {
          en: "Homeostasis means maintaining a relatively stable internal environment despite changes inside and outside the body.",
          ar: "ثبات البيئة الداخلية يعني إبقاء الوسط داخل الجسم مستقراً نسبياً رغم التغيرات التي تحدث داخل الجسم وخارجه.",
          confuse: "الثبات هنا نسبي لا مطلق: القيم تتحرك قليلاً حول رقم ثابت، والكلية تعيدها كلما ابتعدت.",
          trick: "مثل مكيّف الغرفة: الجو في الخارج يتغير، والغرفة تبقى على درجتها.",
          page: 1
        }
      ],
      quiz: [
        {
          q: "What is the primary physiological role of the kidneys?",
          options: ["Producing urine", "Maintaining homeostasis by regulating the composition and volume of body fluids", "Producing digestive enzymes", "Storing water"],
          answer: 1,
          why: "صنع البول وسيلة فقط، والدور الأساسي هو حفظ ثبات البيئة الداخلية بضبط تركيب السوائل وحجمها وإخراج الفضلات."
        },
        {
          q: "Homeostasis is best defined as:",
          options: ["Keeping body fluids completely unchanged", "Maintaining a relatively stable internal environment despite internal and external changes", "Excreting all filtered substances", "Producing hormones"],
          answer: 1,
          why: "الثبات نسبي: البيئة الداخلية تبقى مستقرة تقريباً رغم التغيرات، لا ثابتة تماماً."
        },
        {
          q: "Which of the following is NOT a kidney function described in the lecture?",
          options: ["Regulating electrolytes", "Helping control blood pressure", "Producing bile", "Removing metabolic waste"],
          answer: 2,
          why: "العصارة الصفراوية يصنعها الكبد، أما الكلية فتنظّم الأملاح والضغط وتخرج الفضلات."
        }
      ]
    },
    {
      id: "t2",
      pages: [1, 2],
      term: "Excretion of metabolic waste products",
      title: "إخراج فضلات الأيض: اليوريا والكرياتينين وحمض اليوريك والأدوية",
      summary: "الجسم يصنع فضلات طوال الوقت. الدم يحملها إلى الكلية، فيُرشَّح بعضها، ثم تعيد الأنابيب جزءاً منه أو تضيف إليه، والباقي يخرج في البول. الترشيح ليس هو الإخراج.",
      words: [
        { en: "Urea", pron: "يو-ريا" },
        { en: "Creatinine", pron: "كريا-تينين" },
        { en: "Uric acid", pron: "يورك-أسد" },
        { en: "Purines", pron: "بيو-رينز" },
        { en: "Metabolites", pron: "ميتا-بولايتس" }
      ],
      facts: [
        {
          en: "Urea: produced mainly in the liver from the metabolism of amino acids. Creatinine: produced from creatine metabolism, especially in skeletal muscle. Uric acid: produced during the breakdown of purines.",
          ar: "اليوريا يصنعها الكبد أساساً من أيض الأحماض الأمينية. والكرياتينين يأتي من أيض الكرياتين، وخصوصاً في العضلات الهيكلية. وحمض اليوريك يتكون عند تكسير البيورينات.",
          confuse: "لا تخلط بين الكرياتين والكرياتينين: الكرياتين مخزن طاقة في العضلة، والكرياتينين فضلته التي تخرجها الكلية.",
          exam: "سؤال شائع: أي فضلة مصدرها العضلات؟ الجواب الكرياتينين. وأي فضلة مصدرها البروتين في الكبد؟ اليوريا. وأي فضلة من الأحماض النووية؟ حمض اليوريك.",
          trick: "كبد يصنع يوريا، وعضلة تصنع كرياتينين، وأحماض نووية تصنع يوريك.",
          page: 1
        },
        {
          en: "Metabolites of hormones and other compounds, and drugs and their metabolites: many are eliminated partly or mainly by the kidneys.",
          ar: "نواتج تكسير الهرمونات ومركّبات أخرى، والأدوية ونواتجها، كثير منها تخرجه الكلية جزئياً أو أساساً.",
          clinical: "لهذا تُخفَّض جرعات أدوية كثيرة عند مريض الفشل الكلوي: الدواء الذي كانت الكلية تخرجه يتراكم في الدم ويصل إلى حد السمية.",
          trick: "الكلية تنظف بقايا الدواء كما تنظف بقايا الطعام.",
          page: 2
        },
        {
          en: "A useful distinction for students is that filtration is not the same as excretion. A substance can be filtered and then reabsorbed, so it does not all appear in the urine.",
          ar: "الترشيح ليس هو الإخراج: المادة قد تُرشَّح ثم يُعاد امتصاصها، فلا يظهر كل ما رُشّح منها في البول.",
          why: "الكبيبة ترشّح السكر كله تقريباً، ومع ذلك لا يظهر سكر في بول الشخص السليم، لأن الأنابيب تعيده كله. فالإخراج هو ما يبقى بعد الترشيح وإعادة الامتصاص والإفراز.",
          confuse: "مادة مرشّحة لا تعني مادة مطروحة. والعكس أيضاً: مادة قليلة الترشيح قد تُطرح بكثرة إذا أفرزتها الأنابيب.",
          trick: "الترشيح دخول إلى الطابور، والإخراج خروج من الباب الأخير.",
          page: 2
        },
        {
          en: "Serum creatinine is commonly used to assess kidney function. When the glomerular filtration rate (GFR) decreases, serum creatinine usually increases. However, creatinine is not a perfect marker. Its concentration is also affected by muscle mass, age, diet, and some medications.",
          ar: "كرياتينين الدم يُستعمل كثيراً لتقييم عمل الكلية: إذا نقص معدل الترشيح الكبيبي ارتفع كرياتينين الدم غالباً. لكنه ليس مؤشراً كاملاً، لأن تركيزه يتأثر أيضاً بكتلة العضلات والعمر والغذاء وبعض الأدوية.",
          clinical: "مريض نحيل جداً أو مسن قليل العضلات قد يكون عنده ضعف كلوي واضح وكرياتينينه يبدو قريباً من الطبيعي، لأن عضلاته تصنع قليلاً منه أصلاً.",
          confuse: "ارتفاع الكرياتينين يعني نقص الترشيح غالباً، لكن الرقم الطبيعي لا يعني دائماً كلية سليمة.",
          trick: "الكرياتينين ميزان يقرأ الكلية، لكن العضلات تضع إصبعها على الكفة.",
          page: 2
        }
      ],
      quiz: [
        {
          q: "Creatinine is produced mainly from:",
          options: ["Amino acid metabolism in the liver", "Creatine metabolism in skeletal muscle", "Breakdown of purines", "Hemoglobin breakdown"],
          answer: 1,
          why: "الكرياتينين فضلة الكرياتين في العضلات الهيكلية، أما اليوريا فمن الكبد، وحمض اليوريك من البيورينات."
        },
        {
          q: "Why might an elderly patient with very low muscle mass have kidney disease with a near-normal serum creatinine?",
          options: ["Creatinine is reabsorbed completely", "Low muscle mass produces less creatinine", "Creatinine is not filtered", "The liver excretes creatinine"],
          answer: 1,
          why: "العضلات القليلة تصنع كرياتينيناً قليلاً، فيبقى رقمه في الدم غير مرتفع كثيراً رغم نقص الترشيح."
        },
        {
          q: "Which statement about filtration and excretion is correct?",
          options: ["Everything filtered is excreted", "A substance can be filtered and then reabsorbed, so not all of it appears in urine", "Excretion always equals filtration", "Only waste products are filtered"],
          answer: 1,
          why: "الإخراج هو ما يبقى بعد إعادة الامتصاص والإفراز، فالسكر مثلاً يُرشَّح ويعاد كله ولا يظهر في البول."
        }
      ]
    },
    {
      id: "t3",
      pages: [2, 3],
      term: "Regulation of water balance and ADH",
      title: "ضبط الماء: الكلية توفّر الماء في العطش وتطرحه حين يزيد",
      summary: "الماء يحفظ حجم الدم ويحمل الغذاء ويضبط الحرارة. الكلية تقرر كم ماء يخرج، والمفتاح هو الهرمون المضاد لإدرار البول: يرتفع في العطش فيُستعاد الماء، وينخفض عند الإكثار من الشرب فيخرج الماء.",
      words: [
        { en: "Antidiuretic hormone", pron: "أنتي-دايوريتك هورمون" },
        { en: "Collecting ducts", pron: "كوليكتنغ-دكتس" },
        { en: "Osmolality", pron: "أوزمو-لاليتي" },
        { en: "Dehydration", pron: "دي-هايدريشن" }
      ],
      facts: [
        {
          en: "Water is essential for maintaining blood volume, transporting nutrients, supporting cellular chemical reactions, controlling body temperature, and maintaining appropriate extracellular fluid osmolality. The kidneys regulate how much water leaves the body in urine.",
          ar: "الماء ضروري لحفظ حجم الدم، ونقل الغذاء، والتفاعلات الكيميائية في الخلايا، وضبط حرارة الجسم، وإبقاء تركيز السائل خارج الخلايا مناسباً. والكلية تحدد كم من الماء يخرج في البول.",
          trick: "خمسة أدوار للماء: دم، نقل، تفاعل، حرارة، تركيز.",
          page: 2
        },
        {
          en: "In dehydration, the body detects that water is becoming insufficient relative to solutes. The release of antidiuretic hormone increases. This hormone acts on the kidney's collecting ducts, allowing more water to be reabsorbed into the blood. As a result, the urine volume decreases and the urine becomes more concentrated.",
          ar: "في الجفاف يشعر الجسم أن الماء صار قليلاً نسبةً إلى المواد الذائبة، فيزيد إفراز الهرمون المضاد لإدرار البول. يعمل هذا الهرمون على القنوات الجامعة في الكلية فيُعاد ماء أكثر إلى الدم، فيقل حجم البول ويصير مركّزاً.",
          steps: ["تعرّق شديد في جو حار", "الماء يقل نسبةً إلى الأملاح فيرتفع تركيز البلازما", "يزيد إفراز الهرمون المضاد لإدرار البول", "القنوات الجامعة تصير نفّاذة للماء فيعود الماء إلى الدم", "بول قليل ومركّز"],
          clinical: "البول الداكن القليل بعد يوم حار علامة على أن الكلية تعمل جيداً وتوفّر الماء، لا على مرض فيها.",
          trick: "عطشان؟ الهرمون يغلق صنبور البول.",
          page: 2
        },
        {
          en: "When a person drinks a large amount of water, plasma osmolality tends to decrease. Antidiuretic hormone secretion decreases, the collecting ducts become less permeable to water, and more water is excreted in the urine.",
          ar: "إذا شرب الشخص ماءً كثيراً ينخفض تركيز البلازما، فيقل إفراز الهرمون المضاد لإدرار البول، وتقل نفاذية القنوات الجامعة للماء، فيخرج ماء أكثر في البول.",
          confuse: "الهرمون لا يصنع البول ولا يمنعه، بل يغيّر نفاذية القنوات الجامعة للماء فقط: هرمون عالٍ يعني ماء يعود، وهرمون منخفض يعني ماء يخرج.",
          trick: "شربت كثيراً؟ الهرمون ينام والصنبور يُفتح.",
          page: 3
        },
        {
          en: "Key principle: The kidneys can conserve water or excrete excess water according to the body's needs.",
          ar: "المبدأ الأساسي: الكلية تستطيع أن توفّر الماء أو تطرح الزائد منه حسب حاجة الجسم.",
          exam: "إذا ذكر السؤال جفافاً فتوقع هرموناً مرتفعاً وبولاً قليلاً مركّزاً، وإذا ذكر شرب ماء كثير فتوقع هرموناً منخفضاً وبولاً كثيراً مخففاً.",
          trick: "الكلية بنك ماء: تدّخر في الشح وتصرف في الوفرة.",
          page: 3
        }
      ],
      quiz: [
        {
          q: "A worker loses a lot of water by sweating on a hot day. What happens?",
          options: ["ADH decreases and urine becomes dilute", "ADH increases and urine becomes concentrated", "ADH is unchanged and urine volume increases", "Glomerular filtration stops"],
          answer: 1,
          why: "قلة الماء ترفع تركيز البلازما، فيزيد الهرمون المضاد لإدرار البول، فيعود الماء من القنوات الجامعة ويصير البول قليلاً ومركّزاً."
        },
        {
          q: "Where does antidiuretic hormone mainly act in the kidney?",
          options: ["Glomerulus", "Proximal tubule", "Collecting ducts", "Bowman's capsule"],
          answer: 2,
          why: "الهرمون يزيد نفاذية القنوات الجامعة للماء، فيعود الماء منها إلى الدم."
        },
        {
          q: "After drinking a large amount of water, plasma osmolality falls. Which response follows?",
          options: ["Increased ADH secretion", "Decreased ADH secretion and more water excreted", "Increased collecting duct water permeability", "Decreased urine volume"],
          answer: 1,
          why: "انخفاض التركيز يقلل الهرمون، فتقل نفاذية القنوات الجامعة، فيخرج الماء الزائد في بول كثير."
        }
      ]
    },
    {
      id: "t4",
      pages: [3, 4],
      term: "Regulation of electrolytes: sodium and potassium",
      title: "ضبط الأملاح: الصوديوم يحدد حجم السوائل والبوتاسيوم يحرك القلب",
      summary: "الصوديوم هو الملح الأساسي خارج الخلايا، وكميته الكلية تحدد حجم السائل خارجها. والبوتاسيوم هو الملح الأساسي داخلها، وتغيّر صغير في الدم يؤثر في القلب والأعصاب. الكلية هي المنظّم طويل الأمد للاثنين.",
      words: [
        { en: "Cation", pron: "كات-آيون" },
        { en: "Extracellular fluid", pron: "إكسترا-سيليولر فلويد" },
        { en: "Hyperkalemia", pron: "هايبر-كاليميا" },
        { en: "Arrhythmias", pron: "أري-ذمياز" },
        { en: "Bicarbonate", pron: "باي-كاربونيت" }
      ],
      facts: [
        {
          en: "Electrolytes are charged particles dissolved in body fluids, such as sodium, potassium, chloride, calcium, phosphate, and bicarbonate. These substances are essential for nerve conduction, muscle contraction, cellular function, and fluid balance.",
          ar: "الأملاح أو الشوارد جسيمات مشحونة ذائبة في سوائل الجسم، مثل الصوديوم والبوتاسيوم والكلوريد والكالسيوم والفوسفات والبيكربونات. وهي ضرورية لتوصيل الأعصاب وانقباض العضلات وعمل الخلايا وتوازن السوائل.",
          trick: "ستة أملاح: صوديوم، بوتاسيوم، كلوريد، كالسيوم، فوسفات، بيكربونات.",
          page: 3
        },
        {
          en: "Sodium is the major cation of extracellular fluid. The total amount of sodium in the body is a major determinant of extracellular fluid volume. When the kidneys retain more sodium, water often follows, increasing extracellular fluid volume.",
          ar: "الصوديوم هو الأيون الموجب الأساسي خارج الخلايا، وكميته الكلية في الجسم من أهم ما يحدد حجم السائل خارج الخلايا. إذا احتفظت الكلية بصوديوم أكثر تبعه الماء غالباً فزاد حجم هذا السائل.",
          why: "الماء يتبع الملح بالتناضح. فمن يحتفظ بالصوديوم يحتفظ بالماء معه، ومن يطرحه يطرح الماء معه، ولذلك كمية الصوديوم لا تركيزه هي ما يحدد حجم السائل.",
          clinical: "لهذا يُنصح مريض ارتفاع الضغط والوذمة بتقليل الملح، ولهذا تُعطى مدرّات تطرح الصوديوم فيخرج الماء معه.",
          confuse: "كمية الصوديوم تحدد حجم السائل، أما تركيزه في الدم فيضبطه الماء والهرمون المضاد لإدرار البول.",
          trick: "أينما ذهب الملح ذهب الماء خلفه.",
          page: 3
        },
        {
          en: "With a sudden 10-fold increase in sodium intake from a low level of 30 mEq/day to a high level of 300 mEq/day, within 2 to 3 days renal excretion also increases to about 300 mEq/day so that the balance between intake and output is rapidly reestablished. During these 2 to 3 days there is usually a modest accumulation of sodium that raises extracellular fluid volume slightly.",
          ar: "إذا زاد تناول الصوديوم فجأة عشرة أضعاف، من 30 إلى 300 ملي مكافئ في اليوم، تزيد الكلية إخراجه إلى نحو 300 خلال يومين أو ثلاثة، فيعود التوازن بين الداخل والخارج. وخلال هذه الأيام يتراكم قليل من الصوديوم فيزيد حجم السائل خارج الخلايا قليلاً.",
          why: "هذا التراكم القليل ليس خطأً، بل هو الإشارة: الزيادة الصغيرة في الحجم تحرك هرمونات وإشارات تأمر الكلية بإخراج صوديوم أكثر حتى يتساوى الداخل والخارج.",
          exam: "الأرقام المهمة: من 30 إلى 300، عشرة أضعاف، والتوازن يعود في يومين إلى ثلاثة.",
          trick: "ثلاثون صارت ثلاثمئة، والكلية تلحقها في ثلاثة أيام.",
          page: 3
        },
        {
          en: "Potassium is the major cation inside cells. Even relatively small changes in extracellular potassium concentration can affect the electrical activity of nerves and muscles. The kidneys are the principal long-term regulators of potassium balance.",
          ar: "البوتاسيوم هو الأيون الموجب الأساسي داخل الخلايا، وحتى تغيّر صغير نسبياً في تركيزه خارج الخلايا يؤثر في النشاط الكهربائي للأعصاب والعضلات. والكلية هي المنظّم الأساسي لتوازن البوتاسيوم على المدى الطويل.",
          confuse: "الصوديوم ملك خارج الخلية، والبوتاسيوم ملك داخلها.",
          trick: "بوتاسيوم في البيت، صوديوم في الشارع.",
          page: 4
        },
        {
          en: "If kidney function deteriorates, potassium excretion may become inadequate. Hyperkalemia can alter cardiac electrical activity and cause dangerous arrhythmias. This is why measuring serum potassium is particularly important in patients with acute kidney injury or advanced chronic kidney disease.",
          ar: "إذا تدهور عمل الكلية قد يقل إخراج البوتاسيوم، وارتفاع البوتاسيوم في الدم يغيّر النشاط الكهربائي للقلب وقد يسبب اضطرابات نظم خطيرة. لهذا يهم قياس بوتاسيوم الدم كثيراً عند مرضى الأذى الكلوي الحاد أو المرض الكلوي المزمن المتقدم.",
          clinical: "ارتفاع البوتاسيوم من أخطر مضاعفات الفشل الكلوي لأنه قد يوقف القلب، ولهذا يُفحص قبل غيره في هؤلاء المرضى.",
          trick: "الكلية تتعب، البوتاسيوم يرتفع، القلب يرتجف.",
          page: 4
        }
      ],
      quiz: [
        {
          q: "The total amount of sodium in the body is a major determinant of:",
          options: ["Intracellular fluid volume", "Extracellular fluid volume", "Plasma potassium", "Blood glucose"],
          answer: 1,
          why: "الصوديوم أساس السائل خارج الخلايا، والماء يتبعه، فكميته الكلية تحدد حجم هذا السائل."
        },
        {
          q: "Sodium intake rises suddenly from 30 to 300 mEq/day. When does renal sodium excretion match intake?",
          options: ["Within minutes", "Within 2 to 3 days", "After 2 weeks", "Never"],
          answer: 1,
          why: "الكلية ترفع إخراج الصوديوم إلى نحو 300 خلال يومين أو ثلاثة، مع تراكم قليل في هذه الفترة يزيد الحجم قليلاً."
        },
        {
          q: "Why is serum potassium monitored closely in advanced chronic kidney disease?",
          options: ["Hypokalemia causes kidney stones", "Hyperkalemia can cause dangerous cardiac arrhythmias", "Potassium raises blood glucose", "Potassium causes anemia"],
          answer: 1,
          why: "ضعف الكلية يقلل إخراج البوتاسيوم، فيرتفع في الدم ويغيّر كهرباء القلب ويسبب اضطرابات نظم خطيرة."
        }
      ]
    },
    {
      id: "t5",
      pages: [4],
      term: "Regulation of acid–base balance",
      title: "ضبط الحموضة: الرئة سريعة والكلية بطيئة لكنها تُكمل العمل",
      summary: "الأيض يصنع أحماضاً كل يوم. الرئة تطرح ثاني أكسيد الكربون بسرعة، والكلية تعيد البيكربونات وتفرز الهيدروجين وتصنع بيكربونات جديدة وتطرح الحمض، وتأثيرها يأخذ ساعات إلى أيام.",
      words: [
        { en: "Hydrogen ions", pron: "هايدروجن-آيونز" },
        { en: "Ammonium", pron: "أمو-نيوم" },
        { en: "Titratable acid", pron: "تايتري-تبل أسد" },
        { en: "Metabolic acidosis", pron: "ميتابوليك-أسيدوسس" },
        { en: "Ketoacidosis", pron: "كيتو-أسيدوسس" }
      ],
      facts: [
        {
          en: "The kidneys help maintain blood pH by: (1) reabsorbing filtered bicarbonate; (2) secreting hydrogen ions into the tubular fluid; (3) generating new bicarbonate and adding it to the blood; (4) excreting acid, especially as ammonium and titratable acid.",
          ar: "الكلية تحفظ حموضة الدم بأربع طرق: تعيد امتصاص البيكربونات المرشّحة، وتفرز أيونات الهيدروجين في سائل الأنبوب، وتصنع بيكربونات جديدة وتضيفها إلى الدم، وتطرح الحمض وخصوصاً على شكل أمونيوم وحمض قابل للمعايرة.",
          steps: ["تستعيد البيكربونات التي رُشّحت حتى لا تضيع القاعدة", "تفرز الهيدروجين في الأنبوب", "تصنع بيكربونات جديدة تعوّض ما استُهلك", "تطرح الحمض مربوطاً بالأمونيا والفوسفات"],
          exam: "احفظ الطرق الأربع بالترتيب، فالسؤال قد يطلب الطريقة غير الصحيحة بينها.",
          trick: "استعادة، إفراز، صناعة، طرح: الكلية تُرجع القاعدة وتُخرج الحمض.",
          page: 4
        },
        {
          en: "The lungs also regulate acid–base balance by controlling carbon dioxide elimination. Lungs can change carbon dioxide elimination rapidly. Kidneys regulate bicarbonate and net acid excretion, with important adjustments developing over hours to days.",
          ar: "الرئتان أيضاً تضبطان الحموضة بالتحكم في طرح ثاني أكسيد الكربون، وتغيّرانه بسرعة. أما الكلية فتضبط البيكربونات وصافي طرح الحمض، وتأثيرها المهم يظهر خلال ساعات إلى أيام.",
          confuse: "الرئة سريعة لكنها لا تتخلص من الأحماض غير الطيارة، والكلية بطيئة لكنها الوحيدة التي تطرح هذه الأحماض وتصنع بيكربونات جديدة.",
          trick: "الرئة إسعاف سريع، والكلية علاج طويل.",
          page: 4
        },
        {
          en: "In significant renal dysfunction, the kidneys may not excrete enough acid or generate enough new bicarbonate. This can produce metabolic acidosis. Metabolic acidosis may also occur in severe diarrhea, diabetic ketoacidosis, and other conditions. Therefore, not every case of metabolic acidosis is caused by kidney disease.",
          ar: "في ضعف الكلية الشديد قد لا تطرح الكلية ما يكفي من الحمض ولا تصنع ما يكفي من البيكربونات الجديدة، فيحدث الحماض الاستقلابي. لكنه يحدث أيضاً في الإسهال الشديد والحماض الكيتوني السكري وحالات أخرى، فليس كل حماض استقلابي سببه الكلية.",
          why: "الإسهال يُفقد الجسم بيكربونات من الأمعاء، والحماض الكيتوني يضيف أحماضاً كثيرة، والفشل الكلوي يعجز عن طرح الحمض. ثلاثة طرق مختلفة تنتهي بالنتيجة نفسها.",
          trick: "حماض استقلابي له ثلاثة أبواب: كلية عاجزة، أمعاء تُفرغ القاعدة، أو سكر يصنع الحمض.",
          page: 4
        }
      ],
      quiz: [
        {
          q: "Which is NOT one of the kidney's mechanisms for maintaining blood pH?",
          options: ["Reabsorbing filtered bicarbonate", "Secreting hydrogen ions", "Eliminating carbon dioxide", "Generating new bicarbonate"],
          answer: 2,
          why: "طرح ثاني أكسيد الكربون عمل الرئتين، أما الكلية فتعيد البيكربونات وتفرز الهيدروجين وتصنع بيكربونات جديدة وتطرح الحمض."
        },
        {
          q: "Compared with the lungs, renal acid–base adjustments:",
          options: ["Occur within seconds", "Develop over hours to days", "Do not affect bicarbonate", "Only eliminate carbon dioxide"],
          answer: 1,
          why: "الرئة تغيّر ثاني أكسيد الكربون بسرعة، والكلية تضبط البيكربونات وطرح الحمض خلال ساعات إلى أيام."
        },
        {
          q: "Which condition can cause metabolic acidosis without kidney disease?",
          options: ["Severe diarrhea", "Hyperventilation", "Vomiting", "Dehydration with normal kidneys only"],
          answer: 0,
          why: "الإسهال الشديد يُفقد الجسم بيكربونات، فيحدث حماض استقلابي والكلية سليمة."
        }
      ]
    },
    {
      id: "t6",
      pages: [4, 5],
      term: "Regulation of arterial blood pressure and RAAS",
      title: "ضبط ضغط الدم: الكلية تتحكم في الحجم وتطلق الرينين",
      summary: "على المدى الطويل تضبط الكلية الضغط بضبط الصوديوم والماء وحجم السائل خارج الخلايا. وتطلق الرينين الذي يبدأ سلسلة تنتهي بانقباض الأوعية واحتفاظ الكلية بالصوديوم. والعلاقة باتجاهين: الكلية تضبط الضغط، والضغط يؤثر في الكلية.",
      words: [
        { en: "Renin", pron: "ري-نين" },
        { en: "Angiotensin", pron: "أنجيو-تنسن" },
        { en: "Aldosterone", pron: "ألدو-ستيرون" },
        { en: "Vasoconstriction", pron: "فيزو-كونستركشن" },
        { en: "Perfusion", pron: "بير-فيوجن" }
      ],
      facts: [
        {
          en: "The kidneys regulate arterial pressure, especially over the long term, by controlling sodium balance, water balance, and extracellular fluid volume.",
          ar: "الكلية تضبط الضغط الشرياني، وخصوصاً على المدى الطويل، بالتحكم في توازن الصوديوم والماء وحجم السائل خارج الخلايا.",
          why: "حجم السائل يحدد كمية الدم العائدة إلى القلب، وهذه تحدد ما يضخه القلب، وما يضخه يحدد الضغط. فمن يملك الحجم يملك الضغط على المدى الطويل.",
          confuse: "الأعصاب تضبط الضغط بسرعة في ثوانٍ، والكلية تضبطه ببطء في أيام، لكن ضبطها هو الذي يدوم.",
          trick: "الكلية تضبط الضغط بالحنفية لا بالمضخة: تزيد أو تنقص الماء في الأنابيب.",
          page: 4
        },
        {
          en: "Reduced effective renal perfusion or other appropriate stimuli → renin release → angiotensin II formation → vasoconstriction and stimulation of aldosterone secretion → increased renal sodium retention → support of extracellular fluid volume and arterial pressure.",
          ar: "قلة الدم الواصل إلى الكلية أو منبهات أخرى مناسبة تطلق الرينين، فيتكون الأنجيوتنسين الثاني، فتنقبض الأوعية ويزيد إفراز الألدوستيرون، فتحتفظ الكلية بصوديوم أكثر، فيُدعم حجم السائل خارج الخلايا والضغط الشرياني.",
          steps: ["الضغط أو الدم الواصل إلى الكلية ينقص", "الكلية تطلق الرينين", "يتكون الأنجيوتنسين الثاني", "الأوعية تنقبض ويزيد الألدوستيرون", "الكلية تحتفظ بالصوديوم ويتبعه الماء", "يرتفع الحجم والضغط"],
          exam: "الرينين إنزيم لا هرمون، وهو الخطوة الأولى في السلسلة، وتطلقه الكلية لا الكبد.",
          trick: "رينين يبدأ، أنجيوتنسين يضغط، ألدوستيرون يحبس الملح.",
          page: 5
        },
        {
          en: "Chronic kidney disease can contribute to hypertension through sodium retention, volume expansion, and altered hormonal regulation. In the opposite direction, severe hypotension can reduce renal perfusion and cause acute kidney injury.",
          ar: "المرض الكلوي المزمن قد يسبب ارتفاع الضغط باحتباس الصوديوم وزيادة الحجم واضطراب الهرمونات. وفي الاتجاه المعاكس، انخفاض الضغط الشديد قد يقلل الدم الواصل إلى الكلية ويسبب أذى كلوياً حاداً.",
          clinical: "مريض الكلية المزمن يكاد يكون دائماً مصاباً بارتفاع الضغط، ومريض النزف أو الصدمة معرّض لفشل كلوي حاد.",
          trick: "طريق باتجاهين: كلية مريضة ترفع الضغط، وضغط منهار يمرض الكلية.",
          page: 5
        }
      ],
      quiz: [
        {
          q: "Which substance released by the kidney initiates the renin–angiotensin–aldosterone system?",
          options: ["Erythropoietin", "Renin", "Aldosterone", "Calcitriol"],
          answer: 1,
          why: "الرينين إنزيم تطلقه الكلية، وهو أول خطوة في السلسلة، أما الألدوستيرون فتفرزه الغدة الكظرية لاحقاً."
        },
        {
          q: "Angiotensin II supports arterial pressure by:",
          options: ["Vasodilation and sodium excretion", "Vasoconstriction and stimulating aldosterone secretion", "Inhibiting renin", "Increasing potassium reabsorption only"],
          answer: 1,
          why: "الأنجيوتنسين الثاني يقبض الأوعية ويزيد الألدوستيرون، فتحتفظ الكلية بالصوديوم ويرتفع الحجم والضغط."
        },
        {
          q: "A patient in hemorrhagic shock develops rising serum creatinine. The best explanation is:",
          options: ["Increased muscle breakdown only", "Reduced renal perfusion causing acute kidney injury", "Excess ADH", "Increased renin destroying nephrons"],
          answer: 1,
          why: "انخفاض الضغط الشديد يقلل الدم الواصل إلى الكلية، فينقص الترشيح ويرتفع الكرياتينين."
        }
      ]
    },
    {
      id: "t7",
      pages: [5, 6],
      term: "Endocrine functions of the kidneys and gluconeogenesis",
      title: "الكلية غدة أيضاً: الرينين والإريثروبويتين وفيتامين د الفعّال وصنع السكر",
      summary: "الكلية تصنع هرمونات أو تنشّطها: الرينين للضغط والصوديوم، والإريثروبويتين لصنع كريات الدم الحمراء، وفيتامين د الفعّال للكالسيوم والفوسفات والعظم. وفي الصيام الطويل تصنع سكراً يقارب ما يصنعه الكبد.",
      words: [
        { en: "Erythropoietin", pron: "إريثرو-بويتين" },
        { en: "Calcitriol", pron: "كالسي-ترايول" },
        { en: "Parathyroid hormone", pron: "بارا-ثايرويد هورمون" },
        { en: "Gluconeogenesis", pron: "غلوكو-نيو-جينيسس" },
        { en: "Anemia", pron: "أني-ميا" }
      ],
      facts: [
        {
          en: "Renin initiates the RAAS, helping regulate blood pressure and sodium balance. Erythropoietin (EPO) stimulates red blood cell production in the bone marrow. Active vitamin D (calcitriol) increases intestinal calcium and phosphate absorption and supports bone mineral balance.",
          ar: "الرينين يبدأ سلسلة الرينين والأنجيوتنسين والألدوستيرون فيساعد في ضبط الضغط والصوديوم. والإريثروبويتين ينبّه نخاع العظم لصنع كريات الدم الحمراء. وفيتامين د الفعّال يزيد امتصاص الكالسيوم والفوسفات من الأمعاء ويدعم توازن معادن العظم.",
          exam: "الجدول يُسأل عنه كثيراً بصيغة: أي مادة تنبه نخاع العظم؟ الإريثروبويتين. أي مادة تزيد امتصاص الكالسيوم من الأمعاء؟ فيتامين د الفعّال. أي مادة تبدأ سلسلة الضغط؟ الرينين.",
          trick: "ثلاث هدايا من الكلية: ضغط بالرينين، دم بالإريثروبويتين، عظم بفيتامين د.",
          page: 5
        },
        {
          en: "When functioning renal tissue is lost, erythropoietin production may decrease. The bone marrow then receives less stimulation to produce red blood cells, contributing to anemia.",
          ar: "إذا ضاع نسيج الكلية العامل قد ينقص صنع الإريثروبويتين، فيصل إلى نخاع العظم تنبيه أقل لصنع كريات الدم الحمراء، فيحدث فقر الدم.",
          clinical: "فقر الدم في المرض الكلوي المزمن لا يتحسن بالحديد وحده غالباً، لأن المشكلة في نقص الأمر بصنع الكريات، ولهذا يُعطى هؤلاء المرضى الإريثروبويتين.",
          trick: "كلية ضعيفة، رسالة ضعيفة إلى النخاع، دم قليل.",
          page: 5
        },
        {
          en: "The kidneys convert 25-hydroxyvitamin D into its active form, 1,25-dihydroxyvitamin D3 (calcitriol). Advanced kidney disease can reduce calcitriol production and disturb calcium, phosphate, and parathyroid hormone regulation, contributing to chronic kidney disease–mineral and bone disorder.",
          ar: "الكلية تحوّل فيتامين د من شكله شبه الجاهز إلى شكله الفعّال الكامل. والمرض الكلوي المتقدم قد يقلل صنع هذا الشكل الفعّال فيضطرب ضبط الكالسيوم والفوسفات وهرمون الغدة جار الدرقية، فيحدث اضطراب المعادن والعظم المرافق للمرض الكلوي المزمن.",
          why: "الجلد والكبد يصنعان فيتامين د حتى الخطوة قبل الأخيرة فقط، والخطوة الأخيرة التي تجعله فعّالاً تحدث في الكلية. فإذا مرضت الكلية بقي الفيتامين غير فعّال مهما كان متوفراً.",
          clinical: "نقص الفيتامين الفعّال يقلل امتصاص الكالسيوم، فيرتفع هرمون الغدة جار الدرقية ليعوّض بسحب الكالسيوم من العظم، فيضعف العظم.",
          trick: "الكبد يحضّر الفيتامين، والكلية تشعله.",
          page: 6
        },
        {
          en: "The kidneys synthesize glucose from amino acids and other precursors during prolonged fasting, a process referred to as gluconeogenesis. The kidneys' capacity to add glucose to the blood during prolonged periods of fasting rivals that of the liver.",
          ar: "الكلية تصنع السكر من الأحماض الأمينية ومواد أولية أخرى في الصيام الطويل، وتسمى هذه العملية استحداث السكر. وقدرتها على إضافة السكر إلى الدم في الصيام الطويل تقارب قدرة الكبد.",
          confuse: "الكبد هو المصدر الأول للسكر في الصيام القصير، لكن في الصيام الطويل تصير الكلية شريكاً يقارب الكبد.",
          trick: "في الصيام الطويل للسكر مطبخان: الكبد والكلية.",
          page: 6
        }
      ],
      quiz: [
        {
          q: "A patient with advanced chronic kidney disease has normocytic anemia. The main cause is reduced:",
          options: ["Renin", "Erythropoietin", "Aldosterone", "Urea"],
          answer: 1,
          why: "ضياع نسيج الكلية يقلل الإريثروبويتين، فيقل تنبيه نخاع العظم لصنع كريات الدم الحمراء."
        },
        {
          q: "The kidneys convert 25-hydroxyvitamin D into:",
          options: ["Cholecalciferol", "1,25-dihydroxyvitamin D3 (calcitriol)", "Parathyroid hormone", "Calcitonin"],
          answer: 1,
          why: "الخطوة الأخيرة في تنشيط فيتامين د تحدث في الكلية، ونتيجتها الشكل الفعّال الكامل."
        },
        {
          q: "During prolonged fasting, the kidneys' ability to add glucose to the blood is:",
          options: ["Negligible", "Comparable to that of the liver", "Greater than muscle storage only", "Zero because kidneys only filter glucose"],
          answer: 1,
          why: "في الصيام الطويل تصنع الكلية السكر من الأحماض الأمينية بقدرة تقارب الكبد."
        }
      ]
    },
    {
      id: "t8",
      pages: [6, 7],
      term: "Functional anatomy: location, cortex, medulla and the path of urine",
      title: "أين تقع الكلية؟ القشرة واللب وطريق البول حتى الحالب",
      summary: "الكلية خلف الصفاق بين الفقرة الصدرية الثانية عشرة والقطنية الثالثة، وزنها نحو 150 غراماً. في قشرتها الترشيح ومعالجة الراشح، وفي لبها العُرى والقنوات الجامعة وتركيز البول. والبول يمر من الحليمة إلى الكأس الصغير ثم الكبير ثم الحوض ثم الحالب.",
      words: [
        { en: "Retroperitoneal", pron: "ريترو-بيريتو-نيال" },
        { en: "Hilum", pron: "هاي-لوم" },
        { en: "Renal pyramids", pron: "رينال-بيراميدز" },
        { en: "Papilla", pron: "با-بيلا" },
        { en: "Calyx", pron: "كاي-لكس" },
        { en: "Micturition", pron: "ميكتيو-ريشن" }
      ],
      facts: [
        {
          en: "The kidneys are two bean-shaped organs located on the posterior abdominal wall, outside the peritoneal cavity (retroperitoneal). Each kidney typically extends from approximately T12 to L3. Each adult kidney weighs approximately 150 grams and is about the size of a clenched fist.",
          ar: "الكليتان عضوان بشكل حبة الفاصولياء على الجدار الخلفي للبطن خارج تجويف الصفاق، أي خلف الصفاق. وتمتد كل كلية تقريباً من الفقرة الصدرية الثانية عشرة إلى الفقرة القطنية الثالثة، ووزن الكلية عند البالغ نحو 150 غراماً، وحجمها بحجم قبضة اليد.",
          exam: "الأرقام المهمة: من الصدرية الثانية عشرة إلى القطنية الثالثة، و150 غراماً، وبحجم قبضة اليد.",
          trick: "اثنا عشر صدري إلى ثلاثة قطني، ومئة وخمسون غراماً بحجم قبضتك.",
          page: 6
        },
        {
          en: "The medial border contains a region called the hilum. The renal artery enters through this region, while the renal vein and ureter leave the kidney through it. The kidney is surrounded by a tough fibrous capsule that protects its delicate inner structures.",
          ar: "في الحافة الداخلية للكلية منطقة تسمى السُّرة، يدخل منها الشريان الكلوي، ويخرج منها الوريد الكلوي والحالب. والكلية محاطة بمحفظة ليفية قوية تحمي أجزاءها الداخلية الرقيقة.",
          trick: "من السُّرة يدخل شريان واحد، ويخرج اثنان: وريد وحالب.",
          page: 6
        },
        {
          en: "A kidney can produce urine normally, but if a ureter becomes obstructed by a stone, urine cannot drain normally. Pressure may increase upstream, causing dilation of the urinary tract and, if obstruction persists, damage to renal tissue. Urine production and urine drainage are different processes.",
          ar: "قد تصنع الكلية البول بشكل طبيعي، لكن إذا انسد الحالب بحصاة لا يتصرف البول، فيرتفع الضغط فوق الانسداد ويتوسع المجرى البولي، وإذا استمر الانسداد يتأذى نسيج الكلية. فصنع البول شيء، وتصريفه شيء آخر.",
          clinical: "مريض حصاة الحالب قد يكون عنده كلية سليمة تماماً، لكن استمرار الانسداد أياماً يضغط على النسيج ويؤذيه، ولهذا لا يُترك الانسداد طويلاً.",
          confuse: "الفشل في الصنع مشكلة في الكلية نفسها، والفشل في التصريف مشكلة في الأنابيب بعدها.",
          trick: "المصنع يعمل، لكن الطريق مسدود، فتتكدس البضاعة وتخرب المصنع.",
          page: 6
        },
        {
          en: "The cortex is the outer region. It contains renal corpuscles, proximal convoluted tubules, distal convoluted tubules, and portions of the collecting system. The medulla is the inner region. It contains loops of Henle, collecting ducts, and the vasa recta, particularly around juxtamedullary nephrons.",
          ar: "القشرة هي المنطقة الخارجية، وفيها الجسيمات الكلوية والأنابيب الملتوية القريبة والبعيدة وأجزاء من الجهاز الجامع. واللب هو المنطقة الداخلية، وفيه عُرى هنلي والقنوات الجامعة والأوعية المستقيمة، وخصوصاً حول الكُليونات المجاورة للّب.",
          confuse: "الكبيبات كلها في القشرة، ولا توجد كبيبة في اللب. أما اللب فمكان العُرى والقنوات الجامعة.",
          exam: "إذا سُئلت أين توجد الكبيبات والأنابيب الملتوية فالجواب القشرة، وأين عُرى هنلي فالجواب اللب.",
          trick: "القشرة للترشيح والمعالجة، واللب للتركيز.",
          page: 7
        },
        {
          en: "The medulla is divided into 8 to 10 cone-shaped masses of tissue called renal pyramids. The tip of each pyramid is the renal papilla. Urine flows from collecting ducts through the papilla into a minor calyx, then into a major calyx, the renal pelvis, and finally the ureter.",
          ar: "اللب مقسوم إلى 8 إلى 10 كتل مخروطية تسمى الأهرامات الكلوية، ورأس كل هرم هو الحليمة الكلوية. والبول يجري من القنوات الجامعة عبر الحليمة إلى الكأس الصغير، ثم الكأس الكبير، ثم الحوض الكلوي، وأخيراً الحالب.",
          steps: ["القناة الجامعة", "الحليمة الكلوية", "الكأس الصغير", "الكأس الكبير", "الحوض الكلوي", "الحالب ثم المثانة"],
          exam: "سؤال ترتيب الطريق شائع: الكأس الصغير قبل الكبير، والحوض قبل الحالب.",
          trick: "حليمة، صغير، كبير، حوض، حالب: من الأصغر إلى الأكبر ثم الأنبوب.",
          page: 7
        },
        {
          en: "The medulla has a high interstitial osmolality that helps the kidneys conserve water and produce concentrated urine. This depends on the loop of Henle, the collecting ducts, urea handling, and the specialized medullary blood supply.",
          ar: "السائل الخلالي في اللب تركيزه عالٍ، وهذا يساعد الكلية على توفير الماء وصنع بول مركّز. ويعتمد ذلك على عروة هنلي والقنوات الجامعة وطريقة التعامل مع اليوريا والتروية الخاصة للّب.",
          why: "الماء يخرج من القناة الجامعة إلى ما حولها فقط إذا كان ما حولها أكثر تركيزاً. فلولا الملوحة العالية في اللب لما استطاع الهرمون المضاد لإدرار البول أن يسحب الماء مهما فتح القنوات.",
          trick: "اللب أرض مالحة تمتص الماء من القنوات المارة بها.",
          page: 7
        }
      ],
      quiz: [
        {
          q: "Where are the kidneys located?",
          options: ["Intraperitoneal, T6 to T10", "Retroperitoneal, approximately T12 to L3", "In the pelvis, L4 to S2", "Anterior abdominal wall"],
          answer: 1,
          why: "الكليتان خلف الصفاق على الجدار الخلفي للبطن، وتمتدان تقريباً من الصدرية الثانية عشرة إلى القطنية الثالثة."
        },
        {
          q: "Which sequence correctly describes the path of urine?",
          options: ["Major calyx → minor calyx → pelvis → ureter", "Papilla → minor calyx → major calyx → renal pelvis → ureter", "Pelvis → papilla → calyx → ureter", "Minor calyx → pelvis → major calyx → ureter"],
          answer: 1,
          why: "البول يمر من الحليمة إلى الكأس الصغير ثم الكبير ثم الحوض ثم الحالب."
        },
        {
          q: "Which structures are found mainly in the renal medulla?",
          options: ["Glomeruli and Bowman's capsules", "Proximal convoluted tubules", "Loops of Henle and collecting ducts", "Distal convoluted tubules"],
          answer: 2,
          why: "الكبيبات والأنابيب الملتوية في القشرة، أما عُرى هنلي والقنوات الجامعة والأوعية المستقيمة ففي اللب."
        }
      ]
    },
    {
      id: "t9",
      pages: [8, 9, 10],
      term: "Renal blood supply and the two capillary networks",
      title: "تروية الكلية: لماذا يصلها ربع ما يضخه القلب؟",
      summary: "الكليتان تأخذان نحو 1.1 إلى 1.2 لتر من الدم في الدقيقة، أي نحو 20 إلى 25 بالمئة مما يضخه القلب، لا لتتغذى بل لتفحص البلازما وتضبطها. والكبيبة تقع بين شريّنين، وبعدها شبكة شعيرية ثانية حول الأنابيب.",
      words: [
        { en: "Cardiac output", pron: "كارديك-آوتبت" },
        { en: "Arcuate arteries", pron: "آركيوت-آرتريز" },
        { en: "Afferent arteriole", pron: "أفيرنت-آرتيريول" },
        { en: "Efferent arteriole", pron: "إفيرنت-آرتيريول" },
        { en: "Peritubular capillaries", pron: "بيري-تيوبيولر كابيلاريز" },
        { en: "Vasa recta", pron: "فيزا-ريكتا" }
      ],
      facts: [
        {
          en: "In a typical adult at rest, renal blood flow is approximately 1.1 to 1.2 liters per minute, or roughly 20–25% of cardiac output. Their primary purpose is not simply to supply oxygen to renal tissue. They must also continuously examine the plasma and regulate the amounts of water and dissolved substances that remain in the body.",
          ar: "عند البالغ في الراحة يصل إلى الكليتين نحو 1.1 إلى 1.2 لتر من الدم في الدقيقة، أي نحو 20 إلى 25 بالمئة مما يضخه القلب. والغرض الأساسي ليس تزويد نسيج الكلية بالأكسجين، بل فحص البلازما باستمرار وضبط كمية الماء والمواد الذائبة التي تبقى في الجسم.",
          why: "الكليتان أقل من نصف بالمئة من وزن الجسم ومع ذلك تأخذان ربع الدم. هذا ليس لحاجتهما إلى الغذاء، بل لأن تنظيف البلازما وضبطها يحتاج أن تمر البلازما عليهما مرات كثيرة كل يوم.",
          exam: "الأرقام: من 1.1 إلى 1.2 لتر في الدقيقة، ومن 20 إلى 25 بالمئة من نتاج القلب.",
          trick: "عضو صغير بحجم القبضة يأخذ ربع دم القلب، لأنه مختبر لا مستهلك.",
          src: "guyton",
          page: 8
        },
        {
          en: "Renal artery → segmental arteries → interlobar arteries → arcuate arteries → interlobular (cortical radial) arteries → afferent arteriole → glomerular capillaries → efferent arteriole → peritubular capillaries and, in juxtamedullary nephrons, the vasa recta → renal veins.",
          ar: "ترتيب الأوعية: الشريان الكلوي، ثم الشرايين القطعية، ثم الشرايين بين الفصوص، ثم الشرايين المقوسة، ثم الشرايين بين الفصيصات أو القشرية الشعاعية، ثم الشريّن الوارد، ثم شعيرات الكبيبة، ثم الشريّن الصادر، ثم الشعيرات المحيطة بالأنبوب، والأوعية المستقيمة في الكُليونات المجاورة للّب، ثم الأوردة الكلوية.",
          steps: ["الشريان الكلوي", "الشرايين القطعية", "الشرايين بين الفصوص", "الشرايين المقوسة", "الشرايين بين الفصيصات", "الشريّن الوارد", "شعيرات الكبيبة", "الشريّن الصادر", "الشعيرات المحيطة بالأنبوب والأوعية المستقيمة", "الوريد الكلوي"],
          exam: "سؤال الترتيب يأتي كثيراً: المقوسة بين الفصوص وبين الفصيصات، والوارد قبل الكبيبة والصادر بعدها.",
          trick: "كلوي، قطعي، بين الفصوص، مقوس، بين الفصيصات: من الكبير إلى الصغير، ثم وارد، كبيبة، صادر.",
          page: 8
        },
        {
          en: "The most important feature is that the glomerular capillaries lie between two arterioles. The afferent arteriole brings blood into the glomerulus. The efferent arteriole carries blood away from it. This arrangement helps regulate glomerular capillary pressure and therefore influences filtration.",
          ar: "أهم ما في التروية أن شعيرات الكبيبة تقع بين شريّنين: الوارد يدخل الدم إلى الكبيبة، والصادر يخرجه منها. وهذا الترتيب يساعد على ضبط الضغط داخل شعيرات الكبيبة، وبالتالي يؤثر في الترشيح.",
          why: "في معظم الجسم تقع الشعيرات بين شريّن ووريد، فلا يمكن ضبط الضغط فيها إلا من جهة واحدة. أما الكبيبة فلها صمامان: تضييق الوارد يقلل الضغط فيها، وتضييق الصادر يرفعه، فتضبط الترشيح من الجهتين.",
          confuse: "الوارد يدخل والصادر يخرج. وكلاهما شريّن، لا وريد.",
          trick: "الكبيبة بين بابين: باب دخول وباب خروج، ومن يتحكم في البابين يتحكم في الضغط.",
          page: 9
        },
        {
          en: "The first network, the glomerular capillaries, filters fluid from blood into Bowman's space. The second network, the peritubular capillaries, surrounds the renal tubules and supports the exchange of water and solutes between tubular fluid and blood. In juxtamedullary nephrons, the vasa recta also help preserve the medullary osmotic gradient needed for concentrated urine.",
          ar: "الشبكة الأولى، شعيرات الكبيبة، ترشّح السائل من الدم إلى فراغ بومان. والشبكة الثانية، الشعيرات المحيطة بالأنبوب، تحيط بالأنابيب وتسمح بتبادل الماء والمواد بين سائل الأنبوب والدم. وفي الكُليونات المجاورة للّب تساعد الأوعية المستقيمة أيضاً في حفظ التدرج الأسموزي في اللب اللازم لتركيز البول.",
          confuse: "الشبكة الأولى تخرج السائل من الدم، والثانية تعيده إلى الدم.",
          trick: "شبكة تُعطي وشبكة تأخذ: الكبيبة ترشّح، والمحيطة بالأنبوب تستعيد.",
          page: 9
        },
        {
          en: "When blood volume or arterial pressure falls severely, renal perfusion can decrease, and prolonged or severe renal hypoperfusion can impair filtration and cause acute kidney injury. However, renal blood flow and GFR are related but not identical: changes in arteriolar resistance can alter GFR even when the change in total renal blood flow is relatively small.",
          ar: "إذا انخفض حجم الدم أو الضغط الشرياني بشدة يقل الدم الواصل إلى الكلية، وإذا طال ذلك أو اشتد ضعف الترشيح وحدث أذى كلوي حاد. لكن جريان الدم الكلوي ومعدل الترشيح الكبيبي مرتبطان وليسا شيئاً واحداً: تغيير مقاومة الشريّنات قد يغيّر الترشيح حتى لو تغيّر جريان الدم الكلي قليلاً.",
          clinical: "لهذا قد يرتفع كرياتينين الدم عند مريض قيء شديد أو إسهال أو نزف أو صدمة.",
          why: "تضييق الشريّن الصادر وحده مثلاً يرفع الضغط داخل الكبيبة فيزيد الترشيح، مع أن الدم الداخل إلى الكلية قد يقل قليلاً. فالترشيح يتبع الضغط داخل الكبيبة، لا كمية الدم وحدها.",
          trick: "كمية الماء في النهر شيء، وقوة اندفاعه عند السد شيء آخر.",
          page: 10
        }
      ],
      quiz: [
        {
          q: "Renal blood flow in a resting adult is approximately:",
          options: ["5% of cardiac output", "20–25% of cardiac output (about 1.1–1.2 L/min)", "50% of cardiac output", "0.5 L/min"],
          answer: 1,
          why: "الكليتان تأخذان نحو 1.1 إلى 1.2 لتر في الدقيقة، أي نحو 20 إلى 25 بالمئة من نتاج القلب."
        },
        {
          q: "Which vessel carries blood directly into the glomerulus?",
          options: ["Efferent arteriole", "Afferent arteriole", "Arcuate vein", "Peritubular capillary"],
          answer: 1,
          why: "الشريّن الوارد يدخل الدم إلى الكبيبة، والصادر يخرجه منها."
        },
        {
          q: "Which is the correct order of renal arteries?",
          options: ["Renal → interlobar → segmental → arcuate", "Renal → segmental → interlobar → arcuate → interlobular", "Renal → arcuate → interlobar → segmental", "Renal → interlobular → arcuate → interlobar"],
          answer: 1,
          why: "الترتيب من الكبير إلى الصغير: كلوي، قطعي، بين الفصوص، مقوس، بين الفصيصات، ثم الشريّن الوارد."
        }
      ]
    },
    {
      id: "t10",
      pages: [10, 11],
      term: "The nephron and the renal corpuscle",
      title: "الكُليون والجسيم الكلوي: أين يبدأ الترشيح وما الذي يعبر؟",
      summary: "الكُليون هو الوحدة العاملة في الكلية: جسيم يبدأ فيه الترشيح، وأنبوب يعدّل الراشح. نولد بنحو مليوني كُليون ولا يُصنع غيرها، ونفقد نحو 1 بالمئة كل سنة بعد الأربعين. الماء والأملاح والسكر تعبر، والكريات ومعظم الألبومين تبقى في الدم.",
      words: [
        { en: "Nephron", pron: "نيف-رون" },
        { en: "Bowman's capsule", pron: "بومانز-كابسيول" },
        { en: "Glomerular filtrate", pron: "غلوميريولر-فيلتريت" },
        { en: "Albuminuria", pron: "ألبيوم-ينيوريا" },
        { en: "Proteinuria", pron: "بروتي-نيوريا" }
      ],
      facts: [
        {
          en: "A nephron is the basic functional unit of the kidney. It filters plasma and then modifies the filtered fluid to produce urine. Each nephron has two major components: a renal corpuscle, where filtration begins, and a renal tubule, where the filtered fluid is modified.",
          ar: "الكُليون هو الوحدة الوظيفية الأساسية في الكلية: يرشّح البلازما ثم يعدّل السائل المرشّح حتى يصير بولاً. ولكل كُليون جزءان: جسيم كلوي يبدأ فيه الترشيح، وأنبوب كلوي يُعدَّل فيه الراشح.",
          trick: "الكُليون مصفاة وأنبوب: المصفاة تأخذ، والأنبوب يختار.",
          page: 10
        },
        {
          en: "At birth, humans have about two million nephrons in their kidneys, and after birth no new nephrons are produced. It takes about two to three years for nephrons to mature. After the age of 40, approximately 1% of nephrons are lost per year. Each kidney contains approximately one million nephrons on average.",
          ar: "نولد بنحو مليوني كُليون في الكليتين، ولا يُصنع كُليون جديد بعد الولادة، وتحتاج الكُليونات نحو سنتين إلى ثلاث لتنضج. وبعد سن الأربعين نفقد نحو 1 بالمئة منها كل سنة. وفي كل كلية نحو مليون كُليون في المتوسط.",
          why: "في الكتاب أن عدد الكُليونات العاملة ينقص نحو 10 بالمئة كل عشر سنوات بعد الأربعين، فيكون عند ابن الثمانين نحو 40 بالمئة أقل مما كان عنده في الأربعين. والكلية لا تصنع بديلاً، لكن الكُليونات الباقية تزيد عملها فيبقى البول طبيعياً.",
          confuse: "ملف الدكتور يقول إن العدد يصير 40 بالمئة في الثمانين، والأدق في الكتاب أنه ينقص 40 بالمئة، أي يبقى نحو 60 بالمئة. انتبه لصيغة السؤال.",
          exam: "الأرقام: مليونان في الكليتين، مليون في كل كلية، لا كُليونات جديدة بعد الولادة، و1 بالمئة كل سنة بعد الأربعين.",
          trick: "مليون في كل كلية، ولا قطع غيار، ونسبة واحد بالمئة تضيع كل سنة بعد الأربعين.",
          src: "guyton",
          page: 10
        },
        {
          en: "The renal corpuscle consists of the glomerulus and Bowman's capsule. The glomerulus is a tuft of capillaries. Blood pressure drives water and many small dissolved substances across the filtration barrier into Bowman's space. Blood cells and most plasma proteins are normally retained in the circulation. The resulting fluid is called glomerular filtrate.",
          ar: "الجسيم الكلوي يتكون من الكبيبة ومحفظة بومان. والكبيبة كُبّة من الشعيرات، وضغط الدم يدفع الماء وكثيراً من المواد الذائبة الصغيرة عبر حاجز الترشيح إلى فراغ بومان. وتبقى كريات الدم ومعظم بروتينات البلازما في الدم عادة. والسائل الناتج يسمى الراشح الكبيبي.",
          confuse: "الراشح ليس بولاً بعد: هو بلازما تقريباً بلا بروتين، والأنابيب ستغيّره كثيراً قبل أن يصير بولاً.",
          trick: "الكبيبة مصفاة شاي: يمر الماء وما ذاب فيه، وتبقى الأوراق، أي الكريات والبروتين.",
          page: 10
        },
        {
          en: "Filtration depends on the size and properties of the substance, the structure and integrity of the filtration barrier, and the forces driving filtration. Water, sodium, glucose, urea, and many other small solutes can normally enter the filtrate. Blood cells and most albumin remain in the blood.",
          ar: "الترشيح يعتمد على حجم المادة وخصائصها، وعلى بنية حاجز الترشيح وسلامته، وعلى القوى التي تدفع الترشيح. فالماء والصوديوم والسكر واليوريا وكثير من المواد الصغيرة تدخل الراشح عادة، أما كريات الدم ومعظم الألبومين فتبقى في الدم.",
          why: "الألبومين جزيء كبير نسبياً وشحنته سالبة، وحاجز الترشيح نفسه يحمل شحنة سالبة فيصدّه. لذلك يُمنع الألبومين بالحجم والشحنة معاً.",
          exam: "إذا سُئلت ما الذي لا يدخل الراشح عادة فالجواب كريات الدم ومعظم الألبومين، وكل الصغير الذائب يدخل.",
          trick: "ثلاثة أسئلة عند الباب: كم حجمك؟ هل الباب سليم؟ ومن يدفعك؟",
          src: "guyton",
          page: 11
        },
        {
          en: "If the glomerular filtration barrier is damaged, abnormal amounts of protein can enter the urine. Persistent albuminuria may indicate kidney damage, including damage associated with diabetes or hypertension.",
          ar: "إذا تضرر حاجز الترشيح يمكن أن تدخل كميات غير طبيعية من البروتين إلى البول. واستمرار وجود الألبومين في البول قد يدل على أذى في الكلية، ومنه الأذى المرتبط بالسكري أو ارتفاع الضغط.",
          clinical: "لهذا يُفحص الألبومين في البول عند مرضى السكري والضغط كل سنة: هو من أول علامات تضرر الكلية قبل أن يرتفع الكرياتينين.",
          trick: "بروتين في البول يعني ثقباً في المصفاة.",
          page: 11
        }
      ],
      quiz: [
        {
          q: "Approximately how many nephrons does each kidney contain on average?",
          options: ["10,000", "100,000", "1 million", "10 million"],
          answer: 2,
          why: "في كل كلية نحو مليون كُليون في المتوسط، أي نحو مليونين في الكليتين."
        },
        {
          q: "Which substance normally does NOT enter the glomerular filtrate in significant amounts?",
          options: ["Glucose", "Urea", "Sodium", "Albumin"],
          answer: 3,
          why: "الألبومين كبير وشحنته سالبة فيبقى في الدم، أما السكر واليوريا والصوديوم فتدخل الراشح."
        },
        {
          q: "Persistent albuminuria in a diabetic patient most likely indicates:",
          options: ["Normal kidney function", "Damage to the glomerular filtration barrier", "Excess ADH", "Ureteral obstruction"],
          answer: 1,
          why: "الألبومين لا يعبر الحاجز السليم، فظهوره المستمر في البول علامة على تضرر حاجز الترشيح."
        }
      ]
    },
    {
      id: "t11",
      pages: [11, 12],
      term: "Tubular segments: proximal tubule, loop of Henle, distal tubule and collecting ducts",
      title: "رحلة الراشح في الأنبوب: استعادة بالجملة ثم ضبط دقيق",
      summary: "الأنبوب القريب يستعيد بالجملة نحو 65 إلى 70 بالمئة من الصوديوم والماء وكل السكر والأحماض الأمينية. والعروة تبني ملوحة اللب، والأنبوب البعيد يعدّل الأملاح والحموضة، والقنوات الجامعة تحسم كمية الماء تحت الهرمون المضاد لإدرار البول والصوديوم تحت الألدوستيرون.",
      words: [
        { en: "Proximal tubule", pron: "بروكسيمال-تيوبيول" },
        { en: "Loop of Henle", pron: "لوب أوف-هينلي" },
        { en: "Thick ascending limb", pron: "ثك أسيندنغ-لم" },
        { en: "Vasopressin", pron: "فيزو-بريسن" },
        { en: "Diabetes insipidus", pron: "دايابيتيز-إنسيبيدس" }
      ],
      facts: [
        {
          en: "The proximal tubule's major function is bulk reabsorption. Under normal conditions, it reabsorbs approximately 65–70% of the filtered sodium and water, most filtered bicarbonate, and essentially all filtered glucose and amino acids when the filtered loads remain within normal reabsorptive capacity.",
          ar: "الوظيفة الأساسية للأنبوب القريب هي الاستعادة بالجملة: في الأحوال الطبيعية يستعيد نحو 65 إلى 70 بالمئة من الصوديوم والماء المرشّحين، ومعظم البيكربونات المرشّحة، وكل السكر والأحماض الأمينية تقريباً، ما دامت الكميات المرشّحة ضمن قدرته الطبيعية.",
          why: "الكلية ترشّح كمية ضخمة كل يوم، فلو خرج معظمها لفقد الجسم الماء والمواد المهمة بسرعة. فالأنبوب القريب يُرجع الجزء الأكبر أولاً، ويترك للأجزاء التالية الضبط الدقيق.",
          clinical: "عبارة ما دامت ضمن قدرته مهمة: في السكري غير المنضبط يزيد السكر المرشّح على قدرة الأنبوب فيظهر السكر في البول.",
          exam: "الرقم: من 65 إلى 70 بالمئة من الصوديوم والماء، وكل السكر والأحماض الأمينية تقريباً.",
          trick: "الأنبوب القريب شاحنة نقل: تحمل ثلثي الحمولة دفعة واحدة.",
          page: 11
        },
        {
          en: "The loop of Henle descends from the cortex into the medulla and then returns toward the cortex. The descending limb is relatively permeable to water. The thick ascending limb reabsorbs sodium, potassium, and chloride but is relatively impermeable to water. These differences help establish the medullary osmotic gradient.",
          ar: "عروة هنلي تنزل من القشرة إلى اللب ثم تعود نحو القشرة. الطرف النازل نفّاذ للماء نسبياً، والطرف الصاعد السميك يستعيد الصوديوم والبوتاسيوم والكلوريد لكنه لا يسمح بمرور الماء تقريباً. وهذا الاختلاف يبني التدرج الأسموزي في اللب.",
          why: "الطرف الصاعد يخرج الملح إلى اللب ويحبس الماء داخله، فيصير اللب مالحاً. والطرف النازل يمر في هذا اللب المالح فيخرج منه الماء. هكذا تبني العروة الملوحة التي ستسحب الماء لاحقاً من القنوات الجامعة.",
          confuse: "النازل يمرّر الماء لا الملح، والصاعد السميك يمرّر الملح لا الماء.",
          exam: "إذا سُئلت أي جزء لا ينفذ منه الماء فالجواب الطرف الصاعد السميك.",
          trick: "نازل يشرب ماء، صاعد يأكل ملح.",
          page: 12
        },
        {
          en: "The loop of Henle is not simply a tube for transporting urine. It helps create the conditions that allow the kidney to conserve water. The distal tubule further adjusts the composition of tubular fluid and participates in the regulation of sodium, potassium, calcium, and acid–base balance.",
          ar: "عروة هنلي ليست مجرد أنبوب لنقل البول، بل تصنع الظروف التي تسمح للكلية بتوفير الماء. والأنبوب البعيد يعدّل تركيب سائل الأنبوب أكثر، ويشارك في ضبط الصوديوم والبوتاسيوم والكالسيوم والحموضة.",
          trick: "العروة تجهّز الأرض، والأنبوب البعيد يضبط التفاصيل.",
          page: 12
        },
        {
          en: "The collecting ducts' water permeability changes in response to antidiuretic hormone (ADH), also called vasopressin. When ADH is high, water permeability increases, allowing more water to return to the blood. When ADH is low, water permeability decreases, allowing more water to remain in the tubular fluid and be excreted. Aldosterone also influences sodium reabsorption and potassium secretion in the late distal nephron and collecting system.",
          ar: "نفاذية القنوات الجامعة للماء تتغير حسب الهرمون المضاد لإدرار البول، ويسمى أيضاً فازوبريسين: إذا ارتفع زادت النفاذية فعاد ماء أكثر إلى الدم، وإذا انخفض قلت النفاذية فبقي الماء في الأنبوب وخرج. والألدوستيرون يؤثر أيضاً في استعادة الصوديوم وإفراز البوتاسيوم في آخر الأنبوب البعيد والجهاز الجامع.",
          confuse: "الهرمون المضاد لإدرار البول يتحكم في الماء، والألدوستيرون يتحكم في الصوديوم والبوتاسيوم. الأول يغيّر التركيز، والثاني يغيّر الحجم.",
          trick: "الهرمون المضاد يفتح باب الماء، والألدوستيرون يبادل ملحاً بملح: يأخذ صوديوم ويعطي بوتاسيوم.",
          page: 12
        },
        {
          en: "If ADH production or release is deficient, or the kidneys do not respond properly to ADH, the patient may produce large volumes of dilute urine and develop excessive thirst (diabetes insipidus).",
          ar: "إذا نقص صنع الهرمون المضاد لإدرار البول أو إطلاقه، أو لم تستجب الكلية له كما يجب، يخرج المريض كميات كبيرة من بول مخفف ويعطش بشدة، وهذا هو السكري الكاذب.",
          clinical: "نوعان: مركزي حين لا يُصنع الهرمون أو لا يُطلق، وكلوي حين يوجد الهرمون والكلية لا تستجيب. وفي الحالتين البول كثير ومخفف.",
          confuse: "السكري الكاذب لا علاقة له بالسكر: البول فيه مخفف بلا سكر، أما السكري العادي فالبول فيه كثير لأن السكر يجرّ الماء معه.",
          trick: "قنوات بلا هرمون أنابيب مثقوبة: الماء يمر كله إلى الخارج.",
          page: 12
        }
      ],
      quiz: [
        {
          q: "Under normal conditions, the proximal tubule reabsorbs approximately what percentage of filtered sodium and water?",
          options: ["10–15%", "30–35%", "65–70%", "95–99%"],
          answer: 2,
          why: "الأنبوب القريب يستعيد بالجملة نحو 65 إلى 70 بالمئة من الصوديوم والماء المرشّحين."
        },
        {
          q: "Which segment reabsorbs Na⁺, K⁺ and Cl⁻ but is relatively impermeable to water?",
          options: ["Descending limb of the loop of Henle", "Thick ascending limb of the loop of Henle", "Proximal tubule", "Collecting duct with high ADH"],
          answer: 1,
          why: "الطرف الصاعد السميك يستعيد الأملاح ويحبس الماء، وهذا ما يبني ملوحة اللب."
        },
        {
          q: "A patient produces large volumes of dilute urine and is very thirsty; ADH levels are high but the kidneys do not respond. This is:",
          options: ["Central diabetes insipidus", "Nephrogenic diabetes insipidus", "Diabetes mellitus", "SIADH"],
          answer: 1,
          why: "الهرمون موجود والكلية لا تستجيب له، فهذا السكري الكاذب الكلوي، والبول كثير ومخفف."
        }
      ]
    },
    {
      id: "t12",
      pages: [13],
      term: "Cortical and juxtamedullary nephrons; the three basic processes of urine formation",
      title: "نوعا الكُليون، ومعادلة البول: ترشيح ناقص استعادة زائد إفراز",
      summary: "معظم الكُليونات قشرية بعُرى قصيرة، والقليل مجاورة للّب بعُرى طويلة وأوعية مستقيمة تصنع البول المركّز. وكل ما تفعله الكلية بأي مادة يلخّصه سطر واحد: الإخراج يساوي الترشيح ناقص إعادة الامتصاص زائد الإفراز.",
      words: [
        { en: "Juxtamedullary", pron: "جكستا-ميديولري" },
        { en: "Superficial cortical", pron: "سوبرفيشل-كورتيكل" },
        { en: "Corticomedullary border", pron: "كورتيكو-ميديولري بوردر" },
        { en: "Filtration", pron: "فيل-تريشن" }
      ],
      facts: [
        {
          en: "Superficial cortical nephrons make up 70–80% of the nephrons. They have a short loop of Henle, their renal corpuscle is located in the more superficial parts of the cortex, and their maximum urine osmolality is 600 mOsmol/L.",
          ar: "الكُليونات القشرية السطحية تشكّل 70 إلى 80 بالمئة من الكُليونات. عروتها قصيرة، وجسيمها في الأجزاء السطحية من القشرة، وأقصى تركيز للبول الذي تصنعه 600 ملي أوسمول في اللتر.",
          trick: "القشري كثير وقصير: ثمانون بالمئة وعروة قصيرة وستمئة.",
          page: 13
        },
        {
          en: "Juxtamedullary nephrons have glomeruli deep in the cortex near the corticomedullary border and constitute 20–30% of nephrons. They have long loops of Henle that extend deeply into the medulla and specialized peritubular capillaries called the vasa recta. They are particularly important for producing concentrated urine, up to 1200–1400 mOsmol/L.",
          ar: "الكُليونات المجاورة للّب كبيباتها في عمق القشرة قرب الحد بين القشرة واللب، وتشكّل 20 إلى 30 بالمئة من الكُليونات. عروتها طويلة تنزل عميقاً في اللب، ولها شعيرات خاصة حول الأنبوب تسمى الأوعية المستقيمة. وهي المهمة في صنع البول المركّز، حتى 1200 إلى 1400 ملي أوسمول في اللتر.",
          why: "كلما طالت العروة نزلت أعمق في اللب المالح وزاد ما تبنيه من ملوحة، فتستطيع الكلية سحب ماء أكثر وصنع بول أكثر تركيزاً.",
          exam: "قارن دائماً: القشري 70 إلى 80 بالمئة وعروة قصيرة و600، والمجاور للّب 20 إلى 30 بالمئة وعروة طويلة وأوعية مستقيمة ومن 1200 إلى 1400.",
          trick: "المجاور للّب قليل وطويل: عشرون بالمئة، عروة طويلة، أوعية مستقيمة، وألف ومئتان.",
          page: 13
        },
        {
          en: "The different nephron structures allow the kidney to perform both high-volume filtration and precise regulation of final urine composition.",
          ar: "اختلاف بنية الكُليونات يسمح للكلية أن ترشّح كميات كبيرة وأن تضبط تركيب البول النهائي بدقة في الوقت نفسه.",
          trick: "فريقان في مصنع واحد: الكثير يرشّح، والقليل يركّز.",
          page: 13
        },
        {
          en: "Excretion = Filtration − Reabsorption + Secretion. For a substance measured as an amount excreted per unit time, this equation describes its renal handling.",
          ar: "الإخراج يساوي الترشيح ناقص إعادة الامتصاص زائد الإفراز. وهذه المعادلة تصف تعامل الكلية مع أي مادة إذا قيس ما يخرج منها في وحدة الزمن.",
          why: "الترشيح يُدخل المادة إلى الأنبوب، وإعادة الامتصاص تُرجعها إلى الدم، والإفراز يضيف منها من الدم إلى الأنبوب. وما يخرج في البول هو حصيلة الثلاثة.",
          exam: "المعادلة هي الفكرة المركزية في هذه المحاضرة. إذا أعطيت قيمتين فاحسب الثالثة: مادة تُرشَّح ولا تُستعاد ولا تُفرز يساوي إخراجها ترشيحها.",
          trick: "يدخل بالترشيح، يرجع بالاستعادة، ويُضاف بالإفراز: طرح، جمع، والناتج في البول.",
          page: 13
        }
      ],
      quiz: [
        {
          q: "Which nephrons make up about 70–80% of all nephrons?",
          options: ["Juxtamedullary nephrons", "Superficial cortical nephrons", "Medullary nephrons", "Collecting nephrons"],
          answer: 1,
          why: "الكُليونات القشرية السطحية هي الأكثر، من 70 إلى 80 بالمئة، وعروتها قصيرة."
        },
        {
          q: "Which feature is characteristic of juxtamedullary nephrons?",
          options: ["Short loops of Henle", "Maximum urine osmolality of 600 mOsm/L", "Long loops of Henle with vasa recta", "Glomeruli in the medulla"],
          answer: 2,
          why: "المجاورة للّب عروتها طويلة ولها أوعية مستقيمة، وتصنع بولاً حتى 1200 إلى 1400 ملي أوسمول، وكبيباتها في عمق القشرة لا في اللب."
        },
        {
          q: "Urinary excretion of a substance equals:",
          options: ["Filtration + Reabsorption − Secretion", "Filtration − Reabsorption + Secretion", "Reabsorption − Filtration", "Secretion − Filtration"],
          answer: 1,
          why: "ما يخرج هو ما رُشّح ناقص ما استُعيد زائد ما أُفرز."
        }
      ]
    },
    // مربع واحد يضم أسئلة السنوات السابقة الـ31 (يظهر بعد المواضيع). بلا pages: لا صفحة له في ملف الملاحظات.
    {
      "id": "exam",
      "term": "Past Exam Questions",
      "title": "أسئلة السنوات السابقة",
      "facts": [],
      "quiz": [
        {
          "q": "The primary means of eliminating most metabolic waste products is the:",
          "options": [
            "Lungs",
            "Liver",
            "Kidneys",
            "Skin"
          ],
          "answer": 2,
          "why": "الكلية هي الوسيلة الأساسية لإخراج معظم فضلات الأيض، والكبد والرئتان لا تقومان بهذا الدور بالكامل."
        },
        {
          "q": "Which waste product comes from creatine in skeletal muscle?",
          "options": [
            "Urea",
            "Creatinine",
            "Uric acid",
            "Bilirubin"
          ],
          "answer": 1,
          "why": "الكرياتينين يتكون من الكرياتين الموجود في العضلات الهيكلية."
        },
        {
          "q": "Uric acid is produced mainly from the breakdown of:",
          "options": [
            "Amino acids",
            "Creatine",
            "Nucleic acids",
            "Hemoglobin"
          ],
          "answer": 2,
          "why": "حمض اليوريك يأتي من تكسير الأحماض النووية، وهي البيورينات."
        },
        {
          "q": "Bilirubin is an end product of the breakdown of:",
          "options": [
            "Hemoglobin",
            "Creatine",
            "Glucose",
            "Urea"
          ],
          "answer": 0,
          "why": "البيليروبين ناتج تكسر الهيموغلوبين، وتطرحه الكلية."
        },
        {
          "q": "The kidneys are the ONLY way to eliminate which of the following acids?",
          "options": [
            "Carbonic acid (CO2 with water)",
            "Sulfuric acid",
            "Lactic acid",
            "Acetone"
          ],
          "answer": 1,
          "why": "الكلية هي الطريقة الوحيدة لإخراج بعض الأحماض مثل الكبريتيك والفوسفوريك الناتجة من تكسير البروتين."
        },
        {
          "q": "When ADH is high, what happens in the collecting ducts?",
          "options": [
            "Water excretion increases",
            "Water reabsorption increases",
            "Sodium excretion increases",
            "No change"
          ],
          "answer": 1,
          "why": "الهرمون المضاد لإدرار البول يزيد نفاذية الأنابيب الجامعة للماء، فيعود الماء إلى الدم وينتج بول أقل وأكثر تركيزاً."
        },
        {
          "q": "Lack of ADH causes which condition?",
          "options": [
            "Diabetes insipidus",
            "Hyperkalemia",
            "Acidosis",
            "Anemia"
          ],
          "answer": 0,
          "why": "نقص الهرمون المضاد لإدرار البول يسبب بولاً كثيراً ومخففاً مع عطش شديد."
        },
        {
          "q": "Which is the main positive ion inside cells?",
          "options": [
            "Sodium",
            "Potassium",
            "Chloride",
            "Calcium"
          ],
          "answer": 1,
          "why": "البوتاسيوم هو الأيون الموجب الرئيسي داخل الخلايا، والصوديوم هو الرئيسي خارجها."
        },
        {
          "q": "Hyperkalemia (high potassium) can cause which dangerous complication?",
          "options": [
            "Cardiac arrhythmias",
            "Jaundice",
            "Bone fracture",
            "Anemia"
          ],
          "answer": 0,
          "why": "ارتفاع البوتاسيوم في الدم يغير النشاط الكهربائي للقلب ويسبب اضطراب النظم."
        },
        {
          "q": "After a sudden 10-fold increase in sodium intake, sodium excretion becomes equal to intake within:",
          "options": [
            "2 hours",
            "2 to 3 days",
            "2 weeks",
            "It never happens"
          ],
          "answer": 1,
          "why": "بعد زيادة الصوديوم في الغذاء يحتاج الجسم إلى يومين أو ثلاثة حتى يساوي الإخراج الدخول."
        },
        {
          "q": "Compared with the lungs, the kidneys regulate acid-base balance:",
          "options": [
            "Faster, within minutes",
            "Slower, over hours to days",
            "Only during sleep",
            "Not at all"
          ],
          "answer": 1,
          "why": "الرئتان تغيران إخراج ثاني أكسيد الكربون بسرعة، أما الكلية فتعدل البيكربونات وإخراج الحمض ببطء، من ساعات إلى أيام."
        },
        {
          "q": "Sodium-hydrogen exchange in the proximal tubule is needed for:",
          "options": [
            "Reabsorption of bicarbonate",
            "Excretion of glucose",
            "Production of renin",
            "Secretion of ADH"
          ],
          "answer": 0,
          "why": "البيكربونات تعبر الغشاء الراسي للخلية الظهارية للتوبول القريب بالاعتماد على تبادل الصوديوم مع الهيدروجين."
        },
        {
          "q": "The kidney cells that secrete renin are the:",
          "options": [
            "Macula densa cells",
            "Granular cells",
            "Podocytes",
            "Mesangial cells"
          ],
          "answer": 1,
          "why": "الخلايا الحبيبية في الجهاز المجاور للكبيبة هي التي تصنع وتفرز الرينين."
        },
        {
          "q": "Which kidney hormone stimulates red blood cell production in the bone marrow?",
          "options": [
            "Renin",
            "Calcitriol",
            "Erythropoietin",
            "ADH"
          ],
          "answer": 2,
          "why": "الكلية تفرز الإريثروبويتين الذي ينشط إنتاج خلايا الدم الحمراء في نخاع العظم."
        },
        {
          "q": "The active form of vitamin D produced by the kidney is:",
          "options": [
            "25-hydroxyvitamin D",
            "1,25-dihydroxyvitamin D3 (calcitriol)",
            "Vitamin D2",
            "Renin"
          ],
          "answer": 1,
          "why": "الكلية تحوّل الشكل المخزون إلى الشكل النشط 1,25 عند الموضع رقم 1 من الهيدروكسيل."
        },
        {
          "q": "Each human kidney contains about how many nephrons?",
          "options": [
            "10,000",
            "100,000",
            "1,000,000",
            "10,000,000"
          ],
          "answer": 2,
          "why": "كل كلية تحتوي تقريباً على مليون نيفرون، ولا تتجدد هذه النيفرونات بعد الولادة."
        },
        {
          "q": "The renal functional unit is the:",
          "options": [
            "Glomerulus",
            "Nephron",
            "Ureter",
            "Papilla"
          ],
          "answer": 1,
          "why": "النيفرون هو الوحدة الوظيفية للكلية، لأنه وحده يكوّن البول."
        },
        {
          "q": "Which nephrons have vasa recta around their long loops of Henle?",
          "options": [
            "Cortical nephrons",
            "Juxtamedullary nephrons",
            "Superficial nephrons only",
            "Collecting ducts"
          ],
          "answer": 1,
          "why": "النيفرونات المجاورة للنخاع لها حلقات هنلة طويلة ومعها الأوعية المستقيمة، وتشكل نحو 20 إلى 30 بالمئة من النيفرونات."
        },
        {
          "q": "The macula densa is located at the end of the:",
          "options": [
            "Descending thin limb",
            "Thick ascending limb",
            "Proximal tubule",
            "Collecting duct"
          ],
          "answer": 1,
          "why": "بقعة الكثافة توجد في نهاية الفرع الصاعد السميك لحلقة هنلة."
        },
        {
          "q": "Urine flows from the papilla to which structure next?",
          "options": [
            "Minor calyx",
            "Major calyx",
            "Renal pelvis",
            "Ureter"
          ],
          "answer": 0,
          "why": "البول يمر من الحليمة إلى الكأس الصغير أولاً، ثم الكأس الكبير، ثم الحوض، ثم الحالب."
        },
        {
          "q": "Renal blood flow in a normal adult at rest is about:",
          "options": [
            "500 mL/min",
            "1100 mL/min",
            "3000 mL/min",
            "5000 mL/min"
          ],
          "answer": 1,
          "why": "الكلية تستقبل حوالي 22 بالمئة من الناتج القلبي، أي حوالي 1100 مل في الدقيقة."
        },
        {
          "q": "The highest hydrostatic pressure (about 60 mmHg) is found in the:",
          "options": [
            "Glomerular capillaries",
            "Peritubular capillaries",
            "Renal vein",
            "Ureter"
          ],
          "answer": 0,
          "why": "الضغط داخل الشعيرات الكبيبية حوالي 60 ملم زئبق، وهو عالٍ ليدفع الترشيح، أما الشعيرات حول الأنابيب فحوالي 13 ملم زئبق."
        },
        {
          "q": "Which substance is normally NOT filtered at the glomerulus?",
          "options": [
            "Water",
            "Glucose",
            "Plasma proteins (albumin)",
            "Sodium"
          ],
          "answer": 2,
          "why": "الترشيح يسمح بالماء والأملاح والجلوكوز واليوريا، لكن البروتينات الكبيرة والخلايا الحمراء تبقى في الدم."
        },
        {
          "q": "Which substance is freely filtered and completely reabsorbed, so it does not appear in urine?",
          "options": [
            "Creatinine",
            "Glucose",
            "Urea",
            "Uric acid"
          ],
          "answer": 1,
          "why": "الجلوكوز يُرشَّح بالكامل ثم يُعاد امتصاصه بالكامل في الظروف الطبيعية، لذلك لا يظهر في البول."
        },
        {
          "q": "Creatinine is freely filtered, not reabsorbed, and not secreted. Its excretion rate equals:",
          "options": [
            "Its reabsorption rate",
            "Its filtration rate",
            "Zero",
            "Its secretion rate only"
          ],
          "answer": 1,
          "why": "الكرياتينين لا يُعاد امتصاصه ولا يُفرز، فكمية إخراجه تساوي كمية ترشيحه."
        },
        {
          "q": "The proximal tubule reabsorbs about what percentage of filtered sodium and water?",
          "options": [
            "10 percent",
            "30 percent",
            "65 to 70 percent",
            "100 percent"
          ],
          "answer": 2,
          "why": "التوبول القريب يعيد حوالي 65 إلى 70 بالمئة من الصوديوم والماء المرشحين."
        },
        {
          "q": "The fundamental equation for urine formation is:",
          "options": [
            "Excretion = Filtration − Reabsorption + Secretion",
            "Excretion = Filtration + Reabsorption − Secretion",
            "Excretion = Secretion only",
            "Excretion = Filtration only"
          ],
          "answer": 0,
          "why": "البول يتكون من الترشيح، ينقص منه ما يعاد امتصاصه، ويضاف إليه ما يفرز."
        },
        {
          "q": "The thick ascending limb of Henle's loop is:",
          "options": [
            "Permeable to water",
            "Impermeable to water",
            "Impermeable to sodium",
            "Permeable to urea only"
          ],
          "answer": 1,
          "why": "الفرع الصاعد السميك لا يسمح بمرور الماء، ويعيد امتصاص الصوديوم والبوتاسيوم والكلوريد، وهذا يكوّن التدرج الأسموزي في النخاع."
        },
        {
          "q": "The main normal mechanism that controls GFR from moment to moment is:",
          "options": [
            "ADH",
            "Renal autoregulation",
            "Insulin",
            "Sympathetic stimulation"
          ],
          "answer": 1,
          "why": "التنظيم الذاتي للكلية يحافظ على ثبات الترشيح الكبيبي عند تغير ضغط الدم."
        },
        {
          "q": "When arterial pressure falls, the afferent arteriole dilates and the efferent arteriole constricts. This tends to:",
          "options": [
            "Decrease GFR",
            "Increase glomerular pressure and help maintain GFR",
            "Stop filtration",
            "Decrease renal blood flow only"
          ],
          "answer": 1,
          "why": "توسع الوارد وتضيق الصادر يرفع ضغط الشعيرات الكبيبية، فيحافظ الجسم على الترشيح."
        },
        {
          "q": "The vasa recta mainly help by:",
          "options": [
            "Producing renin",
            "Returning reabsorbed water and solutes and preserving the medullary gradient",
            "Filtering proteins",
            "Secreting ADH"
          ],
          "answer": 1,
          "why": "الأوعية المستقيمة تعيد الماء والمواد المعاد امتصاصها إلى الدورة، وتحافظ على التدرج الأسموزي اللازم لتركيز البول."
        }
      ]
    }
  ]
};
