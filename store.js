/* مدارس منارة الأنجال الأهلية — طبقة البيانات المشتركة (store.js)
   تحفظ كل شيء في localStorage داخل متصفح هذا الجهاز فقط: الحسابات، تقدّم الطلاب، الاختبارات.
   مهم: هذه مرحلة انتقالية. البيانات لا تنتقل بين الأجهزة، وحماية كلمات المرور هنا شكلية
   (أي شخص يفتح أدوات المتصفح يصل للبيانات). عند الاستضافة تُستبدل هذه الطبقة بـ Supabase،
   وكل صفحات الموقع تتعامل معها عبر الكائن Store فقط، فيبقى الاستبدال محصوراً في هذا الملف. */
(function (w) {
  "use strict";

  const P = "manara_";
  const K = { users: P + "users_v1", exams: P + "exams_v1", progress: P + "progress_v1" };
  const SESSION = P + "session_v1"; // sessionStorage: يُمسح بإغلاق التبويب (أنسب لأجهزة المدرسة المشتركة)
  const LESSON_COUNT = 22; // 12 درساً كمياً + 10 لفظية (يجب أن يطابق LESSONS في student.js)
  const mem = {};

  /* ---------- تخزين آمن الأعطال ---------- */
  function read(store, key, def) {
    try { const raw = store.getItem(key); if (raw !== null) return JSON.parse(raw); } catch (e) { /* نكمل بالذاكرة */ }
    return key in mem ? JSON.parse(mem[key]) : def;
  }
  function write(store, key, val) {
    const raw = JSON.stringify(val);
    mem[key] = raw;
    try { store.setItem(key, raw); return true; } catch (e) { return false; }
  }
  const ls = () => w.localStorage;
  const ss = () => w.sessionStorage;
  const get = (k, d) => { try { return read(ls(), k, d); } catch (e) { return k in mem ? JSON.parse(mem[k]) : d; } };
  const put = (k, v) => { try { return write(ls(), k, v); } catch (e) { mem[k] = JSON.stringify(v); return false; } };

  /* ---------- كلمات المرور (PBKDF2 مع ملح لكل حساب) ---------- */
  const toHex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
  const fromHex = (h) => new Uint8Array(h.match(/../g).map((x) => parseInt(x, 16)));
  async function hashPw(pw, saltHex) {
    if (!w.crypto || !w.crypto.subtle) throw new Error("no-crypto");
    const key = await w.crypto.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveBits"]);
    const bits = await w.crypto.subtle.deriveBits({ name: "PBKDF2", salt: fromHex(saltHex), iterations: 100000, hash: "SHA-256" }, key, 256);
    return toHex(bits);
  }
  const newSalt = () => toHex(w.crypto.getRandomValues(new Uint8Array(16)));
  const newId = () => "u" + Date.now().toString(36) + toHex(w.crypto.getRandomValues(new Uint8Array(3)));

  /* ---------- الحسابات ---------- */
  const users = () => get(K.users, []).filter((u) => u && u.id && u.username);
  const saveUsers = (list) => put(K.users, list);
  const norm = (s) => String(s || "").trim().toLowerCase();
  const userById = (id) => users().find((u) => u.id === id) || null;
  const userByName = (n) => users().find((u) => u.username === norm(n)) || null;
  const hasTrainer = () => users().some((u) => u.role === "trainer");

  async function createUser(o) {
    const name = String(o.name || "").trim();
    const username = norm(o.username);
    const password = String(o.password || "");
    if (name.length < 2 || name.length > 60) throw new Error("الاسم يجب أن يكون بين حرفين و60 حرفاً.");
    if (!/^[a-z0-9_.]{3,20}$/.test(username)) throw new Error("اسم المستخدم: من 3 إلى 20 خانة، حروف إنجليزية صغيرة وأرقام و (_) و (.) فقط.");
    if (password.length < 6) throw new Error("كلمة المرور يجب ألا تقل عن 6 خانات.");
    if (userByName(username)) throw new Error("اسم المستخدم مستخدم من قبل.");
    if (o.role === "trainer" && hasTrainer()) throw new Error("يوجد حساب مدرّب بالفعل.");
    const salt = newSalt();
    const u = { id: newId(), role: o.role === "trainer" ? "trainer" : "student", name, username, salt, hash: await hashPw(password, salt), createdAt: Date.now() };
    const list = users(); list.push(u); saveUsers(list);
    return u;
  }
  async function verify(username, password) {
    const u = userByName(username);
    if (!u) { await hashPw(String(password || ""), "00".repeat(16)); return null; } // زمن متقارب
    return (await hashPw(String(password || ""), u.salt)) === u.hash ? u : null;
  }
  async function setPassword(id, password) {
    if (String(password).length < 6) throw new Error("كلمة المرور يجب ألا تقل عن 6 خانات.");
    const list = users(); const u = list.find((x) => x.id === id);
    if (!u) throw new Error("الحساب غير موجود.");
    u.salt = newSalt(); u.hash = await hashPw(String(password), u.salt);
    saveUsers(list);
  }
  function deleteUser(id) {
    saveUsers(users().filter((u) => u.id !== id));
    const p = get(K.progress, {}); delete p[id]; put(K.progress, p);
  }

  /* ---------- الجلسة ---------- */
  function session() {
    let id = null;
    try { id = read(ss(), SESSION, null); } catch (e) { id = SESSION in mem ? JSON.parse(mem[SESSION]) : null; }
    return id ? userById(id) : null;
  }
  const login = (u) => { try { write(ss(), SESSION, u.id); } catch (e) { mem[SESSION] = JSON.stringify(u.id); } };
  const logout = () => { delete mem[SESSION]; try { ss().removeItem(SESSION); } catch (e) { /* لا شيء */ } };

  /* ---------- تقدّم الطلاب ---------- */
  const emptyProgress = () => ({ done: [], attempts: [], last: 0 });
  function progress(uid) {
    const p = get(K.progress, {})[uid];
    return p && Array.isArray(p.done) && Array.isArray(p.attempts) ? JSON.parse(JSON.stringify(p)) : emptyProgress();
  }
  function saveProgress(uid, p) {
    const all = get(K.progress, {});
    all[uid] = { done: p.done, attempts: p.attempts.slice(0, 200), last: Date.now() };
    return put(K.progress, all);
  }

  /* ---------- الاختبارات ---------- */
  const exams = () => get(K.exams, []).filter((e) => e && e.id && Array.isArray(e.qs));
  const saveExams = (list) => put(K.exams, list);
  const publishedExams = () => exams().filter((e) => e.status === "published" && e.qs.length);

  /* ---------- نسخة احتياطية (لنقل البيانات بين الأجهزة يدوياً) ---------- */
  const exportAll = () => ({ app: "manara", version: 1, exportedAt: Date.now(), users: users(), exams: exams(), progress: get(K.progress, {}) });
  function importAll(d) {
    if (!d || d.app !== "manara" || !Array.isArray(d.users) || !Array.isArray(d.exams) || typeof d.progress !== "object" || d.progress === null) throw new Error("الملف ليس نسخة احتياطية صالحة.");
    const okUser = (u) => u && typeof u.id === "string" && typeof u.username === "string" && (u.role === "trainer" || u.role === "student") && typeof u.hash === "string" && typeof u.salt === "string" && typeof u.name === "string";
    if (!d.users.every(okUser)) throw new Error("بيانات الحسابات في الملف غير صالحة.");
    if (!d.users.some((u) => u.role === "trainer")) throw new Error("النسخة لا تحتوي حساب المدرّب.");
    saveUsers(d.users); saveExams(d.exams); put(K.progress, d.progress);
  }

  w.Store = { LESSON_COUNT, users, userById, userByName, hasTrainer, createUser, verify, setPassword, deleteUser, session, login, logout, progress, saveProgress, exams, saveExams, publishedExams, exportAll, importAll };
})(window);
