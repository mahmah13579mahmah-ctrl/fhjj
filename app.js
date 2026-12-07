/* منصة مدارس منارة الأنجال الأهلية — تفاعلات الواجهة (نموذج أولي: لا يوجد اتصال بخادم ولا حفظ لأي بيانات) */
(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);

  /* ---------- النوافذ المنبثقة: تسجيل الدخول وطلب الانضمام (واجهات تجريبية فقط) ---------- */
  let activeModal = null;
  let lastFocused = null;

  function setupModal(id, formId, messageId, doneMessage, onSubmit) {
    const el = $(id);
    if (!el) return null;
    const form = $(formId);
    const message = $(messageId);
    const defaultMessage = message ? message.textContent : "";
    if (form && message) {
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        if (onSubmit) { onSubmit(form, message); return; }
        // نموذج غير مفعّل: لا يتم إرسال أي بيانات؛ نفرّغ الحقول حتى لا تبقى في الصفحة.
        form.reset();
        message.textContent = doneMessage;
      });
    }
    el.addEventListener("click", (event) => { if (event.target === el) closeModal(); });
    el.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", closeModal));
    // إبقاء التنقل بزر Tab داخل النافذة أثناء فتحها
    el.addEventListener("keydown", (event) => {
      if (event.key !== "Tab") return;
      const items = el.querySelectorAll("button, input, [href]");
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    });
    return { el, form, message, defaultMessage };
  }

  // تسجيل الدخول: يتحقق من الحساب في Store (متصفح هذا الجهاز) ثم يفتح اللوحة المناسبة لدوره
  let loggingIn = false;
  async function handleLogin(form, message) {
    if (loggingIn) return;
    const username = form.elements.username.value;
    const password = form.elements.password.value;
    if (!username.trim() || !password) { message.textContent = "أدخل اسم المستخدم وكلمة المرور."; return; }
    loggingIn = true;
    message.textContent = "جارٍ التحقق…";
    try {
      const user = await Store.verify(username, password);
      if (!user) {
        message.textContent = "اسم المستخدم أو كلمة المرور غير صحيحة.";
        form.elements.password.value = "";
        form.elements.password.focus();
        return;
      }
      Store.login(user);
      form.reset();
      window.location.href = user.role === "trainer" ? "trainer.html" : "student.html";
    } catch (e) {
      message.textContent = e && e.message === "no-crypto"
        ? "هذا المتصفح لا يدعم التحقق الآمن. افتح الموقع عبر رابط https أو محلياً."
        : "تعذّر تسجيل الدخول. حاول مرة أخرى.";
    } finally { loggingIn = false; }
  }
  const loginModal = setupModal("loginModal", "loginForm", "loginMessage", "", handleLogin);
  const joinModal = setupModal("joinModal", "joinForm", "joinMessage",
    "نسخة تجريبية: لم يتم إرسال أو حفظ أي بيانات. سيتم تفعيل الطلبات عند ربط النموذج بقناة تواصل المدرّب.");

  function openModal(modal, event) {
    if (!modal) return;
    if (event) event.preventDefault();
    if (activeModal) closeModal(true);
    else lastFocused = document.activeElement;
    activeModal = modal;
    modal.el.classList.add("open");
    modal.el.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");
    const first = modal.el.querySelector("input");
    if (first) first.focus();
  }

  function closeModal(keepFocusState) {
    if (!activeModal) return;
    const m = activeModal;
    m.el.classList.remove("open");
    m.el.setAttribute("aria-hidden", "true");
    if (m.form) m.form.reset();
    if (m.message) m.message.textContent = m.defaultMessage;
    activeModal = null;
    if (keepFocusState === true) return; // سيُفتح نافذة أخرى فوراً
    document.body.classList.remove("modal-open");
    if (lastFocused && typeof lastFocused.focus === "function") lastFocused.focus();
  }

  const openLogin = (e) => openModal(loginModal, e);
  const openJoin = (e) => openModal(joinModal, e);

  ["loginTop", "heroLogin", "journeyLogin", "stepsLogin", "finalLogin"]
    .map($)
    .filter(Boolean)
    .forEach((button) => button.addEventListener("click", openLogin));
  document.querySelectorAll("[data-login]").forEach((el) => el.addEventListener("click", openLogin));
  document.querySelectorAll("[data-join]").forEach((el) => el.addEventListener("click", openJoin));

  // التحويل من لوحة تتطلب تسجيل الدخول (index.html#login) يفتح نافذة الدخول مباشرة
  if (window.location.hash === "#login") openModal(loginModal);

  /* ---------- قائمة الجوال ---------- */
  const mobileToggle = $("mobileToggle");
  const mainNav = $("mainNav");

  function setNav(open) {
    if (!mainNav || !mobileToggle) return;
    mainNav.classList.toggle("open", open);
    mobileToggle.setAttribute("aria-expanded", String(open));
  }

  if (mobileToggle && mainNav) {
    mobileToggle.addEventListener("click", () => setNav(!mainNav.classList.contains("open")));
    mainNav.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => setNav(false)));
    document.addEventListener("click", (event) => {
      if (!mainNav.classList.contains("open")) return;
      if (!mainNav.contains(event.target) && !mobileToggle.contains(event.target)) setNav(false);
    });
  }

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    closeModal();
    setNav(false);
  });

  /* ---------- تمييز رابط القسم الحالي في القائمة ---------- */
  if (mainNav && "IntersectionObserver" in window) {
    const links = [...mainNav.querySelectorAll("a")];
    const byId = new Map(
      links.filter((a) => a.hash && a.hash.length > 1).map((a) => [a.hash.slice(1), a])
    );
    const home = links.find((a) => !a.hash || a.hash === "#");
    const setActive = (target) => {
      links.forEach((a) => a.classList.toggle("active", a === target));
    };
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && byId.has(entry.target.id)) setActive(byId.get(entry.target.id));
        });
      },
      { rootMargin: "-35% 0px -55% 0px" }
    );
    byId.forEach((_, id) => { const el = $(id); if (el) observer.observe(el); });
    window.addEventListener("scroll", () => { if (window.scrollY < 200 && home) setActive(home); }, { passive: true });
  }
})();
