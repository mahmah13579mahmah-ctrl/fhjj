/* لوحة الطالب — تعتمد على Store (store.js): الحساب والتقدّم والاختبارات المنشورة محفوظة في متصفح هذا الجهاز فقط (مرحلة تجريبية). */
(function () {
  "use strict";

  /* ---------------- الجلسة: لا دخول بلا حساب طالب ---------------- */
  const user = Store.session();
  if (!user) { location.replace("index.html#login"); return; }
  if (user.role !== "student") { location.replace("trainer.html"); return; }

  /* ---------------- محتوى المنصة (دروس وأسئلة نموذجية) ---------------- */
  const TRACKS = [{ id: "quant", name: "القسم الكمي" }, { id: "verbal", name: "القسم اللفظي" }];
  const TOPICS = [
    { id: "arith", track: "quant", name: "الحساب", test: "t2" },
    { id: "algebra", track: "quant", name: "الجبر", test: "t2" },
    { id: "geometry", track: "quant", name: "الهندسة", test: "t3" },
    { id: "ratio", track: "quant", name: "النسب والتناسب", test: "t4" },
    { id: "compare", track: "quant", name: "المقارنات", test: "t4" },
    { id: "stats", track: "quant", name: "الإحصاء", test: "t3" },
    { id: "analogy", track: "verbal", name: "التناظر اللفظي", test: "v2" },
    { id: "sentence", track: "verbal", name: "إكمال الجمل", test: "v2" },
    { id: "context", track: "verbal", name: "الخطأ السياقي", test: "v3" },
    { id: "odd", track: "verbal", name: "المفردة الشاذة", test: "v3" },
    { id: "reading", track: "verbal", name: "استيعاب المقروء", test: "v3" }
  ];

  const LESSONS = [
    { id: "fractions", topic: "arith", title: "العمليات على الكسور", tip: "لجمع كسرين أو طرحهما وحّد المقامات أولاً، ثم اجمع البسطين أو اطرحهما." },
    { id: "powers", topic: "arith", title: "الأعداد والقوى", tip: "عند ضرب قوتين لهما الأساس نفسه تُجمع الأسس: أ^م × أ^ن = أ^(م+ن)." },
    { id: "linear", topic: "algebra", title: "حل المعادلات الخطية", tip: "اعزل المتغيّر بإجراء العملية العكسية على الطرفين بالتساوي." },
    { id: "ineq", topic: "algebra", title: "المتباينات", tip: "عند الضرب أو القسمة على عدد سالب تنعكس إشارة المتباينة." },
    { id: "triangles", topic: "geometry", title: "الزوايا والمثلثات", tip: "مجموع الزوايا الداخلية للمثلث = 180°." },
    { id: "area", topic: "geometry", title: "المساحات والمحيطات", tip: "مساحة المستطيل = الطول × العرض، ومحيطه = 2 × (الطول + العرض)." },
    { id: "percent", topic: "ratio", title: "النسبة المئوية", tip: "النسبة المئوية من عدد = العدد × (النسبة ÷ 100)." },
    { id: "proportion", topic: "ratio", title: "التناسب", tip: "في التناسب أ/ب = ج/د يكون أ × د = ب × ج." },
    { id: "compare", topic: "compare", title: "أسلوب المقارنة بين كميتين", tip: "بسّط كل قيمة أولاً، ثم اختر: الأولى أكبر، أو الثانية أكبر، أو متساويتان، أو المعطيات غير كافية." },
    { id: "insufficient", topic: "compare", title: "حالات عدم كفاية المعطيات", tip: "إن تغيّر الحكم باختلاف القيم الممكنة للمتغيّر فالمعطيات غير كافية." },
    { id: "mean", topic: "stats", title: "المتوسط والوسيط", tip: "المتوسط = مجموع القيم ÷ عددها، والوسيط هو القيمة الوسطى بعد ترتيب القيم." },
    { id: "tables", topic: "stats", title: "قراءة الجداول والرسوم", tip: "اقرأ عناوين المحاور ووحدة القياس قبل استخراج أي قيمة." },
    { id: "an1", topic: "analogy", title: "فكرة التناظر اللفظي", tip: "حدّد العلاقة بين الكلمتين الأوليين في جملة قصيرة (مثل: أداة ووظيفتها)، ثم اختر الزوج الذي يحمل العلاقة نفسها وبالترتيب نفسه." },
    { id: "an2", topic: "analogy", title: "أنواع العلاقات الشائعة", tip: "من العلاقات المتكررة: الجزء والكل، والأداة والوظيفة، والمهنة ومكان العمل، والسبب والنتيجة، والتضاد." },
    { id: "sc1", topic: "sentence", title: "أدوات الربط ومعنى الجملة", tip: "اقرأ الجملة كاملة أولاً وانتبه إلى أدوات الربط مثل (لكن، بل، لأن، لذلك)؛ فهي تكشف اتجاه المعنى: تضادّ أم سببية." },
    { id: "sc2", topic: "sentence", title: "استبعاد الخيارات", tip: "جرّب كل خيار في الفراغ، واستبعد ما يخالف المعنى أو الصياغة السليمة، وإذا كان في الجملة فراغان فتأكد من صحة الخيار فيهما معاً." },
    { id: "cx1", topic: "context", title: "ما هو الخطأ السياقي؟", tip: "الخطأ السياقي كلمة صحيحة لغوياً لكنها لا تناسب معنى الجملة. اقرأ الجملة كاملة ثم ابحث عن الكلمة التي تعاكس المعنى العام." },
    { id: "cx2", topic: "context", title: "اختبار الكلمة البديلة", tip: "اسأل نفسك: هل يمكن استبدال الكلمة بكلمة أنسب للسياق؟ وانتبه للتضاد الخفي مثل (زاد/نقص) و(سهل/صعب)." },
    { id: "od1", topic: "odd", title: "البحث عن الصفة المشتركة", tip: "ابحث عن الصفة المشتركة بين ثلاث كلمات (النوع أو الوظيفة أو المجال)؛ فالكلمة التي لا تشاركها هي الشاذة." },
    { id: "od2", topic: "odd", title: "تعدد الصفات المشتركة", tip: "قد تشترك الكلمات في أكثر من صفة، فاختر الصفة التي تُخرج كلمة واحدة فقط من المجموعة." },
    { id: "rd1", topic: "reading", title: "خطة قراءة النص", tip: "اقرأ الأسئلة قبل النص لتعرف ما تبحث عنه، ثم اقرأ النص بتركيز وحدّد الفكرة الرئيسة لكل فقرة." },
    { id: "rd2", topic: "reading", title: "الفكرة الرئيسة والمعنى", tip: "في سؤال الفكرة الرئيسة اختر الخيار الذي يغطي النص كله لا تفصيلاً واحداً منه، وفي سؤال المعنى ارجع إلى الجملة المحددة في النص." }
  ];

    // يُدرج الإجابة الصحيحة في الموضع pos بين الخيارات الخاطئة، فتتنوّع مواضع الإجابات.
  function mkq(id, topic, text, correct, wrongs, pos, why) {
    const options = wrongs.slice(); options.splice(pos, 0, correct);
    return { id: id, topic: topic, text: text, options: options, answer: pos, why: why };
  }

const QUESTIONS = [
    { id: "q1", topic: "arith", text: "ما ناتج 3/4 + 1/8 ؟", options: ["5/8", "7/8", "1", "4/12"], answer: 1, why: "3/4 = 6/8، فالناتج 6/8 + 1/8 = 7/8." },
    { id: "q2", topic: "algebra", text: "إذا كان 2س + 5 = 17 فما قيمة س ؟", options: ["5", "7", "6", "11"], answer: 2, why: "2س = 12، ومنها س = 6." },
    { id: "q3", topic: "geometry", text: "مثلث قائم الزاوية طولا ضلعيه القائمين 6 و 8، فما طول وتره ؟", options: ["10", "12", "14", "48"], answer: 0, why: "الوتر² = 36 + 64 = 100، فالوتر = 10." },
    { id: "q4", topic: "ratio", text: "سعر سلعة 200 ريال ارتفع بنسبة 15%، فما سعرها الجديد ؟", options: ["215", "220", "250", "230"], answer: 3, why: "15% من 200 = 30، فالسعر الجديد = 230 ريالاً." },
    { id: "q5", topic: "compare", text: "القيمة الأولى: 25% من 80.  القيمة الثانية: 20% من 100.", options: ["القيمة الأولى أكبر", "القيمة الثانية أكبر", "القيمتان متساويتان", "المعطيات غير كافية"], answer: 2, why: "25% من 80 = 20، و 20% من 100 = 20، فهما متساويتان." },
    { id: "q6", topic: "stats", text: "ما المتوسط الحسابي للأعداد 4، 8، 6، 10، 7 ؟", options: ["6", "8", "35", "7"], answer: 3, why: "المجموع = 35، و 35 ÷ 5 = 7." },
    mkq("q7", "analogy", "قلم : كتابة", "مفتاح : فتح", ["ورقة : شجرة", "سيارة : طريق", "باب : نافذة"], 2, "العلاقة: أداة ووظيفتها؛ القلم للكتابة والمفتاح للفتح."),
    mkq("q8", "analogy", "طبيب : مستشفى", "معلم : مدرسة", ["سائق : سيارة", "كاتب : قلم", "بائع : ثمن"], 0, "العلاقة: مهنة ومكان عملها؛ الطبيب في المستشفى والمعلم في المدرسة."),
    mkq("q9", "sentence", "المجتهد لا يُضيّع وقته، بل ........ كل لحظة فيما ينفعه.", "يستثمر", ["يُهمل", "يتجاهل", "يُبدّد"], 1, "أداة الاستدراك (بل) تعاكس تضييع الوقت، والمعنى المناسب: يستثمر."),
    mkq("q10", "sentence", "كان الجو ........ فلم يخرج أحد من بيته، إذ اشتدّ البرد وهطل المطر بغزارة.", "عاصفاً", ["مشمساً", "معتدلاً", "هادئاً"], 3, "اشتداد البرد وغزارة المطر يناسبه وصف الجو بأنه عاصف."),
    mkq("q11", "context", "ما العبارة الخاطئة سياقياً في الجملة: «ارتفعت درجة الحرارة في الصيف فاضطر الناس إلى ارتداء المعاطف الثقيلة»؟", "المعاطف الثقيلة", ["ارتفعت", "الصيف", "اضطر"], 1, "ارتفاع الحرارة يستدعي ملابس خفيفة، فارتداء المعاطف الثقيلة يخالف السياق."),
    mkq("q12", "odd", "اختر الكلمة المختلفة عن البقية:", "الحمامة", ["الأسد", "النمر", "الذئب"], 3, "الأسد والنمر والذئب من الثدييات المفترسة، والحمامة طائر."),
    mkq("q13", "reading", "«القراءة غذاء العقل؛ فمن داوم عليها اتسعت مداركه وزاد رصيده من المفردات، وصار أقدر على التعبير عن أفكاره بوضوح.»  ما الفكرة الرئيسة للنص؟", "القراءة تنمّي العقل واللغة والتعبير", ["القراءة تضيّع الوقت", "المفردات لا فائدة منها", "التعبير لا يحتاج إلى قراءة"], 0, "النص كله يبيّن أثر المداومة على القراءة في العقل والمفردات والتعبير.")
  ];

  const TESTS = [
    { id: "full", track: "quant", title: "اختبار شامل قصير", desc: "سؤال من كل محور من محاور القسم الكمي.", qs: ["q1", "q2", "q3", "q4", "q5", "q6"] },
    { id: "t2", track: "quant", title: "تدريب الحساب والجبر", desc: "تدريب قصير على أساسيات الحساب والجبر.", qs: ["q1", "q2"] },
    { id: "t3", track: "quant", title: "تدريب الهندسة والإحصاء", desc: "تدريب قصير على الهندسة والإحصاء.", qs: ["q3", "q6"] },
    { id: "t4", track: "quant", title: "تدريب النسب والمقارنات", desc: "تدريب قصير على النسب والمقارنة بين كميتين.", qs: ["q4", "q5"] },
    { id: "vfull", track: "verbal", title: "اختبار لفظي شامل قصير", desc: "أسئلة من كل محاور القسم اللفظي.", qs: ["q7", "q8", "q9", "q10", "q11", "q12", "q13"] },
    { id: "v2", track: "verbal", title: "تدريب التناظر وإكمال الجمل", desc: "تدريب قصير على العلاقات بين الكلمات وإكمال الجمل.", qs: ["q7", "q8", "q9", "q10"] },
    { id: "v3", track: "verbal", title: "تدريب الخطأ والمفردة والاستيعاب", desc: "تدريب قصير على الخطأ السياقي والمفردة الشاذة والاستيعاب.", qs: ["q11", "q12", "q13"] }
  ];

  const RESOURCES = TOPICS.map((t) => ({ title: "ملخص " + t.name, kind: "ملف PDF" }));


  /* ---------------- الحالة (تقدّم هذا الطالب في Store) ---------------- */
  let state = Store.progress(user.id);
  let saveWarned = false;
  function save() {
    if (!Store.saveProgress(user.id, state) && !saveWarned) { saveWarned = true; toast("تعذّر الحفظ في هذا المتصفح؛ سيضيع تقدمك عند إغلاق الصفحة."); }
  }

  /* ---------------- اختبارات المدرّب المنشورة (من Store) ---------------- */
  function syncPublished() {
    for (let i = TESTS.length - 1; i >= 0; i--) if (TESTS[i].custom) TESTS.splice(i, 1);
    for (let i = QUESTIONS.length - 1; i >= 0; i--) if (QUESTIONS[i].custom) QUESTIONS.splice(i, 1);
    Store.publishedExams().forEach((e) => {
      const qs = e.qs.filter((q) => q && Array.isArray(q.options) && q.options.length > 1 && typeof q.answer === "number");
      if (!qs.length) return;
      qs.forEach((q) => QUESTIONS.push({ id: q.id, topic: q.topic, text: String(q.text), options: q.options.map(String), answer: q.answer, why: String(q.why || ""), custom: true }));
      TESTS.push({ id: e.id, title: String(e.title), desc: "اختبار أعدّه المدرّب" + (e.topics && e.topics.length ? " — " + e.topics.map(topicName).join("، ") : "") + ".", qs: qs.map((q) => q.id), custom: true });
    });
  }
  const whenText = (a) => {
    if (!a.ts) return a.when || "";
    const m = Math.floor((Date.now() - a.ts) / 60000);
    if (m < 2) return "الآن";
    if (m < 60) return "قبل " + m + " دقيقة";
    const h = Math.floor(m / 60);
    if (h < 24) return "قبل " + h + " ساعة";
    const d = Math.floor(h / 24);
    return d === 1 ? "أمس" : "قبل " + d + " أيام";
  };
  const attemptTitle = (a) => a.title || (testById(a.testId) || {}).title || "اختبار";

  /* ---------------- أدوات مساعدة ---------------- */
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const qCount = (n) => (n === 1 ? "سؤال واحد" : n === 2 ? "سؤالان" : n >= 3 && n <= 10 ? n + " أسئلة" : n + " سؤالاً");
  const topicName = (id) => (TOPICS.find((t) => t.id === id) || {}).name || "";
  const testById = (id) => TESTS.find((t) => t.id === id);
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
  const avgScore = () => {
    if (!state.attempts.length) return null;
    return Math.round(state.attempts.reduce((n, a) => n + pct(a.score, a.total), 0) / state.attempts.length);
  };
  const bestScore = () => (state.attempts.length ? Math.max.apply(null, state.attempts.map((a) => pct(a.score, a.total))) : null);
  const topicProgress = (tid) => {
    const ls = LESSONS.filter((l) => l.topic === tid);
    return { done: ls.filter((l) => state.done.includes(l.id)).length, total: ls.length };
  };

  const view = $("sdView");
  const titleEl = $("sdTitle");
  let toastTimer = null;
  function toast(msg) {
    const t = $("sdToast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 2800);
  }

  const bar = (value, label) =>
    '<div class="sd-bar" role="img" aria-label="' + esc(label) + '"><i style="width:' + Math.max(0, Math.min(100, value)) + '%"></i></div>';
  const empty = (msg) => '<p class="sd-empty">' + esc(msg) + "</p>";

  /* ---------------- الواجهات ---------------- */
  function vDashboard() {
    const done = state.done.length, total = LESSONS.length;
    const avg = avgScore(), best = bestScore();
    const next = LESSONS.find((l) => !state.done.includes(l.id));
    const last = state.attempts[0];
    const stat = (n, label) => '<div class="sd-stat"><b>' + n + "</b><span>" + label + "</span></div>";
    return {
      title: "الرئيسية",
      html:
        '<section class="sd-hero"><div><span class="section-kicker">مرحباً بك</span><h2>أهلاً، ' + esc(user.name) + "</h2>" +
        "<p>تابع دروسك واختباراتك ونتائجك من مكان واحد.</p>" +
        '<div class="sd-actions">' +
        (next ? '<a class="btn btn-main" href="#/lessons/' + next.id + '">تابع: ' + esc(next.title) + " ←</a>" : '<a class="btn btn-main" href="#/lessons">أحسنت! راجع الدروس ←</a>') +
        '<a class="btn btn-light" href="#/tests">ابدأ اختباراً</a></div></div></section>' +
        '<section class="sd-stats" aria-label="ملخص التقدم">' +
        stat(done + " من " + total, "دروس مكتملة") + stat(state.attempts.length, "اختبارات منجزة") +
        stat(avg === null ? "—" : avg + "%", "متوسط الدرجات") + stat(best === null ? "—" : best + "%", "أعلى درجة") + "</section>" +
        '<div class="sd-grid2">' +
        '<section class="sd-card"><h3>تقدمك في المحاور</h3>' +
        TRACKS.map((tr) => '<h4 class="sd-subhead">' + tr.name + '</h4><ul class="sd-topics">' + TOPICS.filter((t) => t.track === tr.id).map((t) => {
          const p = topicProgress(t.id);
          return '<li><a href="#/lessons?topic=' + t.id + '"><span>' + t.name + "</span><small>" + p.done + " من " + p.total + "</small></a>" + bar(pct(p.done, p.total), t.name + ": " + p.done + " من " + p.total) + "</li>";
        }).join("") + "</ul>").join("") + "</section>" +
        '<section class="sd-card"><h3>آخر نتيجة</h3>' +
        (last
          ? '<div class="sd-last"><b>' + pct(last.score, last.total) + '%</b><span>' + esc(attemptTitle(last)) + "<small>" + esc(whenText(last)) + " · " + last.score + " من " + last.total + "</small></span></div>"
          : empty("لا توجد نتائج بعد.")) +
        '<a class="sd-link" href="#/results">كل النتائج ←</a></section></div>'
    };
  }

  function vLessons(query) {
    const qp = new URLSearchParams(query || "");
    const topicF = TOPICS.some((t) => t.id === qp.get("topic")) ? qp.get("topic") : null;
    const trackF = topicF ? TOPICS.find((t) => t.id === topicF).track : (TRACKS.some((t) => t.id === qp.get("track")) ? qp.get("track") : null);
    const filter = topicF;
    const list = LESSONS.filter((l) => (!topicF || l.topic === topicF) && (!trackF || (TOPICS.find((t) => t.id === l.topic) || {}).track === trackF));
    const chip = (href, label, on) => '<a class="sd-chip' + (on ? " on" : "") + '" href="' + href + '"' + (on ? ' aria-current="true"' : "") + ">" + label + "</a>";
    return {
      title: "الدروس",
      html:
        '<div class="sd-pagehead"><h2>الدروس</h2><p>دروس القسمين الكمي واللفظي مرتبة حسب المحاور. (أمثلة تجريبية بلا فيديوهات بعد)</p></div>' +
        '<div class="sd-chips">' + chip("#/lessons", "الكل", !trackF) + TRACKS.map((t) => chip("#/lessons?track=" + t.id, t.name, trackF === t.id && !topicF)).join("") + "</div>" +
        (trackF ? '<div class="sd-chips sd-chips-sub">' + TOPICS.filter((t) => t.track === trackF).map((t) => chip("#/lessons?topic=" + t.id, t.name, topicF === t.id)).join("") + "</div>" : "") +
        '<ul class="sd-list">' +
        list.map((l) => {
          const done = state.done.includes(l.id);
          return '<li><a class="sd-row" href="#/lessons/' + l.id + '"><span class="sd-num" aria-hidden="true">' + (LESSONS.indexOf(l) + 1) + "</span><span class=\"sd-row-main\"><b>" + l.title + "</b><small>" + topicName(l.topic) + '</small></span><span class="sd-badge' + (done ? " ok" : "") + '">' + (done ? "مكتمل" : "لم يبدأ") + '</span><span aria-hidden="true">←</span></a></li>';
        }).join("") + "</ul>"
    };
  }

  function vLesson(id) {
    const i = LESSONS.findIndex((l) => l.id === id);
    if (i < 0) return vLessons();
    const l = LESSONS[i], done = state.done.includes(l.id);
    const prev = LESSONS[i - 1], nxt = LESSONS[i + 1], t = TOPICS.find((x) => x.id === l.topic);
    return {
      title: l.title,
      html:
        '<a class="sd-link" href="#/lessons">→ كل الدروس</a>' +
        '<div class="sd-pagehead"><span class="section-kicker">' + topicName(l.topic) + "</span><h2>" + l.title + "</h2></div>" +
        '<div class="sd-video" role="img" aria-label="مكان الفيديو"><span>▶</span><small>مكان فيديو الدرس — سيُضاف لاحقاً</small></div>' +
        '<section class="sd-card"><h3>خلاصة الدرس</h3><p class="sd-tip">' + esc(l.tip) + "</p></section>" +
        '<div class="sd-actions">' +
        '<button class="btn ' + (done ? "btn-light" : "btn-main") + '" type="button" data-action="toggle-lesson" data-id="' + l.id + '" aria-pressed="' + done + '">' + (done ? "✓ تم الإكمال (اضغط للتراجع)" : "تمّ إكمال الدرس") + "</button>" +
        '<a class="btn btn-light" href="#/tests/' + t.test + '">تدرّب على هذا المحور</a></div>' +
        '<div class="sd-pager">' + (prev ? '<a href="#/lessons/' + prev.id + '">→ ' + prev.title + "</a>" : "<span></span>") + (nxt ? '<a href="#/lessons/' + nxt.id + '">' + nxt.title + " ←</a>" : "<span></span>") + "</div>"
    };
  }

  function testCard(t) {
    const mine = state.attempts.find((x) => x.testId === t.id);
    return '<article class="sd-card sd-test"><h3>' + esc(t.title) + (t.custom ? ' <span class="sd-badge ok">من المدرّب</span>' : "") + "</h3><p>" + esc(t.desc) + "</p><small>" + qCount(t.qs.length) + (mine ? " · آخر نتيجة " + mine.score + " من " + mine.total : "") + '</small><a class="btn btn-main" href="#/tests/' + t.id + '">ابدأ الاختبار ←</a></article>';
  }
  function vTests() {
    const groups = TRACKS.map((tr) => ({ name: tr.name, list: TESTS.filter((t) => !t.custom && t.track === tr.id) }));
    const mine = TESTS.filter((t) => t.custom);
    if (mine.length) groups.unshift({ name: "اختبارات المدرّب", list: mine });
    return {
      title: "الاختبارات",
      html:
        '<div class="sd-pagehead"><h2>الاختبارات</h2><p>اختبارات تدريبية قصيرة من المدرّب ومن المنصة.</p></div>' +
        groups.map((g) => '<h3 class="sd-group">' + g.name + '</h3><div class="sd-cards">' + g.list.map(testCard).join("") + "</div>").join("")
    };
  }

  function vTest(id) {
    const t = testById(id);
    if (!t) return vTests();
    const qs = t.qs.map((q) => QUESTIONS.find((x) => x.id === q));
    return {
      title: t.title,
      html:
        '<a class="sd-link" href="#/tests">→ كل الاختبارات</a><div class="sd-pagehead"><h2>' + esc(t.title) + "</h2><p>أجب عن جميع الأسئلة ثم اضغط «تسليم».</p></div>" +
        '<form id="testForm" data-test="' + t.id + '" novalidate>' +
        qs.map((q, n) =>
          '<fieldset class="sd-q"><legend><span class="sd-num" aria-hidden="true">' + (n + 1) + "</span>" + esc(q.text) + "</legend>" +
          q.options.map((o, k) => '<label class="sd-opt"><input type="radio" name="' + q.id + '" value="' + k + '"><span>' + esc(o) + "</span></label>").join("") + "</fieldset>"
        ).join("") +
        '<button class="btn btn-main btn-large" type="submit">تسليم الاختبار ←</button></form><div id="testResult"></div>'
    };
  }

  function vResults() {
    const avg = avgScore(), best = bestScore();
    return {
      title: "النتائج",
      html:
        '<div class="sd-pagehead"><h2>النتائج</h2><p>سجل محاولاتك في الاختبارات.</p></div>' +
        '<section class="sd-stats three">' +
        '<div class="sd-stat"><b>' + state.attempts.length + "</b><span>محاولات</span></div>" +
        '<div class="sd-stat"><b>' + (avg === null ? "—" : avg + "%") + "</b><span>المتوسط</span></div>" +
        '<div class="sd-stat"><b>' + (best === null ? "—" : best + "%") + "</b><span>أعلى درجة</span></div></section>" +
        (state.attempts.length
          ? '<section class="sd-card"><h3>المحاولات</h3><ul class="sd-attempts">' +
            state.attempts.map((a) => {
              const p = pct(a.score, a.total);
              return "<li><span class=\"sd-att-title\">" + esc(attemptTitle(a)) + "<small>" + esc(whenText(a)) + "</small></span>" + bar(p, p + "%") + '<b>' + a.score + " من " + a.total + "</b></li>";
            }).join("") + "</ul></section>"
          : empty("لم تُجرِ أي اختبار بعد.")) +
        '<div class="sd-actions"><a class="btn btn-main" href="#/tests">ابدأ اختباراً جديداً ←</a></div>'
    };
  }

  function vResources() {
    return {
      title: "المصادر",
      html:
        '<div class="sd-pagehead"><h2>المصادر</h2><p>هنا ستظهر الملفات التي يرفعها المدرّب.</p></div><ul class="sd-list">' +
        RESOURCES.map((r) => '<li class="sd-row static"><span class="sd-num" aria-hidden="true">▥</span><span class="sd-row-main"><b>' + r.title + "</b><small>" + r.kind + '</small></span><button class="btn btn-light" type="button" data-action="toast" data-msg="الملفات غير متوفرة في النسخة التجريبية.">تحميل</button></li>').join("") + "</ul>"
    };
  }

  const CHIPS = ["اشرح لي المتباينات", "كيف أحسب النسبة المئوية؟", "كيف أحلّ التناظر اللفظي؟", "أعطني تمريناً على الهندسة"];
  function vAssistant() {
    return {
      title: "المساعد الذكي",
      html:
        '<div class="sd-pagehead"><h2>المساعد الذكي</h2><p>مساحة للأسئلة والشرح. المساعد غير مفعّل بعد في هذه النسخة.</p></div>' +
        '<section class="sd-card sd-chat"><div class="sd-msgs" id="chatMsgs" aria-live="polite"><div class="sd-msg bot">مرحباً! أنا واجهة المساعد التجريبية. اكتب سؤالاً لترى كيف ستبدو المحادثة.</div></div>' +
        '<div class="sd-chips">' + CHIPS.map((c) => '<button class="sd-chip" type="button" data-action="chat-chip" data-q="' + esc(c) + '">' + c + "</button>").join("") + "</div>" +
        '<form id="chatForm" class="sd-chatform"><label class="sr-only" for="chatInput">سؤالك</label><input id="chatInput" autocomplete="off" placeholder="اكتب سؤالك هنا" required><button class="btn btn-main" type="submit">إرسال</button></form></section>'
    };
  }

  function vProfile() {
    return {
      title: "حسابي",
      html:
        '<div class="sd-pagehead"><h2>حسابي</h2></div><section class="sd-card"><dl class="sd-dl">' +
        "<div><dt>الاسم</dt><dd>" + esc(user.name) + "</dd></div><div><dt>اسم المستخدم</dt><dd dir=\"ltr\">" + esc(user.username) + "</dd></div><div><dt>الإشراف</dt><dd>لجنة القدرات</dd></div></dl></section>" +
        '<div class="sd-actions"><button class="btn btn-light" type="button" data-action="reset">مسح تقدمي ونتائجي</button><button class="btn btn-main" type="button" data-action="logout">تسجيل الخروج</button></div>'
    };
  }

  /* ---------------- التوجيه ---------------- */
  function render() {
    syncPublished();
    const raw = location.hash.replace(/^#\/?/, "");
    const qi = raw.indexOf("?");
    const path = qi < 0 ? raw : raw.slice(0, qi);
    const query = qi < 0 ? "" : raw.slice(qi + 1);
    const parts = path.split("/").filter(Boolean);
    const section = parts[0] || "dashboard";
    let v;
    switch (section) {
      case "lessons": v = parts[1] ? vLesson(parts[1]) : vLessons(query); break;
      case "tests": v = parts[1] ? vTest(parts[1]) : vTests(); break;
      case "results": v = vResults(); break;
      case "resources": v = vResources(); break;
      case "assistant": v = vAssistant(); break;
      case "profile": v = vProfile(); break;
      default: v = vDashboard();
    }
    view.innerHTML = v.html;
    titleEl.textContent = v.title;
    document.title = v.title + " | لوحة الطالب | مدارس منارة الأنجال الأهلية";
    const active = ["lessons", "tests", "results", "resources", "assistant", "profile"].includes(section) ? section : "dashboard";
    document.querySelectorAll("#sdNav a").forEach((a) => {
      const on = a.dataset.route === active;
      a.classList.toggle("on", on);
      if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    setMenu(false);
    window.scrollTo(0, 0);
    view.focus({ preventScroll: true });
  }

  /* ---------------- التفاعلات ---------------- */
  function submitTest(form) {
    const t = testById(form.dataset.test);
    const qs = t.qs.map((q) => QUESTIONS.find((x) => x.id === q));
    const missing = qs.find((q) => !form.querySelector('input[name="' + q.id + '"]:checked'));
    if (missing) {
      toast("أجب عن جميع الأسئلة قبل التسليم.");
      const first = form.querySelector('input[name="' + missing.id + '"]');
      if (first) first.focus();
      return;
    }
    let score = 0;
    const byTopic = {};
    const review = qs.map((q, n) => {
      const picked = Number(form.querySelector('input[name="' + q.id + '"]:checked').value);
      const ok = picked === q.answer;
      if (ok) score++;
      const bt = byTopic[q.topic] || (byTopic[q.topic] = [0, 0]);
      bt[1]++; if (ok) bt[0]++;
      return '<li class="' + (ok ? "ok" : "bad") + '"><b>' + (n + 1) + ". " + esc(q.text) + "</b><span>" + (ok ? "✓ إجابة صحيحة" : "✗ إجابتك: " + esc(q.options[picked]) + " — الصحيحة: " + esc(q.options[q.answer])) + "</span><small>" + esc(q.why) + "</small></li>";
    }).join("");
    state.attempts.unshift({ testId: t.id, title: t.title, score: score, total: qs.length, ts: Date.now(), byTopic: byTopic });
    save();
    form.hidden = true;
    $("testResult").innerHTML =
      '<section class="sd-card sd-resultcard"><h3>نتيجتك: ' + score + " من " + qs.length + " (" + pct(score, qs.length) + '%)</h3><ol class="sd-review">' + review + "</ol>" +
      '<div class="sd-actions"><a class="btn btn-main" href="#/results">عرض النتائج ←</a><button class="btn btn-light" type="button" data-action="retry">إعادة المحاولة</button></div></section>';
    $("testResult").scrollIntoView({ block: "start" });
  }

  function chatSend(text) {
    const box = $("chatMsgs");
    if (!box) return;
    const u = document.createElement("div"); u.className = "sd-msg me"; u.textContent = text;
    const b = document.createElement("div"); b.className = "sd-msg bot";
    b.textContent = "المساعد الذكي غير مفعّل بعد في هذه النسخة التجريبية، وسيتم ربطه لاحقاً عبر الخادم. لم يُرسل سؤالك إلى أي جهة.";
    box.appendChild(u); box.appendChild(b);
    box.scrollTop = box.scrollHeight;
  }

  view.addEventListener("click", (e) => {
    const el = e.target.closest("[data-action]");
    if (!el) return;
    const a = el.dataset.action;
    if (a === "toast") toast(el.dataset.msg);
    else if (a === "toggle-lesson") {
      const id = el.dataset.id, i = state.done.indexOf(id);
      if (i < 0) { state.done.push(id); toast("تم تسجيل إكمال الدرس."); } else state.done.splice(i, 1);
      save(); render();
    } else if (a === "retry") render();
    else if (a === "chat-chip") chatSend(el.dataset.q);
    else if (a === "logout") { Store.logout(); location.href = "index.html"; }
    else if (a === "reset") {
      if (!window.confirm("مسح كل دروسك المكتملة ونتائجك؟ لا يمكن التراجع.")) return;
      state = { done: [], attempts: [], last: 0 }; save(); toast("تم مسح تقدمك."); render();
    }
  });
  view.addEventListener("submit", (e) => {
    e.preventDefault();
    if (e.target.id === "testForm") submitTest(e.target);
    else if (e.target.id === "chatForm") {
      const input = $("chatInput"), v = input.value.trim();
      if (v) { chatSend(v); input.value = ""; }
    }
  });

  /* ---------------- قائمة الجوال ---------------- */
  const side = $("sdSide"), overlay = $("sdOverlay"), menuBtn = $("sdMenuBtn");
  function setMenu(open) {
    side.classList.toggle("open", open);
    overlay.hidden = !open;
    menuBtn.setAttribute("aria-expanded", String(open));
  }
  menuBtn.addEventListener("click", () => setMenu(!side.classList.contains("open")));
  overlay.addEventListener("click", () => setMenu(false));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });

  $("sdUserName").textContent = user.name;
  $("sdAvatar").textContent = user.name.trim().charAt(0);

  window.addEventListener("hashchange", render);
  render();
})();
