/* لوحة المدرّب — مدارس منارة الأنجال الأهلية.
   تعتمد على Store (store.js): الحسابات والتقدّم والاختبارات محفوظة في متصفح هذا الجهاز فقط (مرحلة تجريبية).
   توليد الأسئلة بالذكاء الاصطناعي هنا محاكاة (بنك أسئلة ثابت)؛ تُستبدل generateDraft() بدالة خادمية عند الاستضافة،
   وتبقى مفاتيح الذكاء الاصطناعي خارج المتصفح. */
(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);

  /* ---------------- بوابة الدخول: لا لوحة بلا حساب مدرّب ---------------- */
  function gate() {
    document.body.classList.add("tr-locked");
    const el = $("authGate");
    el.classList.add("open");
    el.setAttribute("aria-hidden", "false");
    const setup = !Store.hasTrainer();
    $("gateKicker").textContent = setup ? "إعداد أولي" : "لوحة المدرّب";
    $("gateTitle").textContent = setup ? "إنشاء حساب المدرّب" : "تسجيل دخول المدرّب";
    $("gateSub").textContent = setup ? "هذه أول مرة: أنشئ حساب المدرّب الذي ستدير به المنصة. احفظ كلمة المرور جيداً." : "أدخل بيانات حساب المدرّب.";
    $("gateNameWrap").hidden = !setup;
    $("gatePass2Wrap").hidden = !setup;
    $("gateBtn").textContent = setup ? "إنشاء الحساب ←" : "دخول ←";
    $("gPass").autocomplete = setup ? "new-password" : "current-password";
    if (setup) $("gName").value = "محمود جمعة";
    $(setup ? "gName" : "gUser").focus();
    const msg = $("gateMsg");
    msg.textContent = setup ? "اسم المستخدم: حروف إنجليزية صغيرة وأرقام (3 إلى 20 خانة). كلمة المرور 6 خانات على الأقل." : "الحسابات تُحفظ في متصفح هذا الجهاز فقط في هذه المرحلة التجريبية.";
    let busy = false;
    $("gateForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      if (busy) return;
      const username = $("gUser").value, password = $("gPass").value;
      busy = true;
      try {
        if (setup) {
          if (password !== $("gPass2").value) { msg.textContent = "كلمتا المرور غير متطابقتين."; return; }
          msg.textContent = "جارٍ إنشاء الحساب…";
          Store.login(await Store.createUser({ role: "trainer", name: $("gName").value, username: username, password: password }));
        } else {
          if (!username.trim() || !password) { msg.textContent = "أدخل اسم المستخدم وكلمة المرور."; return; }
          msg.textContent = "جارٍ التحقق…";
          const u = await Store.verify(username, password);
          if (!u || u.role !== "trainer") { msg.textContent = u ? "هذا الحساب ليس حساب مدرّب." : "اسم المستخدم أو كلمة المرور غير صحيحة."; $("gPass").value = ""; return; }
          Store.login(u);
        }
        location.reload();
      } catch (err) {
        msg.textContent = err && err.message === "no-crypto" ? "هذا المتصفح لا يدعم التحقق الآمن. افتح الموقع عبر رابط https أو محلياً." : (err && err.message) || "حدث خطأ. حاول مرة أخرى.";
      } finally { busy = false; }
    });
  }

  const me = Store.session();
  if (me && me.role !== "trainer") { location.replace("student.html"); return; }
  if (!me) { gate(); return; }

  /* ---------------- المحاور وبنك أسئلة المحاكاة ---------------- */
  const TRACKS = [{ id: "quant", name: "القسم الكمي" }, { id: "verbal", name: "القسم اللفظي" }];
  const TOPICS = [
    { id: "arith", track: "quant", name: "الحساب" },
    { id: "algebra", track: "quant", name: "الجبر" },
    { id: "geometry", track: "quant", name: "الهندسة" },
    { id: "ratio", track: "quant", name: "النسب والتناسب" },
    { id: "compare", track: "quant", name: "المقارنات" },
    { id: "stats", track: "quant", name: "الإحصاء" },
    { id: "analogy", track: "verbal", name: "التناظر اللفظي" },
    { id: "sentence", track: "verbal", name: "إكمال الجمل" },
    { id: "context", track: "verbal", name: "الخطأ السياقي" },
    { id: "odd", track: "verbal", name: "المفردة الشاذة" },
    { id: "reading", track: "verbal", name: "استيعاب المقروء" }
  ];
  const CMP = ["القيمة الأولى أكبر", "القيمة الثانية أكبر", "القيمتان متساويتان", "المعطيات غير كافية"];

  // بنك أسئلة المحاكاة (الإجابات مراجَعة): يُستخدم بدل الذكاء الاصطناعي في هذه النسخة.
  const BANK = {
    arith: [
      { text: "ما ناتج 2/3 + 1/6 ؟", options: ["5/6", "3/9", "1", "1/2"], answer: 0, why: "2/3 = 4/6، فالناتج 4/6 + 1/6 = 5/6." },
      { text: "ما ناتج 3² × 3³ ؟", options: ["81", "243", "729", "15"], answer: 1, why: "عند ضرب قوتين لهما الأساس نفسه تُجمع الأسس: 3⁵ = 243." },
      { text: "ما ناتج 0.25 × 48 ؟", options: ["10", "12", "14", "24"], answer: 1, why: "0.25 = ربع، وربع 48 يساوي 12." }
    ],
    algebra: [
      { text: "إذا كان 3س − 4 = 11 فما قيمة س ؟", options: ["3", "4", "5", "15"], answer: 2, why: "3س = 15، ومنها س = 5." },
      { text: "إذا كان س + ص = 10 و س − ص = 4 فما قيمة س ؟", options: ["6", "7", "3", "14"], answer: 1, why: "بجمع المعادلتين 2س = 14، فس = 7." },
      { text: "ما حل المتباينة 2س > 8 ؟", options: ["س > 4", "س < 4", "س > 16", "س > 6"], answer: 0, why: "بقسمة الطرفين على 2 (عدد موجب) تبقى الإشارة: س > 4." }
    ],
    geometry: [
      { text: "ما مساحة مستطيل طوله 9 وعرضه 4 ؟", options: ["13", "26", "36", "18"], answer: 2, why: "المساحة = الطول × العرض = 9 × 4 = 36." },
      { text: "ما محيط مربع طول ضلعه 7 ؟", options: ["14", "49", "28", "21"], answer: 2, why: "محيط المربع = 4 × الضلع = 28." },
      { text: "في مثلث زاويتان قياسهما 50° و 60°، فما قياس الزاوية الثالثة ؟", options: ["60°", "70°", "80°", "110°"], answer: 1, why: "مجموع زوايا المثلث 180°، فالثالثة = 180 − 110 = 70°." }
    ],
    ratio: [
      { text: "ما قيمة 20% من 150 ؟", options: ["20", "25", "30", "35"], answer: 2, why: "150 × 20 ÷ 100 = 30." },
      { text: "إذا كان 3/5 = س/20 فما قيمة س ؟", options: ["10", "12", "15", "9"], answer: 1, why: "س = (3 × 20) ÷ 5 = 12." },
      { text: "عددان النسبة بينهما 2 : 3 ومجموعهما 25، فما العدد الأكبر ؟", options: ["10", "15", "12", "18"], answer: 1, why: "الجزء الواحد = 25 ÷ 5 = 5، فالأكبر = 3 × 5 = 15." }
    ],
    compare: [
      { text: "القيمة الأولى: 3 × 12.  القيمة الثانية: 6².", options: CMP, answer: 2, why: "3 × 12 = 36 و 6² = 36، فهما متساويتان." },
      { text: "القيمة الأولى: 40% من 50.  القيمة الثانية: 15.", options: CMP, answer: 0, why: "40% من 50 = 20، وهي أكبر من 15." },
      { text: "س عدد صحيح موجب.  القيمة الأولى: س.  القيمة الثانية: س².", options: CMP, answer: 3, why: "إذا كانت س = 1 تساوتا، وإذا كانت س = 2 كانت الثانية أكبر؛ فالمعطيات غير كافية." }
    ],
    stats: [
      { text: "ما وسيط الأعداد 3، 9، 5، 7، 1 ؟", options: ["5", "7", "3", "25"], answer: 0, why: "بعد الترتيب: 1، 3، 5، 7، 9؛ والقيمة الوسطى 5." },
      { text: "ما المتوسط الحسابي للأعداد 12، 18، 15 ؟", options: ["12", "15", "18", "45"], answer: 1, why: "المجموع 45، و 45 ÷ 3 = 15." },
      { text: "ما المنوال للقيم 2، 4، 4، 5، 7، 4 ؟", options: ["2", "4", "5", "7"], answer: 1, why: "المنوال هو القيمة الأكثر تكراراً، والرقم 4 تكرر ثلاث مرات." }
    ]
  };

  // أسئلة القسم اللفظي (محاكاة): تُدرَج الإجابة الصحيحة في الموضع pos بين الخيارات الخاطئة.
  const mk = (text, correct, wrongs, pos, why) => { const o = wrongs.slice(); o.splice(pos, 0, correct); return { text: text, options: o, answer: pos, why: why }; };
  Object.assign(BANK, {
    analogy: [
      mk("قلم : كتابة", "مفتاح : فتح", ["ورقة : شجرة", "سيارة : طريق", "باب : نافذة"], 2, "العلاقة: أداة ووظيفتها؛ القلم للكتابة والمفتاح للفتح."),
      mk("عين : رؤية", "أذن : سمع", ["قدم : حذاء", "يد : قفاز", "فم : أسنان"], 1, "العلاقة: عضو ووظيفته؛ العين للرؤية والأذن للسمع."),
      mk("طبيب : مستشفى", "معلم : مدرسة", ["سائق : سيارة", "كاتب : قلم", "بائع : ثمن"], 0, "العلاقة: مهنة ومكان عملها.")
    ],
    sentence: [
      mk("المجتهد لا يُضيّع وقته، بل ........ كل لحظة فيما ينفعه.", "يستثمر", ["يُهمل", "يتجاهل", "يُبدّد"], 1, "أداة الاستدراك (بل) تعاكس تضييع الوقت، والمعنى المناسب: يستثمر."),
      mk("كان الجو ........ فلم يخرج أحد من بيته، إذ اشتدّ البرد وهطل المطر بغزارة.", "عاصفاً", ["مشمساً", "معتدلاً", "هادئاً"], 3, "اشتداد البرد وغزارة المطر يناسبه وصف الجو بأنه عاصف."),
      mk("لم ينجح خالد في الاختبار ........ لم يذاكر دروسه جيداً.", "لأنه", ["لكنه", "ثم", "حتى"], 0, "الجملة الثانية سبب لعدم النجاح، فتناسبها أداة التعليل (لأنه).")
    ],
    context: [
      mk("ما العبارة الخاطئة سياقياً في الجملة: «ارتفعت درجة الحرارة في الصيف فاضطر الناس إلى ارتداء المعاطف الثقيلة»؟", "المعاطف الثقيلة", ["ارتفعت", "الصيف", "اضطر"], 1, "ارتفاع الحرارة يستدعي ملابس خفيفة، فارتداء المعاطف الثقيلة يخالف السياق."),
      mk("ما الكلمة الخاطئة سياقياً في الجملة: «ضحك الطفل كثيراً حين سقطت لعبته وانكسرت»؟", "ضحك", ["كثيراً", "سقطت", "انكسرت"], 0, "سقوط اللعبة وانكسارها يستدعي البكاء لا الضحك."),
      mk("«يصوم المسلمون في شهر رمضان من طلوع الفجر إلى غروب الشمس، ويأكلون ويشربون طوال النهار.»  ما العبارة الخاطئة سياقياً؟", "يأكلون ويشربون طوال النهار", ["يصوم المسلمون", "طلوع الفجر", "غروب الشمس"], 3, "الصيام امتناع عن الأكل والشرب في النهار، فالعبارة تناقض المعنى.")
    ],
    odd: [
      mk("اختر الكلمة المختلفة عن البقية:", "الحمامة", ["الأسد", "النمر", "الذئب"], 3, "الأسد والنمر والذئب من الثدييات المفترسة، والحمامة طائر."),
      mk("اختر الكلمة المختلفة عن البقية:", "القاهرة", ["الرياض", "جدة", "الدمام"], 2, "الرياض وجدة والدمام مدن سعودية، والقاهرة مدينة مصرية."),
      mk("اختر الكلمة المختلفة عن البقية:", "الدائرة", ["المثلث", "المربع", "المستطيل"], 1, "المثلث والمربع والمستطيل أشكال ذات أضلاع، والدائرة بلا أضلاع.")
    ],
    reading: [
      mk("«القراءة غذاء العقل؛ فمن داوم عليها اتسعت مداركه وزاد رصيده من المفردات، وصار أقدر على التعبير عن أفكاره بوضوح.»  ما الفكرة الرئيسة للنص؟", "القراءة تنمّي العقل واللغة والتعبير", ["القراءة تضيّع الوقت", "المفردات لا فائدة منها", "التعبير لا يحتاج إلى قراءة"], 0, "النص كله يبيّن أثر المداومة على القراءة في العقل والمفردات والتعبير."),
      mk("«يُعدّ الماء أساس الحياة؛ فلا يستطيع الإنسان أن يعيش أكثر من أيام قليلة من دونه، ولذلك يجب المحافظة عليه وعدم الإسراف في استعماله.»  ما الذي يدعو إليه الكاتب؟", "المحافظة على الماء وعدم الإسراف فيه", ["زيادة استهلاك الماء", "الاستغناء عن الماء", "بيع الماء"], 2, "الكاتب يبيّن أهمية الماء ثم يدعو إلى المحافظة عليه."),
      mk("«ساعدت التقنية الحديثة الطلاب على الوصول إلى المعلومات بسرعة، لكنّ الإفراط في استخدامها قد يُضعف التركيز ويُقلّل وقت المذاكرة الجادة.»  ما موقف الكاتب من التقنية؟", "مفيدة لكن الإفراط فيها ضار", ["ضارة دائماً", "لا فائدة منها", "تغني عن المذاكرة تماماً"], 1, "يذكر فائدتها أولاً ثم يحذّر من الإفراط في استخدامها (أداة الاستدراك: لكنّ).")
    ]
  });

  /* ---------------- أدوات ---------------- */
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const topicName = (id) => (TOPICS.find((t) => t.id === id) || {}).name || "";
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
  const mean = (a) => (a.length ? Math.round(a.reduce((n, x) => n + x, 0) / a.length) : 0);
  const DAY = 86400000;
  const uid = () => "x" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const qCount = (n) => (n === 1 ? "سؤال واحد" : n === 2 ? "سؤالان" : n >= 3 && n <= 10 ? n + " أسئلة" : n + " سؤالاً");
  const lastText = (d) => (d === null ? "لم يبدأ بعد" : d === 0 ? "اليوم" : d === 1 ? "أمس" : d === 2 ? "قبل يومين" : d <= 10 ? "قبل " + d + " أيام" : "قبل " + d + " يوماً");
  const dateText = (ts) => new Date(ts).toLocaleDateString("ar-u-nu-latn", { day: "numeric", month: "long" });
  const sizeText = (n) => (n >= 1048576 ? (n / 1048576).toFixed(1) + " م.ب" : Math.max(1, Math.round(n / 1024)) + " ك.ب");
  const bar = (v, label) => '<div class="sd-bar" role="img" aria-label="' + esc(label) + '"><i style="width:' + Math.max(0, Math.min(100, v || 0)) + '%"></i></div>';
  const empty = (m) => '<p class="sd-empty">' + esc(m) + "</p>";
  const initial = (name) => esc(String(name).trim().charAt(0) || "ط");
  const view = $("sdView"), titleEl = $("sdTitle");
  let toastTimer = null;
  function toast(msg) {
    const t = $("sdToast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 3200);
  }
  const statusTag = (e) => e.status === "published" ? '<span class="tr-tag ok">منشور للطلاب</span>' : '<span class="tr-tag draft">مسودة</span>';
  const stat = (n, label) => '<div class="sd-stat"><b>' + n + "</b><span>" + label + "</span></div>";
  function download(name, text, type) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: type }));
    a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  /* ---------------- الاختبارات (محفوظة في Store) ---------------- */
  let exams = Store.exams();
  function save() {
    const ok = Store.saveExams(exams);
    if (!ok) toast("تعذّر الحفظ في هذا المتصفح؛ ستبقى التغييرات حتى إغلاق الصفحة فقط.");
    return ok;
  }

  /* ---------------- الطلاب (حسابات حقيقية + تقدّمهم) ---------------- */
  function summarize(u) {
    const p = Store.progress(u.id);
    const t = {};
    TOPICS.forEach((tp) => {
      let c = 0, n = 0;
      p.attempts.forEach((a) => { const x = a.byTopic && a.byTopic[tp.id]; if (x) { c += x[0]; n += x[1]; } });
      t[tp.id] = n ? Math.round((c / n) * 100) : null;
    });
    const pcts = p.attempts.map((a) => pct(a.score, a.total));
    return { id: u.id, name: u.name, username: u.username, createdAt: u.createdAt, done: p.done.length, exams: p.attempts.length, attempts: p.attempts, t: t, avg: pcts.length ? mean(pcts) : null, days: p.last ? Math.floor((Date.now() - p.last) / DAY) : null };
  }
  const students = () => Store.users().filter((u) => u.role === "student").map(summarize);
  const idle = (s) => (s.days === null ? Date.now() - s.createdAt > 7 * DAY : s.days > 7);
  const needsFollow = (s) => idle(s) || (s.avg !== null && s.avg < 60);

  const ALPHA = "abcdefghjkmnpqrstuvwxyz23456789";
  const rnd = (n) => crypto.getRandomValues(new Uint32Array(1))[0] % n;
  const genPassword = () => Array.from({ length: 7 }, () => ALPHA[rnd(ALPHA.length)]).join("");
  function genUsername() {
    for (let i = 0; i < 50; i++) { const u = "mn" + String(1000 + rnd(9000)); if (!Store.userByName(u)) return u; }
    return "mn" + Date.now().toString(36);
  }
  let lastCreds = [];
  function credsHtml(list, note) {
    return '<section class="sd-card tr-cred"><h3>بيانات الدخول — سلّمها للطلاب الآن</h3><p class="tr-note">' + esc(note) + '</p><div class="tr-tablewrap"><table><thead><tr><th>الاسم</th><th>اسم المستخدم</th><th>كلمة المرور</th></tr></thead><tbody>' +
      list.map((c) => "<tr><td>" + esc(c.name) + '</td><td class="mono">' + esc(c.username) + '</td><td class="mono">' + esc(c.password) + "</td></tr>").join("") +
      '</tbody></table></div><div class="sd-actions"><button class="btn btn-main" type="button" data-action="copy-creds">نسخ الكل</button><button class="btn btn-light" type="button" data-action="csv-creds">تنزيل CSV</button></div></section>';
  }
  const CRED_NOTE = "كلمات المرور لا تُحفظ نصاً في أي مكان، لذلك لن تظهر مرة أخرى بعد مغادرة هذه الصفحة. انسخها أو نزّلها الآن؛ وإن ضاعت أعد تعيين كلمة مرور الطالب.";

  /* ---------------- الرئيسية ---------------- */
  function vDashboard() {
    const st = students();
    const withAvg = st.filter((s) => s.avg !== null);
    const active = st.filter((s) => s.days !== null && s.days <= 7).length;
    const published = exams.filter((e) => e.status === "published").length;
    const topicAvg = TOPICS.map((t) => {
      let c = 0, n = 0;
      st.forEach((s) => s.attempts.forEach((a) => { const x = a.byTopic && a.byTopic[t.id]; if (x) { c += x[0]; n += x[1]; } }));
      return { t: t, v: n ? Math.round((c / n) * 100) : null };
    }).filter((x) => x.v !== null).sort((a, b) => a.v - b.v);
    const follow = st.filter(needsFollow).slice(0, 4);
    return {
      title: "الرئيسية",
      html:
        '<section class="sd-hero"><div><span class="section-kicker">مرحباً بك</span><h2>أهلاً، ' + esc(me.name) + "</h2>" +
        "<p>أضف حسابات طلابك، وارفع ملف PDF ليُنشئ الذكاء الاصطناعي منه اختباراً تراجعه ثم تنشره للطلاب.</p>" +
        '<div class="sd-actions"><a class="btn btn-main" href="#/exams/new">اختبار جديد من ملف PDF ←</a><a class="btn btn-light" href="#/students">' + (st.length ? "عرض الطلاب" : "إضافة الطلاب") + "</a></div></div></section>" +
        '<section class="sd-stats" aria-label="ملخص">' + stat(st.length, "طالب في المنصة") + stat(active, "نشطون هذا الأسبوع") + stat(withAvg.length ? mean(withAvg.map((s) => s.avg)) + "%" : "—", "متوسط الدرجات") + stat(published, "اختبارات منشورة") + "</section>" +
        '<div class="sd-grid2"><section class="sd-card"><h3>متوسط الطلاب حسب المحور (الأضعف أولاً)</h3>' +
        (topicAvg.length ? '<ul class="tr-bars">' + topicAvg.map((x) => "<li><span>" + x.t.name + "</span>" + bar(x.v, x.t.name + ": " + x.v + "%") + "<b>" + x.v + "%</b></li>").join("") + "</ul>" : empty("ستظهر هنا بعد أن يحلّ الطلاب اختبارات.")) + "</section>" +
        '<section class="sd-card"><h3>يحتاجون متابعة</h3>' +
        (follow.length
          ? '<ul class="sd-list">' + follow.map((s) => '<li><a class="sd-row" href="#/students/' + s.id + '"><span class="sd-avatar sm" aria-hidden="true">' + initial(s.name) + '</span><span class="sd-row-main"><b>' + esc(s.name) + "</b><small>آخر نشاط: " + lastText(s.days) + (s.avg !== null ? " · المتوسط " + s.avg + "%" : "") + "</small></span></a></li>").join("") + "</ul>"
          : empty(st.length ? "لا أحد يحتاج متابعة الآن." : "لا يوجد طلاب بعد.")) +
        '<a class="sd-link" href="#/students">كل الطلاب ←</a></section></div>'
    };
  }

  /* ---------------- الطلاب ---------------- */
  function studentRows(q, sort) {
    const list = students().filter((s) => !q || s.name.includes(q) || s.username.includes(q.toLowerCase()));
    const cmp = {
      avg_desc: (a, b) => (a.avg === null) - (b.avg === null) || (b.avg || 0) - (a.avg || 0),
      avg_asc: (a, b) => (a.avg === null) - (b.avg === null) || (a.avg || 0) - (b.avg || 0),
      recent: (a, b) => (a.days === null) - (b.days === null) || (a.days || 0) - (b.days || 0)
    }[sort] || ((a, b) => a.name.localeCompare(b.name, "ar"));
    return list.sort(cmp);
  }
  function studentsTable(list, total) {
    if (!total) return empty("لا يوجد طلاب بعد. أضف أسماء طلابك من النموذج أعلاه لتنشأ حساباتهم.");
    if (!list.length) return empty("لا يوجد طالب بهذا الاسم.");
    return '<div class="tr-tablewrap"><table class="tr-table stack"><thead><tr><th>الطالب</th><th>الدروس</th><th>الاختبارات</th><th>المتوسط</th><th>آخر نشاط</th><th>الحالة</th></tr></thead><tbody>' +
      list.map((s) =>
        '<tr><td><a class="tr-name" href="#/students/' + s.id + '"><span class="sd-avatar sm" aria-hidden="true">' + initial(s.name) + "</span>" + esc(s.name) + "</a></td>" +
        '<td data-l="الدروس">' + s.done + " من " + Store.LESSON_COUNT + '</td><td data-l="الاختبارات">' + s.exams + '</td><td data-l="المتوسط">' +
        (s.avg === null ? "—" : '<div class="tr-mini">' + bar(s.avg, s.avg + "%") + "<small>" + s.avg + "%</small></div>") +
        '</td><td data-l="آخر نشاط">' + lastText(s.days) + '</td><td data-l="الحالة">' + (needsFollow(s) ? '<span class="tr-tag warn">يحتاج متابعة</span>' : '<span class="tr-tag ok">منتظم</span>') + "</td></tr>"
      ).join("") + "</tbody></table></div>";
  }
  function vStudents() {
    const total = students().length;
    return {
      title: "الطلاب",
      html:
        '<div class="sd-pagehead"><h2>الطلاب</h2><p id="stCount">عدد الطلاب المسجلين: ' + total + "</p></div>" +
        '<section class="sd-card"><h3>إضافة طلاب</h3><form id="addForm" class="tr-form" novalidate><div class="tr-field"><label for="stNames">أسماء الطلاب — اسم في كل سطر (حتى 50 في المرة)</label><textarea id="stNames" class="tr-names" rows="4" placeholder="أحمد محمد&#10;خالد عبدالله"></textarea></div>' +
        '<p class="tr-note">يُنشأ لكل طالب اسم مستخدم وكلمة مرور عشوائية تظهر لك مرة واحدة لتسلّمها له.</p><div class="sd-actions" style="margin:0"><button class="btn btn-main" type="submit" id="addBtn">إنشاء الحسابات ←</button></div></form></section>' +
        '<div id="credSlot" style="margin-top:16px"></div>' +
        '<div class="tr-toolbar" style="margin-top:18px"><label class="sr-only" for="stSearch">بحث</label><input id="stSearch" type="search" placeholder="ابحث بالاسم أو اسم المستخدم" autocomplete="off">' +
        '<label class="sr-only" for="stSort">الترتيب</label><select id="stSort"><option value="name">الترتيب: الاسم</option><option value="avg_desc">الأعلى درجة</option><option value="avg_asc">الأقل درجة</option><option value="recent">الأحدث نشاطاً</option></select></div>' +
        '<section class="sd-card" id="stTable">' + studentsTable(studentRows("", "name"), total) + "</section>"
    };
  }
  function vStudent(id) {
    const s = students().find((x) => x.id === id);
    if (!s) return vStudents();
    const rows = s.attempts.slice(0, 10).map((a) => { const p = pct(a.score, a.total); return '<li><span class="sd-att-title">' + esc(a.title || "اختبار") + "</span>" + bar(p, p + "%") + "<b>" + a.score + " من " + a.total + "</b></li>"; }).join("");
    return {
      title: s.name,
      html:
        '<a class="sd-link" href="#/students">→ كل الطلاب</a><div class="sd-pagehead"><h2>' + esc(s.name) + '</h2><p>اسم المستخدم: <span dir="ltr">' + esc(s.username) + "</span> · آخر نشاط: " + lastText(s.days) + "</p></div>" +
        '<section class="sd-stats three">' + stat(s.done + " من " + Store.LESSON_COUNT, "دروس مكتملة") + stat(s.exams, "اختبارات منجزة") + stat(s.avg === null ? "—" : s.avg + "%", "متوسط الدرجات") + "</section>" +
        '<div class="sd-grid2"><section class="sd-card"><h3>الأداء حسب المحور</h3><ul class="tr-bars">' + TOPICS.map((t) => "<li><span>" + t.name + "</span>" + bar(s.t[t.id], t.name + ": " + (s.t[t.id] === null ? "لا بيانات" : s.t[t.id] + "%")) + "<b>" + (s.t[t.id] === null ? "—" : s.t[t.id] + "%") + "</b></li>").join("") + "</ul></section>" +
        '<section class="sd-card"><h3>آخر المحاولات</h3>' + (rows ? '<ul class="sd-attempts">' + rows + "</ul>" : empty("لا توجد محاولات بعد.")) + "</section></div>" +
        '<div id="credSlot" style="margin-top:16px"></div>' +
        '<div class="sd-actions"><button class="btn btn-light" type="button" data-action="reset-pw" data-id="' + s.id + '">إعادة تعيين كلمة المرور</button><button class="btn btn-light tr-danger" type="button" data-action="delete-student" data-id="' + s.id + '">حذف الطالب</button></div>'
    };
  }

  /* ---------------- الاختبارات ---------------- */
  function vExams() {
    return {
      title: "الاختبارات",
      html:
        '<div class="sd-pagehead tr-split"><div><h2>الاختبارات</h2><p>اختبارات مولَّدة من ملفاتك. لا يراها الطلاب إلا بعد نشرها.</p></div><a class="btn btn-main" href="#/exams/new">اختبار جديد من PDF ←</a></div>' +
        (exams.length
          ? '<div class="sd-cards">' + exams.map((e) => '<article class="sd-card sd-test"><div class="tr-split"><h3>' + esc(e.title) + "</h3>" + statusTag(e) + "</div><p>" + esc(e.topics.map(topicName).join("، ")) + "</p><small>" + qCount(e.qs.length) + " · " + dateText(e.createdAt) + '</small><a class="btn btn-light" href="#/exams/' + e.id + '">' + (e.status === "published" ? "عرض" : "مراجعة وتعديل") + " ←</a></article>").join("") + "</div>"
          : '<section class="sd-card">' + empty("لا توجد اختبارات بعد. ارفع ملف PDF لتبدأ.") + '<div class="sd-actions"><a class="btn btn-main" href="#/exams/new">ارفع أول ملف ←</a></div></section>')
    };
  }
  let pendingFile = null, genToken = 0;
  function fileSlot() {
    return pendingFile
      ? '<div class="tr-file"><span aria-hidden="true">▥</span><b>' + esc(pendingFile.name) + "</b><small>" + sizeText(pendingFile.size) + '</small><button class="tr-del" type="button" data-action="clear-file">إزالة</button></div>'
      : '<label class="tr-drop" id="dropZone"><span aria-hidden="true">▥</span><b>اضغط لاختيار ملف PDF أو اسحبه هنا</b><small>ملف PDF فقط، حتى 20 م.ب</small><input id="pdfInput" type="file" accept="application/pdf,.pdf"></label>';
  }
  function vNewExam() {
    pendingFile = null;
    genToken++;
    return {
      title: "اختبار جديد",
      html:
        '<a class="sd-link" href="#/exams">→ كل الاختبارات</a><div class="sd-pagehead"><h2>اختبار جديد من ملف PDF</h2><p>ارفع ملفاً، واختر المحاور وعدد الأسئلة، ثم راجع المسودة قبل النشر.</p></div>' +
        '<section class="sd-card" id="genCard"><form id="genForm" class="tr-form" novalidate>' +
        '<div id="fileSlot">' + fileSlot() + "</div>" +
        '<div class="tr-field"><label for="exTitle">عنوان الاختبار</label><input id="exTitle" name="title" maxlength="80" placeholder="مثال: اختبار الجبر — الأسبوع الأول"></div>' +
        '<div class="tr-field"><span>المحاور التي يغطيها الملف</span><div id="topicChips">' +
        TRACKS.map((tr) => '<div class="tr-trackgroup"><b>' + tr.name + '</b><div class="sd-chips">' + TOPICS.filter((t) => t.track === tr.id).map((t) => '<label class="sd-chip" data-chip><input type="checkbox" name="topics" value="' + t.id + '" class="sr-only">' + t.name + "</label>").join("") + "</div></div>").join("") + "</div></div>" +
        '<div class="tr-row2"><div class="tr-field"><label for="exCount">عدد الأسئلة</label><input id="exCount" name="count" type="number" min="1" max="18" value="6"></div></div>' +
        '<p class="tr-note">نسخة تجريبية: لا يُرفع الملف إلى أي جهة ولا يُقرأ؛ تُولَّد أسئلة نموذجية من بنك ثابت بحسب المحاور المختارة لتجربة المسار كاملاً. عند ربط الخادم سيقرأ الذكاء الاصطناعي محتوى الملف نفسه.</p>' +
        '<div class="sd-actions" style="margin:0"><button class="btn btn-main btn-large" type="submit">ولّد الأسئلة ←</button></div></form></section>'
    };
  }

  function validateExam(ex) {
    if (!ex.title.trim()) return "اكتب عنواناً للاختبار.";
    if (!ex.qs.length) return "لا توجد أسئلة في الاختبار.";
    for (let i = 0; i < ex.qs.length; i++) {
      const q = ex.qs[i];
      if (!q.text.trim()) return "السؤال " + (i + 1) + " بلا نص.";
      if (q.options.some((o) => !o.trim())) return "السؤال " + (i + 1) + ": املأ الخيارات الأربعة.";
      if (new Set(q.options.map((o) => o.trim())).size < q.options.length) return "السؤال " + (i + 1) + ": توجد خيارات مكررة.";
    }
    return "";
  }
  function vExam(id) {
    const e = exams.find((x) => x.id === id);
    if (!e) return vExams();
    const pub = e.status === "published";
    const qs = e.qs.map((q, i) => {
      if (pub) {
        return '<article class="tr-q"><div class="tr-qhead"><span class="sd-num" aria-hidden="true">' + (i + 1) + "</span><b>" + esc(q.text) + '</b></div><div class="tr-opts">' +
          q.options.map((o, k) => '<div class="sd-opt" style="cursor:default' + (k === q.answer ? ';border-color:#2c7a58;background:#eef8f3' : "") + '">' + (k === q.answer ? "✓ " : "") + esc(o) + "</div>").join("") + '</div><small class="sd-empty">' + esc(q.why || "") + "</small></article>";
      }
      return '<fieldset class="tr-q"><legend class="sr-only">السؤال ' + (i + 1) + '</legend><div class="tr-qhead"><span class="sd-num" aria-hidden="true">' + (i + 1) + '</span><span class="tr-tag">' + esc(topicName(q.topic)) + '</span><button class="tr-del" type="button" data-action="del-q" data-i="' + i + '">حذف السؤال</button></div>' +
        '<div class="tr-field"><label for="qt' + i + '">نص السؤال</label><textarea id="qt' + i + '" name="text' + i + '" rows="2" maxlength="400">' + esc(q.text) + "</textarea></div>" +
        '<div class="tr-opts" role="radiogroup" aria-label="الخيارات واختيار الإجابة الصحيحة">' +
        q.options.map((o, k) => '<label class="tr-opt"><input type="radio" name="ans' + i + '" value="' + k + '"' + (k === q.answer ? " checked" : "") + ' aria-label="الخيار ' + (k + 1) + ' هو الإجابة الصحيحة"><input type="text" name="opt' + i + "_" + k + '" value="' + esc(o) + '" maxlength="120" aria-label="نص الخيار ' + (k + 1) + '"></label>').join("") + "</div>" +
        '<div class="tr-field"><label for="qw' + i + '">شرح الإجابة (يظهر للطالب بعد التسليم)</label><input id="qw' + i + '" name="why' + i + '" value="' + esc(q.why || "") + '" maxlength="300"></div></fieldset>';
    }).join("");
    return {
      title: e.title,
      html:
        '<a class="sd-link" href="#/exams">→ كل الاختبارات</a><div class="sd-pagehead tr-split"><div><h2>' + esc(e.title) + "</h2><p>" + qCount(e.qs.length) + " · " + esc(e.topics.map(topicName).join("، ")) + " · المصدر: <span dir=\"ltr\">" + esc(e.file ? e.file.name : "—") + "</span></p></div>" + statusTag(e) + "</div>" +
        (pub ? '<p class="tr-note">هذا الاختبار ظاهر للطلاب الآن. لتعديله ألغِ النشر أولاً.</p>' : '<p class="tr-note">مسودة مولَّدة تجريبياً: راجع كل سؤال وصحّح الإجابة الصحيحة قبل النشر؛ المسؤولية النهائية على المدرّب.</p>') +
        '<form id="examForm" class="tr-stack" novalidate data-id="' + e.id + '" style="margin-top:14px">' +
        (pub ? "" : '<div class="tr-field"><label for="exTitle">عنوان الاختبار</label><input id="exTitle" name="title" value="' + esc(e.title) + '" maxlength="80"></div>') + qs + "</form>" +
        '<div class="tr-stickybar"><span>' + (pub ? "منشور للطلاب" : qCount(e.qs.length) + " في المسودة") + "</span>" +
        (pub
          ? '<button class="btn btn-light" type="button" data-action="unpublish">إلغاء النشر</button>'
          : '<button class="btn btn-light" type="button" data-action="save-exam">حفظ المسودة</button><button class="btn btn-main" type="button" data-action="publish">نشر للطلاب ←</button>') +
        '<button class="btn btn-light tr-danger" type="button" data-action="delete-exam">حذف الاختبار</button></div>'
    };
  }
  function syncFromForm(ex) {
    const f = $("examForm");
    if (!f || ex.status === "published") return;
    ex.title = f.elements.title ? f.elements.title.value : ex.title;
    ex.qs.forEach((q, i) => {
      if (!f.elements["text" + i]) return;
      q.text = f.elements["text" + i].value;
      q.options = q.options.map((_, k) => f.elements["opt" + i + "_" + k].value);
      const picked = f.querySelector('input[name="ans' + i + '"]:checked');
      if (picked) q.answer = Number(picked.value);
      q.why = f.elements["why" + i].value;
    });
  }

  /* توليد المسودة — محاكاة؛ يُستبدل لاحقاً بدالة خادمية تقرأ الـ PDF */
  function generateDraft(file, title, topicIds, count) {
    const pool = [];
    const lists = topicIds.map((t) => BANK[t].map((q) => Object.assign({ topic: t }, q)));
    for (let r = 0; lists.some((l) => l.length > r); r++) lists.forEach((l) => { if (l[r]) pool.push(l[r]); });
    const id = uid();
    return {
      id: id, title: title, topics: topicIds.slice(), file: { name: file.name, size: file.size }, status: "draft", createdAt: Date.now(), demo: true,
      qs: pool.slice(0, count).map((q, n) => ({ id: id + "_" + (n + 1), topic: q.topic, text: q.text, options: q.options.slice(), answer: q.answer, why: q.why }))
    };
  }

  function vFiles() {
    return {
      title: "الملفات",
      html:
        '<div class="sd-pagehead"><h2>الملفات</h2><p>ملفات PDF التي بنيت منها اختباراتك.</p></div>' +
        (exams.length
          ? '<ul class="sd-list">' + exams.map((e) => '<li><a class="sd-row" href="#/exams/' + e.id + '"><span class="sd-num" aria-hidden="true">▥</span><span class="sd-row-main"><b dir="ltr" style="text-align:right">' + esc(e.file ? e.file.name : "—") + "</b><small>" + (e.file ? sizeText(e.file.size) + " · " : "") + dateText(e.createdAt) + " · " + esc(e.title) + "</small></span>" + statusTag(e) + '<span aria-hidden="true">←</span></a></li>').join("") + "</ul>"
          : '<section class="sd-card">' + empty("لا توجد ملفات بعد.") + '<div class="sd-actions"><a class="btn btn-main" href="#/exams/new">ارفع ملفاً ←</a></div></section>') +
        '<p class="tr-note" style="margin-top:14px">نسخة تجريبية: لا تُخزَّن ملفات PDF نفسها، بل يُحفظ اسمها وحجمها فقط. التخزين الخاص الحقيقي يأتي مع ربط الخادم.</p>'
    };
  }
  function vProfile() {
    return {
      title: "حسابي",
      html:
        '<div class="sd-pagehead"><h2>حسابي</h2></div><section class="sd-card"><dl class="sd-dl"><div><dt>الاسم</dt><dd>' + esc(me.name) + '</dd></div><div><dt>اسم المستخدم</dt><dd dir="ltr">' + esc(me.username) + "</dd></div><div><dt>الدور</dt><dd>مدرّب</dd></div></dl></section>" +
        '<section class="sd-card" style="margin-top:16px"><h3>تغيير كلمة المرور</h3><form id="pwForm" class="tr-form" novalidate><div class="tr-field"><label for="pwOld">كلمة المرور الحالية</label><input id="pwOld" type="password" autocomplete="current-password"></div><div class="tr-row2"><div class="tr-field"><label for="pwNew">الجديدة (6 خانات على الأقل)</label><input id="pwNew" type="password" autocomplete="new-password"></div><div class="tr-field"><label for="pwNew2">تأكيد الجديدة</label><input id="pwNew2" type="password" autocomplete="new-password"></div></div><div class="sd-actions" style="margin:0"><button class="btn btn-main" type="submit">حفظ كلمة المرور</button></div></form></section>' +
        '<section class="sd-card" style="margin-top:16px"><h3>نسخة احتياطية</h3><p>البيانات محفوظة في هذا المتصفح فقط. نزّل نسخة دورياً، ويمكنك استعادتها في متصفح آخر. الملف يحوي حسابات الطلاب (كلمات مرورهم مشفّرة) فاحفظه في مكان خاص.</p><div class="sd-actions" style="margin:0"><button class="btn btn-light" type="button" data-action="export">تنزيل نسخة احتياطية</button><button class="btn btn-light" type="button" data-action="import-pick">استعادة من نسخة</button><input id="importInput" type="file" accept="application/json,.json" hidden></div></section>' +
        '<div class="sd-actions"><button class="btn btn-light" type="button" data-action="reset">حذف كل اختباراتي</button><button class="btn btn-main" type="button" data-action="logout">تسجيل الخروج</button></div>'
    };
  }

  /* ---------------- التوجيه ---------------- */
  function render() {
    const parts = location.hash.replace(/^#\/?/, "").split("?")[0].split("/").filter(Boolean);
    const section = parts[0] || "dashboard";
    let v;
    switch (section) {
      case "students": v = parts[1] ? vStudent(parts[1]) : vStudents(); break;
      case "exams": v = parts[1] === "new" ? vNewExam() : parts[1] ? vExam(parts[1]) : vExams(); break;
      case "files": v = vFiles(); break;
      case "profile": v = vProfile(); break;
      default: v = vDashboard();
    }
    if (section !== "exams" || parts[1] !== "new") genToken++;
    view.innerHTML = v.html;
    titleEl.textContent = v.title;
    document.title = v.title + " | لوحة المدرّب | مدارس منارة الأنجال الأهلية";
    const active = ["students", "exams", "files", "profile"].includes(section) ? section : "dashboard";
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
  function setFile(file) {
    if (!file) return;
    const isPdf = /\.pdf$/i.test(file.name) || file.type === "application/pdf";
    if (!isPdf) { toast("الملف يجب أن يكون بصيغة PDF."); return; }
    if (file.size === 0) { toast("الملف فارغ."); return; }
    if (file.size > 20 * 1024 * 1024) { toast("حجم الملف أكبر من 20 م.ب."); return; }
    // نتأكد من أن المحتوى PDF فعلاً وليس مجرد امتداد
    file.slice(0, 5).text().then((head) => {
      if (head !== "%PDF-") { toast("هذا الملف ليس PDF صالحاً."); return; }
      pendingFile = file;
      $("fileSlot").innerHTML = fileSlot();
      const t = $("exTitle");
      if (t && !t.value.trim()) t.value = file.name.replace(/\.pdf$/i, "").replace(/[_-]+/g, " ").slice(0, 80);
    }).catch(() => toast("تعذّرت قراءة الملف."));
  }

  function startGenerate(form) {
    const title = form.elements.title.value.trim();
    const topicIds = [...form.querySelectorAll('input[name="topics"]:checked')].map((x) => x.value);
    const max = topicIds.length * 3;
    const count = Math.floor(Number(form.elements.count.value));
    if (!pendingFile) { toast("اختر ملف PDF أولاً."); return; }
    if (!title) { toast("اكتب عنواناً للاختبار."); form.elements.title.focus(); return; }
    if (!topicIds.length) { toast("اختر محوراً واحداً على الأقل."); return; }
    if (!(count >= 1)) { toast("عدد الأسئلة غير صالح."); return; }
    if (count > max) { toast("في النسخة التجريبية يتوفر " + qCount(max) + " فقط للمحاور المختارة."); return; }
    const token = ++genToken, file = pendingFile;
    $("genCard").innerHTML = '<div class="tr-progress" role="status"><b>جارٍ تحليل الملف وتوليد الأسئلة…</b><div class="sd-bar"><i></i></div><small>محاكاة تجريبية</small></div>';
    setTimeout(() => {
      if (token !== genToken) return; // غادر المدرّب الصفحة
      const ex = generateDraft(file, title, topicIds, count);
      exams.unshift(ex);
      save();
      location.hash = "#/exams/" + ex.id;
      toast("تم توليد المسودة. راجعها قبل النشر.");
    }, 1600);
  }

  function refreshTable() {
    const total = students().length;
    const t = $("stTable"); if (!t) return;
    t.innerHTML = studentsTable(studentRows($("stSearch").value.trim(), $("stSort").value), total);
    $("stCount").textContent = "عدد الطلاب المسجلين: " + total;
  }
  async function createStudents() {
    const names = $("stNames").value.split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
    if (!names.length) { toast("اكتب اسم طالب واحد على الأقل."); return; }
    if (names.length > 50) { toast("الحد الأقصى 50 اسماً في المرة الواحدة."); return; }
    if (names.some((n) => n.length < 2 || n.length > 60)) { toast("كل اسم يجب أن يكون بين حرفين و60 حرفاً."); return; }
    const btn = $("addBtn"); btn.disabled = true; btn.textContent = "جارٍ الإنشاء…";
    const made = [];
    try {
      for (const name of names) {
        const password = genPassword(), username = genUsername();
        await Store.createUser({ role: "student", name: name, username: username, password: password });
        made.push({ name: name, username: username, password: password });
      }
    } catch (e) { toast((e && e.message) || "تعذّر إنشاء بعض الحسابات."); }
    if (!$("addBtn")) return; // غادر المدرّب الصفحة
    btn.disabled = false; btn.textContent = "إنشاء الحسابات ←";
    if (made.length) {
      lastCreds = made;
      $("credSlot").innerHTML = credsHtml(made, CRED_NOTE);
      $("stNames").value = "";
      refreshTable();
      $("credSlot").scrollIntoView({ block: "nearest" });
    }
  }
  async function resetPw(id) {
    const u = Store.userById(id);
    if (!u || u.role !== "student") return;
    const password = genPassword();
    try { await Store.setPassword(id, password); } catch (e) { toast((e && e.message) || "تعذّر تعيين كلمة المرور."); return; }
    lastCreds = [{ name: u.name, username: u.username, password: password }];
    $("credSlot").innerHTML = credsHtml(lastCreds, CRED_NOTE);
    toast("تم تعيين كلمة مرور جديدة.");
  }
  async function changePw() {
    const old = $("pwOld").value, n1 = $("pwNew").value, n2 = $("pwNew2").value;
    if (!old || !n1) { toast("املأ الحقول."); return; }
    if (n1 !== n2) { toast("كلمتا المرور الجديدتان غير متطابقتين."); return; }
    try {
      if (!(await Store.verify(me.username, old))) { toast("كلمة المرور الحالية غير صحيحة."); return; }
      await Store.setPassword(me.id, n1);
      $("pwForm").reset(); toast("تم تغيير كلمة المرور.");
    } catch (e) { toast((e && e.message) || "تعذّر التغيير."); }
  }
  const csvCell = (v) => { let t = String(v).replace(/"/g, '""'); if (/^[=+\-@\t\r]/.test(t)) t = "'" + t; return '"' + t + '"'; };

  view.addEventListener("click", (e) => {
    const el = e.target.closest("[data-action]");
    if (!el) return;
    const a = el.dataset.action;
    const ex = exams.find((x) => x.id === (($("examForm") || {}).dataset || {}).id);
    if (a === "clear-file") { pendingFile = null; $("fileSlot").innerHTML = fileSlot(); }
    else if (a === "del-q" && ex) {
      syncFromForm(ex);
      if (ex.qs.length <= 1) { toast("لا يمكن حذف آخر سؤال؛ احذف الاختبار بدلاً من ذلك."); return; }
      ex.qs.splice(Number(el.dataset.i), 1);
      save(); render();
    } else if (a === "save-exam" && ex) { syncFromForm(ex); if (save()) toast("تم حفظ المسودة."); }
    else if (a === "publish" && ex) {
      syncFromForm(ex);
      const err = validateExam(ex);
      if (err) { toast(err); return; }
      ex.status = "published"; ex.publishedAt = Date.now();
      save(); render(); toast("نُشر الاختبار؛ سيظهر الآن في لوحة الطلاب.");
    } else if (a === "unpublish" && ex) { ex.status = "draft"; save(); render(); toast("أُلغي النشر وعاد الاختبار مسودة."); }
    else if (a === "delete-exam" && ex) {
      if (!window.confirm("حذف هذا الاختبار نهائياً؟ سيختفي من لوحة الطلاب.")) return;
      exams = exams.filter((x) => x.id !== ex.id);
      save(); location.hash = "#/exams"; toast("تم حذف الاختبار.");
    } else if (a === "reset") {
      if (!window.confirm("حذف كل اختباراتك من هذا المتصفح؟")) return;
      exams = []; save(); toast("تم الحذف."); render();
    } else if (a === "copy-creds") {
      const text = lastCreds.map((c) => c.name + "\t" + c.username + "\t" + c.password).join("\n");
      (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(() => toast("تم النسخ.")).catch(() => toast("تعذّر النسخ؛ حدّد النص يدوياً أو نزّل CSV."));
    } else if (a === "csv-creds") {
      download("student-accounts.csv", "\uFEFF" + ["الاسم", "اسم المستخدم", "كلمة المرور"].map(csvCell).join(",") + "\n" + lastCreds.map((c) => [c.name, c.username, c.password].map(csvCell).join(",")).join("\n"), "text/csv;charset=utf-8");
    } else if (a === "reset-pw") {
      if (window.confirm("تعيين كلمة مرور جديدة لهذا الطالب؟ ستتوقف القديمة عن العمل.")) resetPw(el.dataset.id);
    } else if (a === "delete-student") {
      if (!window.confirm("حذف حساب الطالب ونتائجه نهائياً؟")) return;
      Store.deleteUser(el.dataset.id); location.hash = "#/students"; toast("تم حذف الطالب.");
    } else if (a === "export") {
      download("manara-backup-" + new Date().toISOString().slice(0, 10) + ".json", JSON.stringify(Store.exportAll()), "application/json");
    } else if (a === "import-pick") { $("importInput").click(); }
    else if (a === "logout") { Store.logout(); location.href = "index.html"; }
  });
  view.addEventListener("submit", (e) => {
    e.preventDefault();
    if (e.target.id === "genForm") startGenerate(e.target);
    else if (e.target.id === "addForm") createStudents();
    else if (e.target.id === "pwForm") changePw();
  });
  view.addEventListener("input", (e) => { if (e.target.id === "stSearch") refreshTable(); });
  view.addEventListener("change", (e) => {
    if (e.target.id === "stSort") refreshTable();
    else if (e.target.id === "pdfInput") setFile(e.target.files[0]);
    else if (e.target.id === "importInput") {
      const f = e.target.files[0]; e.target.value = "";
      if (!f) return;
      if (f.size > 20 * 1024 * 1024) { toast("الملف كبير جداً."); return; }
      f.text().then((txt) => {
        const data = JSON.parse(txt);
        if (!window.confirm("ستحل هذه النسخة محل كل البيانات الحالية في هذا المتصفح (الحسابات والنتائج والاختبارات). المتابعة؟")) return;
        Store.importAll(data);
        Store.logout();
        location.href = "index.html#login";
      }).catch((err) => toast(err instanceof SyntaxError ? "الملف ليس JSON صالحاً." : (err && err.message) || "تعذّرت الاستعادة."));
    } else if (e.target.name === "topics") {
      const chip = e.target.closest("[data-chip]");
      if (chip) chip.classList.toggle("on", e.target.checked);
      const n = view.querySelectorAll('input[name="topics"]:checked').length;
      const c = $("exCount");
      if (c) c.max = String(Math.max(1, n * 3));
    }
  });
  ["dragover", "dragleave", "drop"].forEach((type) => view.addEventListener(type, (e) => {
    const z = e.target.closest && e.target.closest("#dropZone");
    if (!z) return;
    e.preventDefault();
    z.classList.toggle("over", type === "dragover");
    if (type === "drop" && e.dataTransfer.files.length) setFile(e.dataTransfer.files[0]);
  }));
  // منع فتح الملف في المتصفح إن أُسقط خارج المنطقة
  ["dragover", "drop"].forEach((t) => window.addEventListener(t, (e) => { if (!(e.target.closest && e.target.closest("#dropZone"))) e.preventDefault(); }));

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

  $("sdUserName").textContent = me.name;
  $("sdAvatar").textContent = me.name.trim().charAt(0);
  window.addEventListener("hashchange", render);
  render();
})();
