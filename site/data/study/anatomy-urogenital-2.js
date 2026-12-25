/*
  data/study/anatomy-urogenital-2.js
  ----------------------------------------------------------------
  شرح مخزّن لملف نسيج الجهاز التناسلي الذكري (Dr. Farideh Feizi، 56 صفحة)، وهو الملف الثاني في المحاضرة 2.
  أرقام الصفحات pages وpage هي صفحات هذا الملف (deepFile في courses.js). صفحات الصور بلا نص لا شرح مخزّن لها.
  كتبه Claude بطلب محمد (25 ديسمبر 2026)، ويُنشر بعد قراءته وموافقته.

  قواعد الكتابة (يتحقق منها tests/data_check.js):
    - en: جملة الملف حرفياً (طوبقت بنص الصفحات المفهرس يوم الكتابة، عدا قائمة الصفحة 4 فأُعيدت إليها الفواصل)، وتظهر في سطر مستقل.
    - ar و why و steps و clinical و confuse و exam و trick: عربي فقط بلا أي حرف لاتيني.
    - markAdd: true ← كل سطر شرح ليس من الملف يظهر عليه «إضافة». own: أسماء السطور المأخوذة من الملف نفسه.
    - words: الكلمات الصعبة فعلاً (لاتينية أو يونانية أو ملتبسة) مع معنى أجزائها mean، بلا نطق بالحروف العربية (طلب محمد، 24 ديسمبر).
*/
window.STUDY = window.STUDY || {};
STUDY["anatomy-urogenital-2"] = {
  deep: true,
  markAdd: true,
  note: "هذا الشرح لملف نسيج الجهاز التناسلي الذكري وحده. الجملة الإنجليزية ومعناها من ملف المحاضرة، وكل سطر عليه «إضافة» تفسير من خارج الملف.",
  topics: [
    {
      id: "t1",
      pages: [4, 6],
      term: "Two functions of the testis",
      title: "وظيفتا الخصية: مصنع نطف وغدة هرمون",
      summary: "الخصية مصنعان متجاوران: الأنابيب المنوية تصنع النطف، وخلايا لايديغ بينها تصنع التستوستيرون. المصنع الأول لا يعمل من دون الثاني، والغدة النخامية تدير الاثنين.",
      words: [
        { en: "Endocrine", mean: "من جزأين: الداخل، والإفراز. أي غدة تفرز في الدم مباشرة بلا قناة." },
        { en: "Intratesticular", mean: "البادئة تعني داخل. أي داخل الخصية، وعكسها خارج الخصية." }
      ],
      facts: [
        {
          en: "Reproductive functions (produce sperm) Endocrine functions (produce testosterone)",
          ar: "للخصية وظيفتان: وظيفة تناسلية هي صنع النطف، ووظيفة غدة صماء هي صنع التستوستيرون.",
          why: "الوظيفتان في مكانين مختلفين: النطف تُصنع داخل الأنبوب المنوي، والهرمون يُصنع خارجه قرب الأوعية. بهذا يدخل الهرمون الدم بسهولة، وتبقى النطف معزولة عن الدم وعن جهاز المناعة.",
          steps: ["الغدة النخامية تفرز هرمونين: الهرمون اللوتيني والهرمون المنبه للجريب.", "الهرمون اللوتيني يذهب إلى خلايا لايديغ، فتصنع التستوستيرون.", "الهرمون المنبه للجريب يذهب إلى خلايا سيرتولي داخل الأنبوب، فتخدم النطف النامية.", "التستوستيرون يعبر من جوار الأنبوب إلى داخله، ومن دونه لا تكتمل النطف."],
          clinical: "رجل أخذ حقن تستوستيرون لبناء العضل ثم صار عقيماً. الهرمون الخارجي يوقف إفراز النخامية، فتتوقف خلايا لايديغ، وينهار تركيز التستوستيرون داخل الخصية مع أنه مرتفع في الدم. يعود الإنتاج عند أغلب الرجال بعد التوقف خلال أشهر، وقد يتأخر إلى سنة أو أكثر.",
          confuse: "تستوستيرون الدم الطبيعي لا يعني إنتاج نطف طبيعياً. ما يهم النطف هو تركيزه داخل الخصية، وهو أعلى بكثير من تركيزه في الدم.",
          trick: "داخل الأنبوب نطف، وخارجه هرمون.",
          page: 6
        },
        {
          en: "Male reproductive system is consists of: Testes. Genital ducts (intratesticular, extratesticular). Accessory glands (seminal vesicles, prostate gland, bulbourethral glands of Cowper). Copulatory organ (penis).",
          ar: "الجهاز التناسلي الذكري أربعة أقسام: الخصيتان، والقنوات التناسلية داخل الخصية وخارجها، والغدد الملحقة وهي الحويصلتان المنويتان والبروستات وغدتا كوبر، ثم عضو الجماع وهو القضيب.",
          why: "الترتيب هو طريق النطفة نفسه: تُصنع في الخصية، وتنضج وتُنقل في القنوات، وتأخذ السائل والوقود من الغدد، ثم تخرج عبر القضيب.",
          trick: "صناعة، ثم نقل، ثم تموين، ثم تسليم.",
          page: 4
        }
      ],
      quiz: [
        { q: "A bodybuilder injecting testosterone has a very low sperm count. What is the best explanation?", options: ["Testosterone is directly toxic to spermatozoa", "Sertoli cells turn into Leydig cells", "Pituitary LH falls, so testosterone inside the testis falls", "The epididymis stops absorbing fluid"], answer: 2, why: "الهرمون الخارجي يثبط النخامية، فيقل الهرمون اللوتيني، وتتوقف خلايا لايديغ عن الصنع، فينخفض التركيز داخل الخصية وهو الذي تحتاجه النطف." },
        { q: "Which pairing of site and product is correct?", options: ["Leydig cells - testosterone", "Seminiferous tubule - testosterone", "Leydig cells - sperm", "Tunica vaginalis - sperm"], answer: 0, why: "خلايا لايديغ بين الأنابيب تصنع التستوستيرون، والنطف تُصنع داخل الأنبوب المنوي." }
      ]
    },
    {
      id: "t2",
      pages: [6],
      term: "Coverings of the testis: tunica vaginalis, albuginea and vasculosa",
      title: "ثلاثة أغلفة من الخارج إلى الداخل",
      summary: "كيس مصلي أملس في الخارج يسمح بالحركة، ثم محفظة ليفية قوية تحمي وتقسم، ثم طبقة أوعية تغذي. كل غلاف يفسر مرضاً: قيلة مائية، وألم الالتهاب، وموت الخصية بالالتواء.",
      words: [
        { en: "Tunica", mean: "كلمة لاتينية معناها ثوب أو غلاف." },
        { en: "Vaginalis", mean: "من كلمة لاتينية معناها غِمد السيف. الغلالة الغمدية تلبسها الخصية كالغمد، ولا علاقة لها بالمهبل." },
        { en: "Albuginea", mean: "من كلمة لاتينية معناها أبيض، لأن كثرة ألياف الكولاجين تجعلها بيضاء." },
        { en: "Septa", mean: "جمع كلمة لاتينية معناها حاجز." }
      ],
      facts: [
        {
          en: "Tunica vaginalis is a peritoneal outpouching that form a serous cavity that partially surrounds testis",
          ar: "الغلالة الغمدية جيب خارج من البريتون، يصنع تجويفاً مصلياً يحيط بالخصية جزئياً لا كلياً.",
          why: "تتكوّن الخصية في الجنين خلف البطن ثم تنزل إلى الصفن، وينزل معها نتوء من البريتون. ينغلق أعلاه ويبقى أسفله حولها. ولا يحيط بالخلف لأن الأوعية والقنوات تدخل من هناك.",
          clinical: "إذا تجمّع سائل في هذا التجويف حدثت القيلة المائية: تورم غير مؤلم يمر منه الضوء. وإذا بقي اتصاله بالبطن مفتوحاً فقد تنزل فيه الأمعاء، وهذا فتق إربي غير مباشر.",
          trick: "الخصية نزلت من البطن وأخذت معها قطعة من ثوبه.",
          page: 6
        },
        {
          en: "Dense irregular connective tissue capsule: tunica albuginea with fibrous incomplete septa divide testis into about 250 lobules",
          ar: "الغلالة البيضاء محفظة من نسيج ضام كثيف غير منتظم، تخرج منها حواجز ليفية غير كاملة تقسم الخصية إلى نحو 250 فصيصاً.",
          why: "النسيج غير المنتظم أليافه في كل اتجاه، فيقاوم الشد من كل الجهات، وهذا ما تحتاجه محفظة عضو مدوّر. والحواجز غير كاملة، فتبقى الفصيصات متصلة من الخلف وتصب أنابيبها كلها في شبكة تصريف واحدة.",
          clinical: "المحفظة لا تتمدد. فإذا التهبت الخصية، كما يحدث بعد النكاف، ارتفع الضغط داخلها: ألم شديد، ثم قد تضمر الأنابيب.",
          exam: "رقمان من هذه الصفحة: نحو 250 فصيصاً في الخصية، ومن 1 إلى 4 أنابيب في كل فصيص.",
          own: ["exam"],
          trick: "البيضاء قشرة بيضة قوية: تحمي، ولا تتمدد.",
          page: 6
        },
        {
          en: "Deep to tunica albuginea is a layer of loose highly vascular CT known as tunica vasculosa",
          ar: "تحت الغلالة البيضاء طبقة من نسيج ضام رخو غني جداً بالأوعية، اسمها الغلالة الوعائية.",
          why: "لا توجد أوعية داخل الأنبوب المنوي، كما تقول الصفحة 25. لذلك يجب أن يصل الدم إلى محيط كل أنبوب من الخارج، ثم تعبر المغذيات إلى الداخل. والنسيج الرخو يترك مكاناً لتفرع الأوعية.",
          clinical: "إذا التوى الحبل المنوي انقطع هذا الدم. الألم مفاجئ وشديد، والخصية قد تموت خلال ساعات، فهي حالة جراحية طارئة.",
          confuse: "البيضاء كثيفة وقليلة الأوعية ووظيفتها الحماية. الوعائية رخوة وغنية بالأوعية ووظيفتها التغذية.",
          trick: "أبيض يحمي، وأحمر يغذي.",
          page: 6
        }
      ],
      quiz: [
        { q: "A painless scrotal swelling transilluminates. Fluid has collected inside which structure?", options: ["Tunica albuginea", "Tunica vasculosa", "Rete testis", "Tunica vaginalis"], answer: 3, why: "الغلالة الغمدية وحدها فيها تجويف مصلي يمكن أن يمتلئ بالسائل، وهذه هي القيلة المائية." },
        { q: "Why is orchitis so painful?", options: ["The capsule is thin and tears easily", "The tunica albuginea does not stretch, so pressure rises", "The tubules contain many nerves", "The tunica vaginalis contracts"], answer: 1, why: "الالتهاب يزيد السائل داخل محفظة ليفية لا تتمدد، فيرتفع الضغط ويشتد الألم." },
        { q: "The septa of the testis are incomplete. What does this allow?", options: ["Blood vessels to enter the tubules", "Sperm to leave through the capsule", "The testis to expand", "Lobules to drain into one common network"], answer: 3, why: "الحواجز الناقصة تترك الفصيصات متصلة، فتصل أنابيبها إلى شبكة الخصية نفسها." }
      ]
    },
    {
      id: "t3",
      pages: [6],
      term: "The lobule: seminiferous tubules and Leydig cells side by side",
      title: "داخل الفصيص: الأنبوب وجارته خلية لايديغ",
      summary: "كل فصيص فيه أنابيب قليلة ملتفة، وبينها نسيج رخو فيه أوعية وخلايا لايديغ. هذا الجوار هو سر العلاقة: الهرمون يصل إلى النطف بتركيز عالٍ لأنه يُصنع على بعد خطوات منها.",
      words: [
        { en: "Seminiferous", mean: "من جزأين لاتينيين: بذرة، ويحمل. أي الأنبوب الذي يحمل البذور." },
        { en: "Interstitial", mean: "من جزأين لاتينيين: بين، ويقف. أي الواقف في الفراغ بين الأنابيب." }
      ],
      facts: [
        {
          en: "Each lobule has 1-4 seminiferous tubules with surrounding loose connective tissue, vessels and interstitial cells of Leydig",
          ar: "في كل فصيص من 1 إلى 4 أنابيب منوية، يحيط بها نسيج ضام رخو وأوعية وخلايا لايديغ الخلالية.",
          why: "خلية لايديغ تحتاج مكاناً يلامس شيئين معاً: الوعاء الدموي لتأخذ منه الكوليسترول وترسل فيه الهرمون، والأنبوب المنوي لتغمره بالتستوستيرون. النسيج بين الأنابيب هو المكان الوحيد الذي يحقق الاثنين.",
          trick: "لايديغ جارة على الباب: بيتها بين الأنبوب والوعاء.",
          page: 6
        },
        {
          en: "Sperm produced by seminiferous tubule Testosterone produced by Leydig cells",
          ar: "الأنبوب المنوي ينتج النطف، وخلايا لايديغ تنتج التستوستيرون.",
          steps: ["الهرمون اللوتيني من النخامية يرتبط بمستقبله على خلية لايديغ.", "الخلية تحوّل الكوليسترول إلى تستوستيرون.", "جزء من الهرمون يدخل الأنبوب المجاور، فترتبط به بروتينات من خلايا سيرتولي وتبقيه مركزاً هناك.", "جزء آخر يدخل الدم، فيصنع الصفات الذكرية ويخبر النخامية أن الكمية كافية فتقلل إفرازها."],
          why: "خلايا سيرتولي لها مستقبل للتستوستيرون، والخلايا المنوية النامية ليس لها. فالهرمون يأمر سيرتولي، وسيرتولي تكمل تربية النطف. من دون تركيز عالٍ منه يتوقف النضج في منتصف الطريق.",
          clinical: "في قصور النخامية يقل الهرمون اللوتيني، فتنخفض النطف والتستوستيرون معاً، ويمكن علاج العقم بإعطاء الهرمونات المنبهة للخصية. أما إعطاء التستوستيرون وحده فيصلح الصفات الذكرية ولا يعيد النطف.",
          trick: "النخامية تأمر لايديغ، ولايديغ تُطعم الأنبوب بالهرمون.",
          page: 6
        }
      ],
      quiz: [
        { q: "Why does the testis need Leydig cells right next to the seminiferous tubules?", options: ["To give physical support to the tubules", "To remove old sperm from the tubule", "To keep testosterone very high around the developing sperm", "To produce the fluid of semen"], answer: 2, why: "القرب يوصل التستوستيرون إلى الأنبوب بتركيز أعلى بكثير من الدم، وهذا شرط لاكتمال النطف." },
        { q: "A man with pituitary failure is infertile and wants children. Which treatment can restore sperm production?", options: ["Gonadotropins that act like LH and FSH", "Testosterone injections alone", "Inhibin", "An antiandrogen"], answer: 0, why: "الهرمونات المنبهة تشغّل لايديغ وسيرتولي معاً. التستوستيرون وحده لا يرفع التركيز داخل الخصية إلى المستوى المطلوب." }
      ]
    },
    {
      id: "t4",
      pages: [10],
      term: "Structure of the seminiferous tubule",
      title: "بناء الأنبوب المنوي: غلاف ضام وظهارة مطبقة",
      summary: "الأنبوب رفيع وطويل جداً حتى تكبر مساحة الإنتاج. جداره ظهارة مطبقة لأن الخلايا المنوية تصعد وهي تنضج، من الغشاء القاعدي إلى التجويف.",
      words: [
        { en: "Tunica propria", mean: "الجزء الثاني معناه الخاص. أي الغلاف الخاص بكل أنبوب وحده." },
        { en: "Myoid cells", mean: "من جزأين يونانيين: عضلة، ويشبه. خلايا تشبه العضلة وتنقبض." }
      ],
      facts: [
        {
          en: "Each tubule has 150-250 μm diameter, 30-70 cm long; over 250 m in each testis",
          ar: "قطر الأنبوب من 150 إلى 250 ميكرومتراً، وطوله من 30 إلى 70 سنتيمتراً، ومجموع الأنابيب في كل خصية أكثر من 250 متراً.",
          why: "النطف تُصنع على السطح الداخلي للأنبوب. فكلما زاد الطول داخل حجم صغير زاد السطح، ولهذا تكون الأنابيب رفيعة وملتفة.",
          exam: "لا تخلط الرقمين: 250 فصيصاً في الخصية، و250 متراً من الأنابيب فيها.",
          own: ["exam"],
          trick: "250 مرتين: فصيصاً ومتراً.",
          page: 10
        },
        {
          en: "Each tubule composed of a CT layer known as tunica propria and a Stratified epithelium known as seminiferous epithelium",
          ar: "كل أنبوب يتكون من طبقة نسيج ضام هي الغلالة الخاصة، ومن ظهارة مطبقة هي الظهارة المنوية.",
          why: "الظهارة هنا مطبقة لسبب مختلف عن الجلد. الجلد طبقاته للحماية من الاحتكاك، أما هنا فكل طبقة مرحلة عمر: الخلية الأم في الأسفل، وكلما نضجت صعدت نحو التجويف.",
          confuse: "نوعان من الخلايا فقط: سيرتولي الداعمة وتمتد بكامل الارتفاع، والخلايا المنوية المرتبة طبقات بينها.",
          trick: "عمارة: كل طابق عمر، والسطح هو باب الخروج.",
          page: 10
        },
        {
          en: "Tunica propria composed of collagen type I, several layer of fibroblasts and myoid cells(not in humans)",
          ar: "الغلالة الخاصة من كولاجين من النوع الأول، وعدة طبقات من الأرومات الليفية، وخلايا شبيهة بالعضل. ويقول الملف إن هذه الأخيرة ليست في الإنسان.",
          why: "النطفة عند خروجها من الظهارة لا تستطيع السباحة بعد. انقباض الخلايا الشبيهة بالعضل حول الأنبوب يعصره ويدفعها مع السائل نحو شبكة الخصية.",
          exam: "تنبيه: أبحاث نسيج الخصية تصف هذه الخلايا في الإنسان أيضاً، بخلاف جملة الملف. في امتحان هذه المادة أجب كما في الملف، واسأل عنها في المحاضرة.",
          trick: "حزام يعصر الأنبوب.",
          page: 10
        },
        {
          en: "End of each seminiferous tubule changes to cuboidal epithelium of tubuli recti, leading to rete testis, efferent ducts and then epididymis",
          ar: "في نهاية كل أنبوب منوي تتحول الظهارة إلى مكعبة في الأنابيب المستقيمة، ثم تأتي شبكة الخصية، ثم القنوات الصادرة، ثم البربخ.",
          why: "هنا ينتهي التصنيع ويبدأ النقل. النقل لا يحتاج طبقات خلايا، فتكفي طبقة واحدة بسيطة.",
          trick: "مستقيمة، شبكة، صادرة، بربخ.",
          page: 10
        }
      ],
      quiz: [
        { q: "The seminiferous epithelium is stratified mainly because:", options: ["It must resist friction", "Each layer is a stage of germ cell maturation", "It stores urine", "It absorbs large amounts of nutrients"], answer: 1, why: "الطبقات هنا مراحل نضج تبدأ عند الغشاء القاعدي وتنتهي عند التجويف، لا طبقات حماية." },
        { q: "According to the lecture, what follows the tubuli recti?", options: ["Epididymis", "Ductus deferens", "Rete testis", "Ejaculatory duct"], answer: 2, why: "الترتيب: أنابيب مستقيمة، ثم شبكة الخصية، ثم القنوات الصادرة، ثم البربخ." }
      ]
    },
    {
      id: "t5",
      pages: [11],
      term: "Three phases of spermatogenesis",
      title: "ثلاث مراحل: تكاثر، ثم اختزال، ثم تشكيل",
      summary: "الخلية الأم تكثر عددها أولاً، ثم تنصّف كروموسوماتها، ثم تغيّر شكلها من كرة إلى نطفة. الانقسام في المرحلتين الأوليين فقط.",
      words: [
        { en: "Spermatogenesis", mean: "من جزأين يونانيين: بذرة، وتكوين. اسم العملية كلها." },
        { en: "Spermiogenesis", mean: "المرحلة الأخيرة وحدها، وهي تغيير الشكل بلا انقسام. حرف واحد يفرّقها عن اسم العملية كلها." },
        { en: "Haploid", mean: "من كلمة يونانية معناها مفرد. أي نصف العدد: 23 كروموسوماً." }
      ],
      facts: [
        {
          en: "spermatocytogenesis: spermatogonia divide by mitosis giving rise to primary spermatocytes",
          ar: "المرحلة الأولى تكاثر: سليفات النطف تنقسم انقساماً متساوياً وتعطي الخلايا المنوية الأولية.",
          why: "لو دخلت الخلايا الأم كلها الاختزال مباشرة لنفدت. الانقسام المتساوي يعطي نسخاً تكمل الطريق ونسخاً تبقى احتياطاً، ولهذا يستمر الإنتاج عشرات السنين.",
          confuse: "في الأنثى تتوقف هذه المرحلة قبل الولادة، فعدد البويضات محدود. في الذكر تستمر من البلوغ إلى الشيخوخة.",
          trick: "أولاً: كثّر.",
          page: 11
        },
        {
          en: "Meiosis: primary spermatocytes go through meiotic divisions giving rise to haploid spermatids",
          ar: "المرحلة الثانية اختزال: الخلايا المنوية الأولية تمر بانقسامين اختزاليين وتعطي أرومات نطف فيها نصف العدد.",
          why: "عند الإخصاب تجتمع نواتان. لو حمل كل طرف 46 كروموسوماً لصار الجنين 92. التنصيف يعيد العدد إلى 46 في كل جيل.",
          steps: ["الانقسام الأول يفصل الكروموسومين المتماثلين، وهو الذي ينصّف العدد.", "الانقسام الثاني يفصل نصفي كل كروموسوم، مثل الانقسام العادي.", "النتيجة أربع خلايا من خلية واحدة."],
          clinical: "إذا لم ينفصل زوج الكروموسومات الجنسية نتجت نطفة بعدد خاطئ، وقد يولد ذكر بكروموسوم أنثوي زائد، وهي متلازمة كلاينفلتر.",
          trick: "ثانياً: نصّف.",
          page: 11
        },
        {
          en: "spermiogenesis: spermatids differentiate into spermatozoa",
          ar: "المرحلة الثالثة تشكيل: أرومات النطف تتمايز إلى نطف.",
          why: "الخلية المدورة لا تسبح ولا تخترق البويضة. التشكيل يعطيها ذيلاً للحركة، ورأساً مكثفاً، وكيس إنزيمات للاختراق.",
          confuse: "لا انقسام هنا أبداً: خلية واحدة تدخل وخلية واحدة تخرج. أي خيار في الامتحان يقول إن هذه المرحلة فيها انقسام خاطئ.",
          trick: "ثالثاً: شكّل. كثّر، نصّف، شكّل.",
          page: 11
        }
      ],
      quiz: [
        { q: "Which phase involves NO cell division?", options: ["Spermiogenesis", "Spermatocytogenesis", "Meiosis I", "Meiosis II"], answer: 0, why: "المرحلة الأخيرة تغيير شكل فقط: من خلية مدورة إلى نطفة، بلا انقسام." },
        { q: "How many spermatids come from one primary spermatocyte?", options: ["1", "2", "8", "4"], answer: 3, why: "الانقسام الاختزالي الأول يعطي خليتين، والثاني يعطي من كل واحدة خليتين، فالمجموع أربع." }
      ]
    },
    {
      id: "t6",
      pages: [12],
      term: "Spermatogonia: dark type A, pale type A and type B",
      title: "الخلايا الأم: داكن احتياط، وباهت عامل، وآخر محطة",
      summary: "ثلاثة أنواع على الغشاء القاعدي. الداكن مخزون نائم، والباهت يعمل ويجدد نفسه، والنوع الثالث ذاهب إلى الخلية المنوية الأولية بلا رجعة.",
      words: [
        { en: "Spermatogonium", mean: "من جزأين يونانيين: بذرة، ونسل. أي الخلية الأم للنطفة." },
        { en: "Euchromatin", mean: "من جزأين يونانيين: جيد، ولون. كروماتين مفتوح يُقرأ، فتبدو النواة باهتة." },
        { en: "Diploid", mean: "من كلمة يونانية معناها مزدوج. أي العدد الكامل: 46 كروموسوماً." }
      ],
      facts: [
        {
          en: "Spermatogonia are small and diploid cells,12 μm diameter that lie on basal lamina",
          ar: "سليفات النطف خلايا صغيرة فيها العدد الكامل من الكروموسومات، قطرها 12 ميكرومتراً، وتقع على الغشاء القاعدي.",
          why: "مكانها ليس صدفة: عند القاعدة تكون خارج الحاجز الدموي الخصوي، فيصلها الغذاء والإشارات من الدم مباشرة، وهي خلايا عادية لا يستغربها جهاز المناعة.",
          trick: "الأم تجلس عند الباب، قرب الدم.",
          page: 12
        },
        {
          en: "Dark Type A: are reserve cells when divide form additional dark type A and pale type A",
          ar: "النوع الأول الداكن خلايا احتياط. إذا انقسمت أعطت داكناً جديداً وباهتاً.",
          why: "نواته داكنة لأن مادته الوراثية مطوية وقليلة النشاط. الخلية التي تنقسم نادراً تتراكم فيها أخطاء أقل وتنجو من السموم التي تصيب الخلايا المنقسمة، فتصلح مخزوناً.",
          clinical: "العلاج الكيميائي يقتل الخلايا سريعة الانقسام. إذا بقي الداكن عاد الإنتاج بعد أشهر، وإذا مات فالعقم دائم. لذلك يُعرض على المريض حفظ السائل المنوي قبل العلاج.",
          trick: "الداكن نائم في الظلام: احتياط.",
          page: 12
        },
        {
          en: "Pale type A: have abundant euchromatin, divide and form additional pale type A and type B spermatogonia",
          ar: "النوع الأول الباهت غني بالكروماتين المفتوح، وينقسم ويعطي باهتاً جديداً والنوع الثاني.",
          why: "الكروماتين المفتوح يعني جينات تُقرأ، لأن الخلية تستعد للانقسام وتصنع بروتيناته. لهذا تبدو النواة فاتحة في الشريحة.",
          trick: "الباهت مستيقظ في الضوء: يعمل.",
          page: 12
        },
        {
          en: "Type B spermatogonia undergo meiosis; round nucleus, differentiate into primary spermatocytes",
          ar: "النوع الثاني نواته مدورة ويتمايز إلى الخلايا المنوية الأولية. ويقول الملف إنه يدخل الانقسام الاختزالي.",
          confuse: "النوع الثاني نفسه ينقسم انقساماً متساوياً ويعطي الخلايا المنوية الأولية، وهذه هي التي تبدأ الاختزال. الصفحتان 11 و13 من الملف توافقان هذا الترتيب.",
          exam: "إذا سُئلت: أي خلية تدخل الانقسام الاختزالي الأول؟ فالجواب الأدق الخلية المنوية الأولية.",
          trick: "الأول يبقى، والثاني يذهب.",
          page: 12
        }
      ],
      quiz: [
        { q: "After chemotherapy, sperm production returns after some months. Which cells most likely survived?", options: ["Spermatids", "Dark type A spermatogonia", "Secondary spermatocytes", "Type B spermatogonia"], answer: 1, why: "الداكن قليل الانقسام فينجو من العلاج، ثم يعطي الباهت ويعيد السلسلة من أولها." },
        { q: "Pale nuclei of type A pale spermatogonia reflect:", options: ["Dead cells", "Loss of DNA", "Meiosis in progress", "Active, open chromatin"], answer: 3, why: "الكروماتين المفتوح نشط ويُقرأ، ويصطبغ بخفة فتبدو النواة فاتحة." }
      ]
    },
    {
      id: "t7",
      pages: [13],
      term: "Primary and secondary spermatocytes",
      title: "الأولية كبيرة وتبقى طويلاً، والثانوية تختفي بسرعة",
      summary: "الخلية الأولية تمكث 22 يوماً في الطور الأول، فتراها كثيراً. الثانوية تنقسم بعد ساعات، فلا تكاد تراها. هذا الفرق سؤال عملي ثابت.",
      words: [
        { en: "Prophase", mean: "من جزأين يونانيين: قبل، وطور. الطور الأول من الانقسام." },
        { en: "Heterochromatic", mean: "من جزأين يونانيين: مختلف، ولون. كروماتين مطوي داكن قليل النشاط." }
      ],
      facts: [
        {
          en: "Primary spermatocytes are largest cells of seminiferous epithelium with clumped chromatin in nucleus",
          ar: "الخلايا المنوية الأولية أكبر خلايا الظهارة المنوية، والكروماتين في نواتها متكتل.",
          why: "ضاعفت مادتها الوراثية وجمعت المواد لتكفي أربع خلايا، فكبر حجمها. والتكتل هو الكروموسومات وهي تقصر وتقترن.",
          trick: "الأكبر لأنها حامل بأربعة.",
          page: 13
        },
        {
          en: "Prophase of first meiotic division lasts for 22 days",
          ar: "الطور الأول من الانقسام الاختزالي الأول يستمر 22 يوماً.",
          why: "في هذا الطور يقترن كل كروموسوم بشبيهه ويتبادلان قطعاً. هذا التبادل يحتاج قطع المادة الوراثية وإصلاحها بدقة، ولذلك هو طويل، وهو سبب اختلاف الإخوة.",
          exam: "22 يوماً هنا، و16 يوماً لدورة الظهارة، و64 يوماً للرحلة كلها. الثلاثة تُخلط كثيراً.",
          own: ["exam"],
          trick: "22 توأمان متشابهان، كالكروموسومين المقترنين.",
          page: 13
        },
        {
          en: "Secondary spermatocytes are small, short-lived cells with heterochromatic nuclei",
          ar: "الخلايا المنوية الثانوية صغيرة وقصيرة العمر ونواتها كثيفة الكروماتين.",
          why: "تدخل الانقسام الثاني مباشرة دون أن تضاعف مادتها الوراثية، فلا شيء يؤخرها.",
          clinical: "إذا توقف النضج عند الخلايا الأولية لا تصل أي نطفة إلى السائل المنوي، مع أن حجم الخصية والهرمونات قد يكونان طبيعيين. الخزعة هي التي تكشف مكان التوقف.",
          exam: "لماذا نادراً ما ترى الخلايا الثانوية في الشريحة؟ لأنها قصيرة العمر، لا لأن عددها قليل.",
          trick: "الثانوية ثوانٍ: تمر بسرعة.",
          page: 13
        }
      ],
      quiz: [
        { q: "Why are secondary spermatocytes rarely seen in histological sections?", options: ["They lie outside the tubule", "They do not stain", "They are short-lived and divide quickly", "They exist only before puberty"], answer: 2, why: "تنقسم سريعاً دون تضاعف جديد للمادة الوراثية، فاحتمال رؤيتها في لحظة التثبيت ضعيف." },
        { q: "The long prophase of the first meiotic division is needed for:", options: ["Pairing and exchange between homologous chromosomes", "Formation of the tail", "Formation of the acrosome", "Production of testosterone"], answer: 0, why: "الاقتران وتبادل القطع بين الكروموسومين المتماثلين هما ما يطيل هذا الطور إلى 22 يوماً." }
      ]
    },
    {
      id: "t8",
      pages: [15],
      term: "Spermatids and the four phases of spermiogenesis",
      title: "من كرة إلى سبّاح: أربعة أطوار",
      summary: "خلية مدورة صغيرة تتحول إلى نطفة: جهاز كولجي يصنع كيس الإنزيمات، والكيس ينتشر قبعة، والرأس يتكثف والذيل يطول، ثم يُرمى الحشو الزائد.",
      words: [
        { en: "Acrosome", mean: "من جزأين يونانيين: طرف، وجسم. الكيس الذي في طرف رأس النطفة." },
        { en: "Flagellum", mean: "كلمة لاتينية معناها سوط. ذيل النطفة." },
        { en: "Hydrolytic", mean: "من جزأين يونانيين: ماء، وتفكيك. إنزيمات تهضم الروابط بإضافة الماء." }
      ],
      facts: [
        {
          en: "All spermatid which are developing from a single pale type A spermatogonium are connected to one another by cytoplasmic bridges",
          ar: "كل أرومات النطف الناتجة من خلية باهتة واحدة تبقى متصلة ببعضها بجسور من السيتوبلازم.",
          why: "بعد الاختزال تحمل نصف الخلايا الكروموسوم الأنثوي ونصفها الذكري، والأنثوي عليه جينات لازمة للجميع. عبر الجسور تتقاسم الخلايا نواتج الجينات، فلا تموت التي ينقصها. والجسور تجعل المجموعة تنضج في وقت واحد.",
          trick: "إخوة يتقاسمون الطعام من صحن واحد.",
          page: 15
        },
        {
          en: "Spermatids accumulate hydrolytic enzymes in an acrosomal granule, rearrange and reduce the number of their organelles and form a flagella and transformed to spermatozoa",
          ar: "أرومات النطف تجمع إنزيمات هاضمة في حبيبة القلنسوة، وتعيد ترتيب عضياتها وتقلل عددها، وتكوّن ذيلاً، فتصير نطفاً.",
          why: "كل تغيير له هدف: الإنزيمات لاختراق الغلاف حول البويضة، والذيل للحركة، وتقليل العضيات لتخفيف الوزن. المتقدرات لا تُرمى، بل تصطف حول بداية الذيل لأنها مصدر طاقته.",
          clinical: "إذا لم تتكون القلنسوة ظهرت النطف مدورة الرأس ولا تخترق البويضة. وإذا تعطل محرك الذيل كانت النطف حية لا تتحرك، كما في متلازمة كارتاجنر، ومعها التهابات تنفسية متكررة لأن أهداب القصبات فيها المحرك نفسه.",
          trick: "سلاح في الرأس، ومحرك في الذيل، وحقيبة خفيفة.",
          page: 15
        },
        {
          en: "This process is called spermiogenesis and has 4 phases include of Golgi, Cap, Acrosomal, and Maturation phases",
          ar: "أطوار هذه المرحلة أربعة: طور كولجي، ثم طور القبعة، ثم طور القلنسوة، ثم طور النضج.",
          steps: ["كولجي: تتجمع الإنزيمات في حبيبة عند طرف النواة.", "القبعة: تنتشر الحبيبة فوق نصف النواة الأمامي.", "القلنسوة: تتكثف النواة وتستطيل ويطول الذيل.", "النضج: يُطرح السيتوبلازم الزائد وتبتلعه خلايا سيرتولي."],
          trick: "كولجي يصنع القبعة، يلبسها الرأس، ثم ينزل الوزن الزائد.",
          page: 15
        }
      ],
      quiz: [
        { q: "Infertile man, sperm with round heads that cannot penetrate the oocyte. Which structure failed to form?", options: ["Flagellum", "Acrosome", "Cytoplasmic bridge", "Basal lamina"], answer: 1, why: "القلنسوة تحمل الإنزيمات اللازمة للاختراق، وغيابها يترك الرأس مدوراً عاجزاً عن الإخصاب." },
        { q: "What is the correct order of phases in spermiogenesis?", options: ["Cap, Golgi, Maturation, Acrosomal", "Golgi, Acrosomal, Cap, Maturation", "Golgi, Cap, Acrosomal, Maturation", "Maturation, Golgi, Cap, Acrosomal"], answer: 2, why: "كولجي يصنع الحبيبة أولاً، ثم تنتشر قبعة، ثم يتشكل الرأس والذيل، ثم يُطرح الزائد." }
      ]
    },
    {
      id: "t9",
      pages: [20],
      term: "Cycle, stages and wave of the seminiferous epithelium",
      title: "الدورة والمراحل والموجة: لماذا لا ينقطع الإنتاج؟",
      summary: "كل منطقة في الأنبوب تعيد المشهد نفسه كل 16 يوماً، والخلية تحتاج أربع دورات. ولأن المناطق غير متزامنة تخرج نطف جديدة كل يوم.",
      words: [
        { en: "Cycle", mean: "زمن: المدة حتى تعود المرحلة نفسها إلى المكان نفسه." },
        { en: "Wave", mean: "مسافة: البعد على طول الأنبوب بين مكانين في المرحلة نفسها." }
      ],
      facts: [
        {
          en: "One cycle of the seminiferous epithelium is 16 days interval in the same stage of spermatogenesis",
          ar: "الدورة الواحدة للظهارة المنوية هي 16 يوماً، حتى تعود المرحلة نفسها.",
          why: "كل 16 يوماً تبدأ دفعة جديدة من القاعدة، قبل أن تنتهي الدفعات التي فوقها. لذلك ترى في المقطع الواحد أربعة أجيال فوق بعضها.",
          confuse: "الدورة زمن في مكان واحد. الموجة مسافة في لحظة واحدة. المرحلة مجموعة خلايا مجتمعة، وهي ست في الإنسان.",
          trick: "دورة الساعة زمن، وموجة البحر مسافة.",
          page: 20
        },
        {
          en: "For a spermatogonium to be transformed to a spermatozoa 4 cycles must occur ( 64 days )",
          ar: "تحتاج سليفة النطفة إلى أربع دورات حتى تصير نطفة، أي 64 يوماً.",
          why: "الحساب بسيط: أربع دورات في 16 يوماً تساوي 64. ثم تحتاج النطفة أياماً أخرى في البربخ قبل أن تظهر في السائل المنوي.",
          clinical: "حمى شديدة أو دواء ضار اليوم لا يظهر أثره في تحليل السائل المنوي غداً، بل بعد أسابيع. ولهذا يعاد التحليل بعد نحو ثلاثة أشهر من العلاج.",
          exam: "تنبيه: مراجع أخرى تقدّر المدة بنحو 74 يوماً، لأنها تحسب أكثر من أربع دورات. في امتحان هذه المادة الجواب 64.",
          trick: "أربعة في ستة عشر: أربع وستون.",
          page: 20
        },
        {
          en: "Different seminiferous tubules will be at different stages of differentiation",
          ar: "الأنابيب المنوية المختلفة تكون في مراحل مختلفة في اللحظة نفسها.",
          why: "لو تزامنت كل الأنابيب لخرجت النطف دفعة واحدة كل 16 يوماً. عدم التزامن يوزع الإنتاج على كل الأيام.",
          exam: "إذا رأيت في الشريحة أنبوباً فيه نطف وجاره بلا نطف فهذا طبيعي وليس مرضاً.",
          trick: "عمال بنوبات مختلفة: المصنع لا يتوقف.",
          page: 20
        }
      ],
      quiz: [
        { q: "A man had a high fever one week ago. When will his semen analysis most likely be affected?", options: ["After some weeks, because maturation takes about two months", "Immediately", "Never", "Only after puberty"], answer: 0, why: "الخلايا التي تضررت في بداية الطريق تحتاج أسابيع حتى تصل إلى السائل المنوي." },
        { q: "The WAVE of the seminiferous epithelium refers to:", options: ["Time between identical stages at one point", "Movement of the tail", "Contraction of the tubule wall", "Distance between identical stages along the tubule"], answer: 3, why: "الموجة مسافة على طول الأنبوب، أما المدة في المكان الواحد فهي الدورة." }
      ]
    },
    {
      id: "t10",
      pages: [22, 25],
      term: "Sertoli cells and the blood-testis barrier",
      title: "خلية سيرتولي: ممرضة وحارسة ومراقبة",
      summary: "خلية طويلة تحضن النطف النامية، وتغلق الطريق على جهاز المناعة، وتتكلم مع النخامية. كل وظيفة من وظائفها حل لمشكلة صنعها الحاجز نفسه.",
      words: [
        { en: "Adluminal", mean: "من جزأين لاتينيين: نحو، والضوء أو الفتحة. أي الجهة القريبة من تجويف الأنبوب." },
        { en: "Occluding junction", mean: "الجزء الأول من فعل لاتيني معناه يغلق. وصلة تسد الفراغ بين خليتين، واسمها الآخر الوصلة المحكمة." },
        { en: "Inhibin", mean: "من فعل لاتيني معناه يمنع. هرمون يمنع إفراز الهرمون المنبه للجريب." },
        { en: "Phagocytose", mean: "من جزأين يونانيين: يأكل، وخلية. أي تبتلع الخلية البقايا." }
      ],
      facts: [
        {
          en: "Lateral cell membranes of adjacent sertoli cells form occluding junction with each other that establish Blood Testis Barrier",
          ar: "الأغشية الجانبية لخلايا سيرتولي المتجاورة تصنع وصلات مغلقة، وهذه الوصلات هي الحاجز الدموي الخصوي.",
          why: "جهاز المناعة يتعلم ما هو من الجسم في وقت مبكر من الحياة. النطف تظهر عند البلوغ وعليها بروتينات جديدة لم يرها من قبل، فيعدّها غريبة. الحاجز يخفيها عنه.",
          clinical: "إذا انكسر الحاجز بضربة أو التواء أو بعد قطع القناة الناقلة، قد يصنع الجسم أجساماً مضادة للنطف فتلتصق ببعضها ويضعف الإخصاب.",
          trick: "سور حول أولاد لم يسجَّلوا في دفتر العائلة.",
          page: 22
        },
        {
          en: "Tight junctions subdivide lumen into two compartments basal and adluminal",
          ar: "الوصلات المحكمة تقسم إلى حجرتين: قاعدية قرب الغشاء القاعدي، وداخلية قرب التجويف.",
          why: "الحجرة القاعدية فيها الخلايا الأم، وهي تحتاج الدم مباشرة. والداخلية فيها الخلايا التي دخلت الاختزال، وهي تحتاج العزل. الوصلة تنفتح أمام الخلية الصاعدة بعد أن تُغلق وصلة جديدة تحتها، فلا ينكشف الحاجز أبداً.",
          confuse: "المقصود تقسيم الظهارة نفسها إلى حجرتين، لا تقسيم تجويف الأنبوب كما قد يُفهم من جملة الملف.",
          trick: "باب بقفلين كغرف المستشفى المعزولة: يُغلق الأول قبل أن يُفتح الثاني.",
          page: 22
        },
        {
          en: "Nucleus basally located, euchromatic and with distinct nucleolus",
          ar: "نواة سيرتولي قرب القاعدة، وكروماتينها مفتوح باهت، ونويّتها واضحة.",
          why: "النوية الواضحة والكروماتين المفتوح علامة خلية تصنع بروتينات كثيرة، وهذا عملها: بروتينات ناقلة وهرمونات.",
          exam: "في الشريحة: نواة كبيرة باهتة فيها نقطة داكنة واحدة قرب القاعدة هي سيرتولي. وبلوراتها اسمها شاركو وبوتشر، أما بلورات رينكه فلخلايا لايديغ.",
          own: ["exam"],
          trick: "عين واسعة باهتة بحدقة واضحة.",
          page: 22
        },
        {
          en: "No vasculature inside tubule so sertoli cells transport nutrients to lumenal region",
          ar: "لا أوعية داخل الأنبوب، لذلك تنقل خلايا سيرتولي المغذيات إلى الجهة الداخلية.",
          why: "الحاجز الذي يحمي النطف يقطع عنها الغذاء أيضاً. فصار كل ما يصلها يمر عبر سيرتولي: تحوّل السكر إلى لاكتات وتعطيه لها، وتنقل الحديد بالترانسفيرين.",
          trick: "من أغلق الباب عليه أن يُدخل الطعام.",
          page: 25
        },
        {
          en: "Produce androgen binding protein (ABP)",
          ar: "تنتج سيرتولي البروتين الرابط للأندروجين.",
          why: "التستوستيرون يذوب في الدهن فيتسرب من الأغشية. حين يرتبط بهذا البروتين يبقى داخل الأنبوب، فيظل تركيزه عالياً حيث تنضج النطف. والهرمون المنبه للجريب هو الذي يأمر بصنعه.",
          trick: "إسفنجة تمسك الهرمون حتى لا يهرب.",
          page: 25
        },
        {
          en: "Produce inhibin which decreases FSH release by pituitary, slowing spermatogenesis",
          ar: "تنتج سيرتولي الإنهيبين الذي يقلل إفراز الهرمون المنبه للجريب من النخامية، فيبطئ تكوين النطف.",
          steps: ["الهرمون المنبه للجريب ينشّط سيرتولي.", "سيرتولي النشيطة تفرز الإنهيبين.", "الإنهيبين يقلل إفراز الهرمون المنبه من النخامية.", "الإنتاج يستقر ولا يزيد بلا حد."],
          clinical: "رجل عقيم والهرمون المنبه للجريب عنده مرتفع، والهرمون اللوتيني والتستوستيرون طبيعيان. الأنابيب تالفة فقلّ الإنهيبين، وارتفعت يد النخامية، بينما لايديغ سليمة.",
          confuse: "الإنهيبين يثبط الهرمون المنبه للجريب. أما الهرمون اللوتيني فالذي يثبطه هو التستوستيرون.",
          trick: "الإنهيبين مكبح السرعة.",
          page: 25
        },
        {
          en: "Syntesis of antimüllerian hormone during embryogenesis",
          ar: "في الحياة الجنينية تصنع سيرتولي الهرمون المضاد لقناة مولر.",
          why: "كل جنين يبدأ ومعه القناتان الذكرية والأنثوية. قناة مولر تصير رحماً وبوقين إن تُركت. هذا الهرمون يزيلها في الذكر، والتستوستيرون من لايديغ يحفظ القناة الذكرية.",
          clinical: "إذا غاب الهرمون أو مستقبله وُلد ذكر بأعضاء خارجية طبيعية وفي بطنه رحم وبوقان، وغالباً يُكتشف في عملية فتق أو خصية غير نازلة.",
          trick: "سيرتولي تهدم بيت الأنثى، ولايديغ تبني بيت الذكر.",
          page: 25
        },
        {
          en: "Phagocytose cast-off cytoplasmic droplets from spermatids",
          ar: "تبتلع سيرتولي قطع السيتوبلازم التي تطرحها أرومات النطف.",
          why: "بقايا متراكمة داخل أنبوب ضيق تسده وتثير الالتهاب. والبلعميات العادية ممنوعة من الدخول بسبب الحاجز، فقامت سيرتولي بعملها.",
          trick: "ممرضة تطعم وتنظف.",
          page: 25
        }
      ],
      quiz: [
        { q: "An infertile man has high FSH but normal LH and testosterone. Where is the damage?", options: ["Pituitary gland", "Seminiferous epithelium with Sertoli cells", "Leydig cells", "Prostate"], answer: 1, why: "قلة الإنهيبين من سيرتولي ترفع الهرمون المنبه للجريب، والتستوستيرون الطبيعي يدل على سلامة لايديغ." },
        { q: "Why would the immune system attack a man's own sperm?", options: ["Sperm carry bacteria", "Sperm have no membrane", "Sperm lack chromosomes", "Sperm proteins appear at puberty, after self-tolerance was established"], answer: 3, why: "التحمل المناعي يتكون مبكراً، والبروتينات الجديدة على النطف تظهر بعده، فتبدو غريبة لولا الحاجز." },
        { q: "Which cells lie in the BASAL compartment?", options: ["Spermatids", "Secondary spermatocytes", "Spermatogonia", "Spermatozoa"], answer: 2, why: "الخلايا الأم تبقى على الغشاء القاعدي خارج الحاجز، وما بعدها ينتقل إلى الحجرة الداخلية." }
      ]
    },
    {
      id: "t11",
      pages: [26],
      term: "Interstitial cells of Leydig",
      title: "خلية لايديغ: لماذا شكلها هكذا؟",
      summary: "كل ما تراه في خلية لايديغ تحت المجهر أداة لصنع هرمون من الكوليسترول: قطرات دهن، ومتقدرات خاصة، وشبكة ملساء. احفظ خط الإنتاج تحفظ الشكل كله.",
      words: [
        { en: "Eosinophilic", mean: "من جزأين: صبغة الإيوسين الوردية، ويحب. أي يصطبغ بالوردي." },
        { en: "Cristae", mean: "جمع كلمة لاتينية معناها عُرف. طيات الغشاء الداخلي للمتقدرة." },
        { en: "Steroid", mean: "عائلة هرمونات تُصنع كلها من الكوليسترول." }
      ],
      facts: [
        {
          en: "After puberty interstitial cells of Leydig differentiate and produce testosterone",
          ar: "بعد البلوغ تتمايز خلايا لايديغ الخلالية وتنتج التستوستيرون.",
          why: "عند البلوغ تبدأ النخامية بإفراز الهرمون اللوتيني على نبضات قوية، وهو الإشارة التي تحوّل الخلايا الخاملة بين الأنابيب إلى خلايا صانعة.",
          clinical: "إذا نشأ ورم من هذه الخلايا في طفل أفرز التستوستيرون بلا أمر من النخامية، فيظهر بلوغ مبكر. وفي الرجل قد يتحول جزء من الهرمون إلى إستروجين فيكبر الثدي.",
          confuse: "لايديغ تعمل أيضاً في الجنين، وهرمونها هناك يبني الأعضاء الذكرية، ثم تهدأ حتى البلوغ. الملف يذكر ما بعد البلوغ فقط.",
          trick: "نامت بعد الولادة، وأيقظها البلوغ.",
          page: 26
        },
        {
          en: "Leydig cells are eosinophilic and have lots of SER and mitochondria with tubular cristae, lipid droplets and other characteristic of a steroid producing cell",
          ar: "خلايا لايديغ وردية الصبغة، وفيها شبكة ملساء كثيرة، ومتقدرات أعرافها أنبوبية، وقطرات دهن، وهي صفات الخلية التي تصنع الستيرويد.",
          steps: ["الهرمون اللوتيني يرتبط بمستقبله على سطح الخلية، فيرتفع الرسول الداخلي.", "قطرات الدهن تطلق الكوليسترول، وهو المادة الخام.", "الكوليسترول يدخل المتقدرة، وفيها أول خطوة تقطع سلسلته الجانبية. هذه أبطأ خطوة وهي التي يتحكم بها الهرمون اللوتيني.", "الشبكة الملساء تكمل التحويل إلى تستوستيرون.", "الهرمون لا يُخزَّن: يخرج عبر الغشاء فور صنعه إلى الأنبوب والدم."],
          why: "البروتينات الكثيرة في المتقدرات والشبكة الملساء تلتقط صبغة الإيوسين، فتبدو الخلية وردية.",
          confuse: "الخلية التي تصنع بروتيناً فيها شبكة خشنة وحبيبات إفراز. الخلية التي تصنع ستيرويداً فيها شبكة ملساء وقطرات دهن بلا حبيبات، لأن هرمونها يذوب في الدهن ويخرج وحده.",
          exam: "شبكة ملساء ومتقدرات أنبوبية الأعراف وقطرات دهن: أي خلية ستيرويد. وترى الثلاثة نفسها في قشرة الكظر وفي الجسم الأصفر.",
          trick: "دهن يدخل، متقدرة تقص، شبكة ملساء تكمل، هرمون يخرج.",
          page: 26
        },
        {
          en: "The cytoplasm contains crystallized proteins known as crystals of Reinke",
          ar: "في السيتوبلازم بروتينات متبلورة اسمها بلورات رينكه.",
          clinical: "وظيفتها غير معروفة، لكنها مفيدة: وجودها في ورم الخصية يدل على أنه من خلايا لايديغ.",
          confuse: "بلورات رينكه للايديغ خارج الأنبوب. بلورات شاركو وبوتشر لسيرتولي داخله.",
          trick: "رينكه رفيق لايديغ: كلاهما خارج الأنبوب.",
          page: 26
        }
      ],
      quiz: [
        { q: "Which step of testosterone synthesis is controlled by LH and takes place in mitochondria?", options: ["Side-chain cleavage of cholesterol", "Storage of cholesterol in lipid droplets", "Release by exocytosis", "Binding to androgen-binding protein"], answer: 0, why: "دخول الكوليسترول إلى المتقدرة وقص سلسلته أول خطوة وأبطؤها، والهرمون اللوتيني ينشطها." },
        { q: "A 6-year-old boy has early puberty and a testicular mass with Reinke crystals. The tumor arises from:", options: ["Sertoli cells", "Leydig cells", "Spermatogonia", "Rete testis"], answer: 1, why: "بلورات رينكه خاصة بخلايا لايديغ، وورمها يفرز التستوستيرون فيسبب البلوغ المبكر." },
        { q: "Why do Leydig cells have no secretory granules?", options: ["They do not secrete", "They store hormone in the nucleus", "Testosterone is lipid soluble and leaves as soon as it is made", "They secrete only at night"], answer: 2, why: "الهرمون الستيرويدي يعبر الغشاء بنفسه، فلا يُخزَّن في حبيبات." }
      ]
    },
    {
      id: "t12",
      pages: [28, 29, 30, 31],
      term: "Intratesticular ducts: tubuli recti, rete testis, efferent ducts",
      title: "القنوات داخل الخصية: من المصنع إلى الباب",
      summary: "ثلاث محطات قصيرة تنقل النطف إلى البربخ. النطف لا تسبح بعد، فالسائل والأهداب والعضلة هي التي تحملها.",
      words: [
        { en: "Tubuli recti", mean: "كلمتان لاتينيتان: أنابيب، ومستقيمة." },
        { en: "Rete", mean: "كلمة لاتينية معناها شبكة." },
        { en: "Efferent", mean: "من جزأين لاتينيين: خارج، ويحمل. أي القناة التي تحمل إلى الخارج." }
      ],
      facts: [
        {
          en: "Lined by Sertoli cells that change to simple cuboidal epithelial cells at its second half near rete testis",
          ar: "الأنابيب المستقيمة تبطنها في البداية خلايا سيرتولي، ثم تتحول في نصفها الثاني قرب شبكة الخصية إلى ظهارة مكعبة بسيطة.",
          why: "هذه نقطة التحول من التصنيع إلى النقل: تختفي الخلايا المنوية أولاً وتبقى سيرتولي وحدها، ثم تختفي سيرتولي أيضاً.",
          trick: "المصنع يغلق قسماً بعد قسم.",
          page: 29
        },
        {
          en: "Branched network of channels lined with simple cuboidal epithelium",
          ar: "شبكة الخصية قنوات متفرعة متصلة، تبطنها ظهارة مكعبة بسيطة.",
          why: "مئات الأنابيب تصب هنا، وتخرج منها قنوات قليلة. الشبكة تجمع السائل وتوزعه، ومكانها كتلة النسيج الضام في خلف الخصية.",
          trick: "شبكة طرق تجمع كل الشوارع قبل البوابة.",
          page: 30
        },
        {
          en: "Tubules with nonciliated cuboidal cells alternating with region of ciliated columnar cells giving a scalloped look to epithelium",
          ar: "في القنوات الصادرة تتناوب خلايا مكعبة بلا أهداب مع خلايا عمودية مهدبة، فيبدو سطح الظهارة متموجاً.",
          why: "التموج من اختلاف الطول: العمودية عالية والمكعبة قصيرة. والاختلاف له سبب: العالية تدفع بأهدابها، والقصيرة تمتص السائل.",
          exam: "تجويف متموج مع أهداب يعني قناة صادرة. تجويف أملس منتظم مع زوائد طويلة يعني البربخ.",
          trick: "سن المشط: طويل يدفع، وقصير يشرب.",
          page: 31
        },
        {
          en: "Nonciliated cells absorb fluids secreted by seminiferous tubule cells by endocytosis Beating of cilia helps sperm movement",
          ar: "الخلايا غير المهدبة تمتص بالابتلاع السائل الذي أفرزته الأنابيب المنوية، وضربات الأهداب تساعد على حركة النطف.",
          why: "السائل كان مفيداً لحمل النطف من الأنبوب، وصار الآن زائداً. امتصاص أغلبه يركّز النطف قبل البربخ.",
          clinical: "إذا انسدت هذه القنوات أو لم تمتص السائل رجع الضغط إلى الأنابيب المنوية فتوسعت وضمرت ظهارتها.",
          trick: "السائل حمّال: يوصل النطف ثم يُصرف.",
          page: 31
        }
      ],
      quiz: [
        { q: "The scalloped lumen of the efferent ducts is due to:", options: ["Alternating tall ciliated and short nonciliated cells", "Folds of smooth muscle", "Stereocilia of equal length", "Stratified epithelium"], answer: 0, why: "اختلاف الارتفاع بين المهدبة العالية وغير المهدبة القصيرة هو الذي يصنع التموج." },
        { q: "What moves sperm through the efferent ducts?", options: ["Their own swimming", "Skeletal muscle", "Stereocilia", "Cilia, fluid and smooth muscle"], answer: 3, why: "النطف لم تكتسب الحركة بعد، فتحملها الأهداب والسائل وانقباض العضلة الملساء." }
      ]
    },
    {
      id: "t13",
      pages: [34],
      term: "Ductus epididymis",
      title: "البربخ: مدرسة السباحة والمخزن",
      summary: "أنبوب واحد طوله أمتار مطوي خلف الخصية. تدخله النطف عاجزة وتخرج قادرة على الحركة، ثم تنتظر في ذيله.",
      words: [
        { en: "Epididymis", mean: "من جزأين يونانيين: فوق، والخصية. العضو الراكب على الخصية." },
        { en: "Stereocilia", mean: "الجزء الأول يوناني معناه صلب. زغيبات طويلة ثابتة للامتصاص، وليست أهداباً متحركة رغم الاسم." },
        { en: "Capacitation", mean: "من كلمة معناها القدرة. آخر تغيير يجعل النطفة قادرة على الإخصاب، ويحدث في جسم الأنثى." }
      ],
      facts: [
        {
          en: "Highly coiled tube 4-6 m long",
          ar: "البربخ أنبوب شديد الالتفاف طوله من 4 إلى 6 أمتار.",
          why: "النضج يحتاج وقتاً. طول الأنبوب يجعل الرحلة تستمر أياماً، وخلالها يتغير غشاء النطفة وتكتسب الحركة.",
          clinical: "نطفة مأخوذة من الخصية مباشرة لا تسبح ولا تخترق البويضة وحدها، لذلك تُحقن داخل البويضة في أطفال الأنابيب.",
          trick: "طريق طويل عمداً، حتى يتعلموا السباحة.",
          page: 34
        },
        {
          en: "Pseudostratified columnar epithelium with stereocilia",
          ar: "ظهارته عمودية مطبقة كاذبة عليها زوائد ساكنة.",
          why: "الزوائد الساكنة تكبّر مساحة السطح، والخلية الرئيسية تحتاج ذلك لتمتص السائل وتفرز موادها.",
          confuse: "الاسم يخدع: الأهداب الحقيقية تتحرك وتدفع، أما هذه فزغيبات طويلة لا تتحرك وتمتص. الذي يدفع النطف في البربخ هو العضلة.",
          trick: "أهداب بالاسم، إسفنج بالفعل.",
          page: 34
        },
        {
          en: "Secretions preserve sperm capacitation",
          ar: "تقول الصفحة إن إفرازات البربخ تحفظ قدرة النطف على الإخصاب.",
          confuse: "البربخ مكان النضج واكتساب الحركة. أما التمكين الأخير فيحدث في الجهاز التناسلي الأنثوي. وإفرازات البربخ تؤخر هذا التمكين حتى لا يحدث قبل وقته.",
          why: "التمكين يجعل النطفة نشيطة جداً وقصيرة العمر. لو حدث في البربخ لماتت قبل أن تصل.",
          trick: "ينضج عنده، ويتمكّن عندها.",
          page: 34
        },
        {
          en: "Smooth muscle contractions for peristalsis to move sperm through the tubule",
          ar: "انقباض العضلة الملساء بحركة دودية يدفع النطف عبر الأنبوب.",
          clinical: "إذا التهب البربخ، وفي الشباب يكون غالباً من عدوى منقولة جنسياً، قد يلتئم بندبة تسد الأنبوب، فلا تخرج النطف من تلك الجهة.",
          trick: "عصر أنبوب معجون الأسنان من أوله إلى آخره.",
          page: 34
        }
      ],
      quiz: [
        { q: "Stereocilia of the epididymis mainly serve to:", options: ["Beat and push sperm", "Increase surface for absorption and secretion", "Sense sound", "Form the blood-testis barrier"], answer: 1, why: "هي زغيبات طويلة ثابتة تكبّر السطح للامتصاص، والدفع من عمل العضلة الملساء." },
        { q: "Where does final capacitation of sperm take place?", options: ["Seminiferous tubule", "Rete testis", "Prostate", "Female reproductive tract"], answer: 3, why: "البربخ يعطي النضج والحركة، والتمكين الأخير يحدث في الجهاز التناسلي الأنثوي." }
      ]
    },
    {
      id: "t14",
      pages: [36, 38],
      term: "Ductus deferens and ejaculatory duct",
      title: "القناة الناقلة والقناة الدافقة: عضلة قوية ثم لا عضلة",
      summary: "الناقلة أنبوب بعضلة سميكة من ثلاث طبقات لأنها تقذف النطف مسافة طويلة في ثوانٍ. الدافقة قصيرة ومدفونة في البروستات، فلا تحتاج عضلة.",
      words: [
        { en: "Deferens", mean: "من جزأين لاتينيين: بعيداً، ويحمل. أي التي تحمل بعيداً." },
        { en: "Ampulla", mean: "كلمة لاتينية معناها قارورة. الجزء المنتفخ في آخر القناة." }
      ],
      facts: [
        {
          en: "Narrow folded lumen with thick smooth muscle layer",
          ar: "تجويفها ضيق ومطوي، وطبقة العضلة الملساء فيها سميكة.",
          why: "عند القذف يجب أن تنتقل النطف من ذيل البربخ إلى الإحليل خلال ثوانٍ. تجويف ضيق وعضلة سميكة يعطيان ضغطاً عالياً. والجهاز العصبي الودي هو الذي يأمر بالانقباض.",
          clinical: "بسبب سماكة الجدار تُحس القناة باليد في الصفن كحبل صلب. وعند قطعها لمنع الحمل يبقى الهرمون والقذف، وتغيب النطف وحدها.",
          trick: "خرطوم ضيق وجدار قوي: ضغط عالٍ.",
          page: 36
        },
        {
          en: "Smooth muscle layer has inner longitudinal, middle circular and outer longitudinal layers",
          ar: "العضلة ثلاث طبقات: طولية داخلية، ودائرية وسطى، وطولية خارجية.",
          why: "الطولية تقصّر الأنبوب والدائرية تضيّقه، وعملهما معاً يصنع موجة دفع قوية.",
          exam: "ثلاث طبقات بترتيب: طولية، ثم دائرية، ثم طولية. هذه علامة القناة الناقلة. البربخ فيه طبقة دائرية رقيقة.",
          trick: "الدائرية محشوة بين طوليتين كالشطيرة.",
          page: 36
        },
        {
          en: "Epithelium is pseudostratified columnar with stereocilia but principal cells are shorter",
          ar: "ظهارتها عمودية مطبقة كاذبة بزوائد ساكنة، لكن خلاياها الرئيسية أقصر.",
          why: "الظهارة تشبه البربخ لأن الأنبوبين متصلان ومن أصل جنيني واحد. وهي أقصر لأن الامتصاص صار أقل والنقل صار هو المهمة.",
          trick: "بنت البربخ، أقصر منه وأقوى عضلاً.",
          page: 36
        },
        {
          en: "Ejaculatory duct has no smooth muscle cells in its wall",
          ar: "القناة الدافقة ليس في جدارها عضلة ملساء.",
          why: "هي قصيرة وتمر داخل البروستات. نسيج البروستات حولها فيه عضلة تنقبض وقت القذف فتعصرها من الخارج.",
          trick: "تركب سيارة البروستات، فلا تحتاج محركاً.",
          page: 38
        }
      ],
      quiz: [
        { q: "Why is the muscle of the ductus deferens much thicker than that of the epididymis?", options: ["It stores urine", "It absorbs more fluid", "It must move sperm a long way within seconds", "It produces testosterone"], answer: 2, why: "النقل السريع وقت القذف يحتاج ضغطاً عالياً، والبربخ ينقل ببطء على مدى أيام." },
        { q: "After vasectomy, which finding is expected?", options: ["Nearly normal semen volume without sperm", "Low testosterone", "No ejaculate at all", "Loss of libido"], answer: 0, why: "أغلب حجم السائل من الحويصلتين والبروستات، والهرمون يخرج عبر الدم، فلا يغيب إلا النطف." }
      ]
    },
    {
      id: "t15",
      pages: [39],
      term: "Spermatic cord",
      title: "الحبل المنوي: حبل حياة ومبرّد",
      summary: "كل ما يدخل الخصية أو يخرج منها يمر في حبل واحد. ترتيب الأوردة حول الشريان يبرّد الدم الداخل، والعضلة حوله ترفع الخصية وتنزلها.",
      words: [
        { en: "Pampiniform", mean: "من جزأين لاتينيين: محلاق العنب، وشكل. ضفيرة أوردة تلتف كمحاليق العنب." },
        { en: "Cremaster", mean: "من كلمة يونانية معناها يعلّق. العضلة التي تعلّق الخصية." }
      ],
      facts: [
        {
          en: "Testicular artery • Pampiniform (venous) plexus • Nerves • Ductus deferens • Surrounded by skeletal muscle, the cremaster muscle",
          ar: "في الحبل المنوي: الشريان الخصوي، والضفيرة الوريدية المحلاقية، وأعصاب، والقناة الناقلة، وتحيط بها عضلة هيكلية هي العضلة المشمّرة.",
          why: "تكوين النطف يحتاج حرارة أقل من حرارة الجسم بدرجتين إلى أربع. الأوردة الباردة العائدة تلتف حول الشريان الحار النازل فتأخذ حرارته قبل أن يصل. وفي البرد تنقبض العضلة المشمّرة فتقرّب الخصية من الجسم.",
          clinical: "إذا توسعت أوردة الضفيرة حدثت دوالي الخصية: كتلة كأنها كيس ديدان، وأغلبها في اليسار، لأن الوريد الأيسر يصب في الوريد الكلوي بزاوية قائمة وضغط أعلى. الحرارة ترتفع وقد يقل عدد النطف.",
          confuse: "العضلة المشمّرة هيكلية مع أننا لا نحركها بإرادتنا عادة. لمس باطن الفخذ يرفع الخصية، وغياب هذا المنعكس يقوي الشك بالتواء الخصية.",
          trick: "مكيّف: أنبوب بارد ملفوف حول أنبوب حار.",
          page: 39
        }
      ],
      quiz: [
        { q: "Why is a varicocele usually on the left side?", options: ["The left testis is larger", "The left testicular vein drains into the renal vein at a right angle", "The left artery is longer", "The left side has no cremaster muscle"], answer: 1, why: "الوريد الأيسر يصب في الوريد الكلوي بزاوية قائمة وضغط أعلى، أما الأيمن فيصب في الأجوف السفلي بميل." },
        { q: "Boy with sudden testicular pain and absent cremasteric reflex. What is the danger?", options: ["Fluid in the tunica vaginalis", "Prostate infection", "Loss of blood supply through the twisted cord", "Early puberty"], answer: 2, why: "التواء الحبل يقطع الشريان والأوردة معاً، والخصية قد تموت خلال ساعات." }
      ]
    },
    {
      id: "t16",
      pages: [40, 41, 42],
      term: "Seminal vesicles",
      title: "الحويصلتان المنويتان: الوقود وأكثر الحجم",
      summary: "ليستا مخزناً للنطف رغم الاسم. تصنعان سائلاً لزجاً مصفراً غنياً بالفركتوز يشكل أغلب حجم السائل المنوي.",
      words: [
        { en: "Lipochrome", mean: "من جزأين يونانيين: دهن، ولون. صبغة دهنية صفراء." },
        { en: "Viscous", mean: "من كلمة لاتينية معناها دبق. أي لزج." }
      ],
      facts: [
        {
          en: "Viscous yellowish fructose-rich secretion making up 70% of ejaculate volume",
          ar: "إفرازها لزج مصفر غني بالفركتوز، ويشكل 70 بالمئة من حجم القذف.",
          why: "النطفة رمت سيتوبلازمها ومخزونها لتخف، فلا وقود معها. الفركتوز يعطيها الطاقة للحركة بعد القذف.",
          clinical: "سائل منوي حجمه قليل وبلا نطف وبلا فركتوز: الانسداد في القناة الدافقة، أو الحويصلتان غائبتان خلقياً. وإذا وُجد الفركتوز وغابت النطف فالمشكلة قبل الحويصلة.",
          exam: "70 بالمئة من الحويصلتين لا من الخصية. لذلك لا يقل الحجم كثيراً بعد قطع القناة الناقلة.",
          trick: "محطة وقود على الطريق، وليست موقف سيارات.",
          page: 42
        },
        {
          en: "Folded epithelium with pseudostratified columnar epithelium",
          ar: "ظهارتها مطوية، وهي عمودية مطبقة كاذبة.",
          why: "الطيات تكبّر سطح الإفراز وتسمح بالتمدد حين تمتلئ. والخلايا فيها شبكة خشنة وكولجي وحبيبات كثيرة لأنها تصنع بروتينات للتصدير.",
          trick: "ستارة مطوية: سطح كبير في مكان صغير.",
          page: 41
        },
        {
          en: "Pale yelloish color is due to lipochrome released by the seminal vesicle",
          ar: "اللون الأصفر الباهت سببه صبغة الليبوكروم التي تطلقها الحويصلة المنوية.",
          trick: "الأصفر من الحويصلة، والأبيض من البروستات.",
          page: 42
        }
      ],
      quiz: [
        { q: "Semen with no sperm AND no fructose suggests a problem at the:", options: ["Ejaculatory duct or seminal vesicles", "Seminiferous tubules", "Epididymis", "Bulbourethral glands"], answer: 0, why: "الفركتوز يأتي من الحويصلتين، وغيابه مع النطف يعني انسداداً بعد التقائهما أو غيابهما." },
        { q: "What is the main function of the seminal vesicles?", options: ["Storing sperm", "Producing testosterone", "Lubricating the urethra before ejaculation", "Producing fructose-rich fluid"], answer: 3, why: "رغم الاسم لا تخزن النطف، بل تصنع أغلب السائل ومعه الفركتوز." }
      ]
    },
    {
      id: "t17",
      pages: [44, 45],
      term: "Prostate gland",
      title: "البروستات: ثلاث طبقات تفسر مرضين",
      summary: "غدد مرتبة في ثلاث دوائر حول الإحليل. الداخلية إذا كبرت خنقت البول مبكراً، والخارجية يبدأ فيها أغلب السرطان ويتأخر عرضه.",
      words: [
        { en: "Tubuloacinar", mean: "من جزأين لاتينيين: أنيبيب، وحبة عنب. غدة فيها أنابيب تنتهي بعنبات." },
        { en: "Corpora amylacea", mean: "كلمتان لاتينيتان: أجسام، وشبيهة بالنشا. كتل مدورة طبقات فوق طبقات." },
        { en: "Hypertrophy", mean: "من جزأين يونانيين: فوق، وتغذية. كبر حجم الخلايا، أما زيادة عددها فلها اسم آخر." }
      ],
      facts: [
        {
          en: "Gland arranged in three separate concentric layers *mucosal gland *submucosal gland *main gland",
          ar: "الغدد مرتبة في ثلاث طبقات متحدة المركز: مخاطية، ثم تحت مخاطية، ثم رئيسية.",
          why: "الطبقة الداخلية تلاصق الإحليل، فأي زيادة فيها تضغطه فوراً. والرئيسية بعيدة عنه، فتكبر دون عرض مبكر.",
          clinical: "رجل عمره 65 سنة بوله ضعيف ويستيقظ ليلاً للتبول: الغالب تضخم حميد حول الإحليل. أما السرطان فيبدأ غالباً في الجزء الخارجي، ويُكشف بالفحص بالإصبع وبتحليل المستضد البروستاتي قبل أن يسد البول.",
          trick: "الداخل يخنق، والخارج يختبئ.",
          page: 44
        },
        {
          en: "Secretions is a serous white fluid include amylase, proteases, acid phosphatase and lipids",
          ar: "إفرازها سائل مصلي أبيض فيه أميلاز وبروتيازات وفوسفاتاز حامضي ودهون.",
          why: "السائل المنوي يتخثر بعد القذف فيبقى في مكانه، ثم تهضم بروتيازات البروستات الخثرة خلال دقائق فتتحرر النطف. أشهر هذه البروتيازات هو المستضد البروستاتي النوعي الذي يُقاس في الدم.",
          trick: "الحويصلة تُلصق، والبروستات تفك.",
          page: 45
        },
        {
          en: "Prostatic concretions (Corpora Amylacea) found in gland lumens increase with age, function unknown",
          ar: "الحصيات البروستاتية توجد في تجاويف الغدد وتزداد مع العمر، ووظيفتها غير معروفة.",
          exam: "في الشريحة: غدد فيها كتل وردية مدورة بطبقات كالبصلة، فالعضو هو البروستات. لا توجد في الحويصلة المنوية.",
          trick: "بصلات وردية: بصمة البروستات.",
          page: 45
        },
        {
          en: "Past age 40 glands hypertrophy which can lead to urethral blockage or cancer",
          ar: "بعد سن الأربعين تكبر الغدد، وتقول الصفحة إن ذلك قد يسد الإحليل أو يؤدي إلى سرطان.",
          confuse: "الكبر الحميد زيادة في عدد الخلايا، ولا يتحول إلى سرطان. السرطان مرض منفصل يزيد مع العمر أيضاً، وقد يجتمع الاثنان في رجل واحد.",
          why: "التستوستيرون يتحول داخل البروستات إلى صورة أقوى منه، وهي التي تدفع الغدد إلى النمو.",
          clinical: "لهذا يعالج نوعان من الدواء المشكلة: دواء يمنع هذا التحول فتصغر الغدة ببطء، ودواء يرخي العضلة الملساء فيتحسن البول خلال أيام.",
          trick: "دواء يصغّر الغدة، ودواء يفتح الطريق.",
          page: 45
        }
      ],
      quiz: [
        { q: "Why does benign enlargement obstruct urine earlier than most cancers do?", options: ["It produces more fluid", "It grows in the glands around the urethra", "It spreads to the bladder", "It blocks the ejaculatory duct first"], answer: 1, why: "التضخم الحميد في الطبقات المحيطة بالإحليل، وأغلب السرطان يبدأ في الجزء الخارجي البعيد عنه." },
        { q: "Round, layered pink bodies in gland lumens identify the:", options: ["Seminal vesicle", "Epididymis", "Bulbourethral gland", "Prostate"], answer: 3, why: "هذه هي الحصيات البروستاتية، وتزداد مع العمر." }
      ]
    },
    {
      id: "t18",
      pages: [49],
      term: "Bulbourethral (Cowper's) glands",
      title: "غدتا كوبر: تجهيز الطريق قبل المرور",
      summary: "إفراز مخاطي صافٍ يخرج قبل القذف، يزلّق الإحليل وينظفه من أثر البول الحامضي.",
      words: [
        { en: "Bulbourethral", mean: "من جزأين: بصلة القضيب، والإحليل. وصف لمكان الغدة." }
      ],
      facts: [
        {
          en: "Secretion is clear mucous released during sexual arousal for lubrication",
          ar: "إفرازها مخاط صافٍ يخرج عند الإثارة الجنسية للتزليق.",
          why: "الإحليل ممر مشترك للبول والنطف، وبقايا البول حامضية تضر النطف. المخاط القلوي يعادلها ويغطي الجدار قبل مرور النطف.",
          clinical: "هذا الإفراز قد يحمل نطفاً، ولذلك لا يُعتمد على العزل وحده لمنع الحمل.",
          trick: "عامل النظافة يمر قبل الموكب.",
          page: 49
        },
        {
          en: "Its fibroelastic capsule contains smooth muscle cells as well as skeletal muscle fibers derived from urogenital diaphragm",
          ar: "محفظتها ليفية مرنة، وفيها خلايا عضلية ملساء وألياف عضلة هيكلية من الحجاب البولي التناسلي.",
          why: "الغدة جالسة داخل طبقة عضلة قاع الحوض، فأخذت محفظتها منها أليافاً هيكلية تعصرها.",
          trick: "سكنت في العضلة فلبست منها.",
          page: 49
        }
      ],
      quiz: [
        { q: "What is the role of the bulbourethral secretion?", options: ["Fuel for sperm", "Liquefying semen", "Lubrication before ejaculation", "Producing the yellow color"], answer: 2, why: "المخاط الصافي يخرج عند الإثارة قبل القذف ويزلّق الإحليل. الوقود من الحويصلتين والتسييل من البروستات." },
        { q: "Order of contributions along the way out:", options: ["Bulbourethral mucus first, then sperm with prostatic and seminal vesicle fluid", "Prostate, seminal vesicle, bulbourethral", "Seminal vesicle fluid long before arousal", "All glands secrete only after ejaculation"], answer: 0, why: "غدتا كوبر تفرزان عند الإثارة أولاً، ثم تأتي النطف مع سائل البروستات والحويصلتين عند القذف." }
      ]
    },
    {
      id: "t19",
      pages: [50, 51],
      term: "Penis: erectile bodies and the mechanism of erection",
      title: "القضيب: كيف يصير الدم صلابة؟",
      summary: "ثلاث أسطوانات إسفنجية داخل غلاف لا يتمدد. ترتخي العضلة فيندفع الدم، ثم ينضغط طريق خروجه، فيُحبس الدم وتأتي الصلابة.",
      words: [
        { en: "Corpora cavernosa", mean: "كلمتان لاتينيتان: أجسام، وكهفية. مليئة بفراغات كالكهوف." },
        { en: "Corpus spongiosum", mean: "كلمتان لاتينيتان: جسم، وإسفنجي. يحيط بالإحليل." },
        { en: "Helical", mean: "من كلمة يونانية معناها لولب. شريان ملتف كالزنبرك، يستقيم عند الانتصاب." }
      ],
      facts: [
        {
          en: "2 corpora cavernosa are dorsal - – 1 corpus spongiosum is ventral and surrounds urethra",
          ar: "الجسمان الكهفيان في الجهة الظهرية، والجسم الإسفنجي واحد في الجهة البطنية ويحيط بالإحليل.",
          why: "الكهفيان للصلابة. والإسفنجي وظيفته أن يبقي الإحليل مفتوحاً، ولذلك فيه ألياف مرنة أكثر وعضلة أقل، كما في الصفحة 51، فلا يتصلب مثلهما ولا يخنق الممر.",
          trick: "اثنان للصلابة، وواحد يحرس الإحليل.",
          page: 50
        },
        {
          en: "The main source of blood during erection that flow into spaces are from helical arteries",
          ar: "المصدر الرئيسي للدم الداخل إلى الفراغات وقت الانتصاب هو الشرايين الحلزونية.",
          steps: ["إشارة عصبية نظيرة ودية تصل إلى الجسم الكهفي.", "الأعصاب والبطانة تطلق أكسيد النيتريك.", "يرتفع الرسول الداخلي في العضلة الملساء فترتخي.", "تتوسع الشرايين الحلزونية وتستقيم، فيندفع الدم إلى الفراغات.", "تنتفخ الفراغات وتضغط الأوردة على الغلاف الليفي، فيقل خروج الدم."],
          clinical: "السكري وتصلب الشرايين يضران البطانة والأعصاب، فيقل أكسيد النيتريك ويضعف الانتصاب، وقد يكون هذا أول إنذار لمرض شرايين القلب. دواء السيلدينافيل يمنع هدم الرسول الداخلي، ولا يُعطى مع النترات لأن الاثنين معاً يهبطان الضغط بشكل خطير.",
          trick: "ارتخاء، ثم امتلاء، ثم حبس.",
          page: 51
        },
        {
          en: "Blood flows into venous spaces during erection and smooth muscle contraction slows outflow of blood",
          ar: "الدم يدخل الفراغات الوريدية وقت الانتصاب، وتقول الصفحة إن انقباض العضلة الملساء يبطئ خروجه.",
          confuse: "العضلة الملساء داخل الجسم الكهفي ترتخي وقت الانتصاب، وانقباضها هو الذي ينهيه. بطء الخروج سببه انضغاط الأوردة تحت الغلاف الليفي الذي لا يتمدد.",
          exam: "إن جاء السؤال بنص الملف فاختر جملته. وإن سأل عن الآلية فالارتخاء هو البداية.",
          trick: "ارتخاء العضلة يرفع، وانقباضها يُنهي.",
          page: 51
        }
      ],
      quiz: [
        { q: "Which event STARTS an erection?", options: ["Contraction of cavernous smooth muscle", "Nitric oxide release and smooth muscle relaxation", "Sympathetic discharge", "Contraction of the cremaster"], answer: 1, why: "أكسيد النيتريك يرخي العضلة الملساء فتتوسع الشرايين الحلزونية ويدخل الدم." },
        { q: "Why does the corpus spongiosum stay softer than the corpora cavernosa?", options: ["It has no blood supply", "It is made of cartilage", "It has more elastic fibers and keeps the urethra open", "It lies outside the skin"], answer: 2, why: "أليافه المرنة أكثر وعضلته أقل، فيبقى الإحليل مفتوحاً لمرور السائل." },
        { q: "A man taking nitrates for angina asks for sildenafil. The danger is:", options: ["Severe fall in blood pressure", "High blood sugar", "Kidney stones", "Low sperm count"], answer: 0, why: "الاثنان يزيدان الرسول الداخلي نفسه في عضلة الأوعية، فتتوسع كثيراً ويهبط الضغط." }
      ]
    },
    {
      id: "t20",
      pages: [54],
      term: "Male urethra: epithelium changes along the way",
      title: "الإحليل الذكري: لماذا تتبدل ظهارته؟",
      summary: "ثلاثة أجزاء، ولكل جزء ظهارة تناسب ما يلمسه: بول وتمدد في الأعلى، ثم إفراز في الوسط، ثم احتكاك عند الفتحة.",
      words: [
        { en: "Navicular fossa", mean: "كلمتان لاتينيتان: قارب صغير، وحفرة. التوسع الأخير قبل الفتحة." },
        { en: "Squamous", mean: "من كلمة لاتينية معناها حرشفة السمك. خلايا مسطحة." }
      ],
      facts: [
        {
          en: "Prostatic urethra 3- 4 cm long located in prostate, and is lined by transitional epithelium",
          ar: "الإحليل البروستاتي طوله من 3 إلى 4 سنتيمترات داخل البروستات، وتبطنه ظهارة انتقالية.",
          why: "هو امتداد للمثانة مباشرة، فأخذ ظهارتها التي تتحمل البول المركز وتتمدد.",
          clinical: "هذا الجزء هو الذي يضيق عند تضخم البروستات.",
          trick: "جار المثانة يلبس ثوبها.",
          page: 54
        },
        {
          en: "Membranous urethra 1-2 cm long, it is pass through urogenital diaphragm, is lined by stratified columnar with patches of Pseudostratified columnar epithelium",
          ar: "الإحليل الغشائي طوله من 1 إلى 2 سنتيمتر، ويمر عبر الحجاب البولي التناسلي، وتبطنه ظهارة عمودية مطبقة مع بقع من العمودية المطبقة الكاذبة.",
          why: "هو الأقصر والأضيق والمثبت في العضلة، وحوله المصرة الخارجية الإرادية.",
          clinical: "لأنه مثبت لا يتحرك فهو أكثر جزء يتمزق في كسور الحوض. إذا ظهر دم عند فتحة الإحليل بعد حادث فلا تُدخل قثطاراً قبل تصوير الإحليل.",
          trick: "الأقصر والأضيق والأسهل تمزقاً.",
          page: 54
        },
        {
          en: "In the glans (the navicular fossa) it is lined by stratified squamous",
          ar: "في الحشفة، عند الحفرة الزورقية، تبطنه ظهارة حرشفية مطبقة.",
          why: "هنا يبدأ الاحتكاك بالخارج، والظهارة الحرشفية المطبقة هي التي تتحمل الاحتكاك في كل فتحات الجسم، مثل الفم والشرج.",
          trick: "عند كل باب إلى الخارج حراشف.",
          page: 54
        },
        {
          en: "Mucous glands of Littre found along urethra in lamina propria and subepithelial loose connective tissue",
          ar: "غدد ليتر المخاطية موجودة على طول الإحليل، في الصفيحة الخاصة والنسيج الضام الرخو تحت الظهارة.",
          why: "مخاطها يغطي الجدار ويحميه من البول.",
          clinical: "يمكن للجراثيم أن تختبئ فيها، وهذا من أسباب بقاء التهاب الإحليل السيلاني إن لم يُعالج جيداً.",
          trick: "ليتر من المخاط على طول الطريق.",
          page: 54
        }
      ],
      quiz: [
        { q: "Pelvic fracture with blood at the urethral meatus. Which part is most likely torn?", options: ["Prostatic", "Spongy", "Navicular fossa", "Membranous"], answer: 3, why: "الجزء الغشائي قصير ومثبت في الحجاب البولي التناسلي، فيتمزق حين يتحرك العظم." },
        { q: "Why is the end of the urethra lined by stratified squamous epithelium?", options: ["To absorb urine", "To resist friction near the outside", "To secrete mucus", "To stretch with bladder filling"], answer: 1, why: "الظهارة الحرشفية المطبقة تتحمل الاحتكاك قرب الفتحة الخارجية." }
      ]
    }
  ]
};
