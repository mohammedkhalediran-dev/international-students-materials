/* يحفظ صفحات الموقع والملفات التي تفتحها لتعمل بلا إنترنت */
var V = "medixa-cv252";
var SHELL = [
  "anatomy/",
  "assets/apple-touch-icon.png",
  "assets/brain-pearl.webp",
  "assets/icon-192.png",
  "assets/lab/still.webp",
  "assets/logo.png",
  "assets/medical-thorax.webp",
  "assistant.html",
  "chat.html",
  "course.html",
  "css/ai-modal.css?v=ts248",
  "css/chat.css?v=ra159",
  "css/convert.css?v=cv174",
  "css/dafter.css?v=ly188",
  "css/dm.css?v=kb250",
  "css/exams.css?v=ex96",
  "css/fonts.css?v=fnt102",
  "css/grades.css?v=pf1",
  "css/login.css?v=fnt102",
  "css/login.css?v=ft236",
  "css/medical-banner.css?v=bnr170",
  "css/motion.css?v=side66c",
  "css/msgx.css?v=cv252",
  "css/planner.css?v=pl170",
  "css/profile.css?v=ra159",
  "css/report.css?v=rep23",
  "css/semester.css?v=step58",
  "css/studio-annotations.css?v=ink2",
  "css/studio-compact.css?v=pt203",
  "css/studio-extras.css?v=ap221",
  "css/studio-objects.css?v=shp194",
  "css/studio-questions.css?v=q3",
  "css/studio-search.css?v=ink2",
  "css/studio-settings.css?v=sb191",
  "css/studio-textactions.css?v=tr219",
  "css/studio-textbox.css?v=sn218",
  "css/studio.css?v=hl190",
  "css/study-mode-v5.css",
  "css/study-suite-v85.css",
  "css/style.css?v=ts248",
  "css/timetable.css?v=dk163",
  "css/tour.css?v=tour173",
  "css/workspace.css?v=qb6",
  "dafter.html",
  "data/bank/index.js?v=qb4",
  "data/courses.js?v=ts248",
  "dm.html",
  "exams.html",
  "fonts/ibm-plex-sans-arabic-400-arabic.woff2",
  "grades.html",
  "index.html",
  "js/ai-chat.js?v=ts248",
  "js/anki-scheduler.js",
  "js/app.js?v=dk168",
  "js/assistant-page.js?v=ai183",
  "js/auth.js?v=qb1",
  "js/bank-core.js?v=qb2",
  "js/bank.js?v=qb7",
  "js/call.js?v=cv252",
  "js/chat.js?v=cv251",
  "js/convert.js?v=go195",
  "js/dafter.js?v=of235",
  "js/delete-account.js?v=ai216",
  "js/dm.js?v=cv251",
  "js/exams-home.js?v=lz105",
  "js/exams.js?v=dk164",
  "js/grades.js?v=step66",
  "js/home.js?v=dk162",
  "js/i18n.js?v=cv251",
  "js/lab-card.js?v=lab129",
  "js/login-i18n.js?v=ft233",
  "js/login.js?v=ft233",
  "js/medical-banner.js?v=tour173",
  "js/motion.js?v=vt186",
  "js/msgx.js?v=cv252",
  "js/my-course.js?v=tour173",
  "js/nav.js?v=tour173",
  "js/offline-auto.js?v=of235",
  "js/pdf-raster-manifest.js",
  "js/pdf-sync-core.js?v=step63",
  "js/pdf-sync.js?v=img66",
  "js/pdf-viewer.js?v=net104",
  "js/planner.js?v=pl170",
  "js/profile-form.js?v=step63",
  "js/profile.js?v=ra159",
  "js/publish.js?v=cv176",
  "js/questions.js?v=qb1",
  "js/quick.js?v=pl170",
  "js/report-problem.js?v=rep23",
  "js/studio-assets.js?v=img66",
  "js/studio-assistant.js?v=ap221",
  "js/studio-compact.js?v=nw65b",
  "js/studio-core.js?v=sn218",
  "js/studio-ink.js?v=sn218",
  "js/studio-laser.js?v=pt203",
  "js/studio-mt.js?v=tr219",
  "js/studio-panels.js?v=compact1",
  "js/studio-questions.js?v=q2",
  "js/studio-reader.js?v=nav142",
  "js/studio-search.js?v=ink2",
  "js/studio-shell.js?v=crs163",
  "js/studio-smart.js?v=fs220",
  "js/studio-split.js?v=studio4",
  "js/studio-tabs.js?v=crs163",
  "js/studio-textbox.js?v=sn218",
  "js/studio-timer.js?v=pt203",
  "js/studio-toolbar.js?v=pt203",
  "js/studio-tools.js?v=sn218",
  "js/study-backup-v87.js?v=step40",
  "js/study-dock-v91.js?v=step58",
  "js/study-enhancements.js",
  "js/study-ink-backup-v89.js",
  "js/study-mode-v5.js",
  "js/study-mode-v82.js?v=crs163",
  "js/study-occlusion-v90.js?v=step58",
  "js/study-planner-v84.js?v=step42",
  "js/study-recovery-diagnostics.js",
  "js/study-recovery-v88.js",
  "js/study-storage-guard.js?v=step42",
  "js/study-suite-v85.js?v=step58",
  "js/study-summary.js?v=step58",
  "js/study-text-cards-v92.js?v=step46",
  "js/study-timer-v83.js",
  "js/study-workspace-v86.js?v=step42",
  "js/timetable.js?v=dk164",
  "js/tools-links.js?v=sa1",
  "js/tour.js?v=tour173",
  "js/upload-names.js?v=go195",
  "js/workspace.js?v=tour173",
  "login.html",
  "manifest.webmanifest",
  "pdf-notes.html",
  "privacy.html",
  "profile.html",
  "semester.html",
  "study.html",
  "terms.html",
  "timetable.html",
  "workspace.html",
  "workspace.html?view=help",
  "workspace.html?view=lectures",
  "workspace.html?view=questions",
  "workspace.html?view=search",
  "workspace.html?view=settings",
  "workspace.html?view=tools"
];
var FONTS = [
  "vendor/pdfjs/standard_fonts/FoxitDingbats.pfb",
  "vendor/pdfjs/standard_fonts/FoxitFixed.pfb",
  "vendor/pdfjs/standard_fonts/FoxitFixedBold.pfb",
  "vendor/pdfjs/standard_fonts/FoxitFixedBoldItalic.pfb",
  "vendor/pdfjs/standard_fonts/FoxitFixedItalic.pfb",
  "vendor/pdfjs/standard_fonts/FoxitSerif.pfb",
  "vendor/pdfjs/standard_fonts/FoxitSerifBold.pfb",
  "vendor/pdfjs/standard_fonts/FoxitSerifBoldItalic.pfb",
  "vendor/pdfjs/standard_fonts/FoxitSerifItalic.pfb",
  "vendor/pdfjs/standard_fonts/FoxitSymbol.pfb",
  "vendor/pdfjs/standard_fonts/LICENSE_FOXIT",
  "vendor/pdfjs/standard_fonts/LICENSE_LIBERATION",
  "vendor/pdfjs/standard_fonts/LiberationSans-Bold.ttf",
  "vendor/pdfjs/standard_fonts/LiberationSans-BoldItalic.ttf",
  "vendor/pdfjs/standard_fonts/LiberationSans-Italic.ttf",
  "vendor/pdfjs/standard_fonts/LiberationSans-Regular.ttf"
];
/* مكتبات القارئ (مستضافة على الموقع نفسه): تُحفظ في الخلفية بعد التثبيت دون تعطيله، وتبقى في الحفظ الدائم */
var LATE = [
  "vendor/pdfjs/pdf.min.js",
  "vendor/pdfjs/pdf.worker.min.js",
  "vendor/pdf-lib.min.js"
];
/* ===== إنترنت ضعيف (2026-12-09، إيران + VPN) =====
   الحفظ الدائم S: ملفات ثابتة بأرقام إصدار (?v=) وصور وخطوط ومكتبات؛ لا يُمسح عند كل إصدار فلا يُعاد تنزيلها.
   حفظ الصفحات V: صفحات HTML وبيانات خفيفة؛ يُمسح عند كل إصدار. حفظ التشريح A: نماذج ثلاثية الأبعاد كبيرة (غيّر اسمه إن تغيّرت ملفات اللعبة).
   الاستراتيجية: من الحفظ فوراً ثم تحديث في الخلفية (الصفحات وJS/CSS)، من الحفظ فقط للثابت الثقيل، والبيانات الحية بمهلة قصيرة ثم الحفظ. */
var S = "medixa-static-1", A = "medixa-anatomy-1";
var M = "medixa-mine-1"; // نسخ ملفات الطالب الخاصة: يملؤها js/offline-auto.js ويمسحها auth.js عند الخروج
var API_TIMEOUT = 3500; // مهلة انتظار الشبكة قبل الرجوع للنسخة المحفوظة (بيانات الجدول والامتحانات)
var HEAVY = /^\/(assets|fonts|vendor)\/|^\/anatomy\/(game|fonts)\/|\.(woff2?|ttf|pfb|bcmap|webp|png|jpe?g|svg|ico)$/i;
var VERSIONED = /\.(js|css)$/i;

function putIn(name, req, res) {
  if (!res || res.status !== 200) return Promise.resolve();
  return clean(res.clone()).then(function (r) {
    return caches.open(name).then(function (c) {
      return c.put(req, r).then(function () {
        // مختبر التشريح: الإصدار الجديد من الملف يحذف نسخه القديمة (game.js وحده 7 ميغا)
        var u = new URL(req.url);
        if (name !== A || !u.search) return;
        return c.keys().then(function (ks) {
          return Promise.all(ks.map(function (k) { var ku = new URL(k.url); return ku.pathname === u.pathname && ku.search !== u.search ? c.delete(k) : null; }));
        });
      });
    });
  }).catch(function () {});
}
function inAny(url) { return caches.match(url); }

self.addEventListener("install", function (e) {
  e.waitUntil(Promise.all([caches.open(V), caches.open(S)]).then(function (cs) {
    var pages = cs[0], stat = cs[1];
    // مكتبات القارئ وخطوطه: في الخلفية ولا تؤخّر التثبيت
    LATE.concat(FONTS).forEach(function (u) { stat.match(u).then(function (h) { return h || fetch(u).then(function (r) { return r.status === 200 ? stat.put(u, r) : null; }); }).catch(function () {}); });
    return Promise.all(SHELL.map(function (u) {
      var isStatic = /\?v=/.test(u) || HEAVY.test("/" + u.split("?")[0]);
      // الملف الثابت المحفوظ سابقاً لا يُنزَّل مرة ثانية (رقم الإصدار في رابطه)
      return (isStatic ? stat.match(u) : Promise.resolve(null)).then(function (hit) {
        if (hit) return null;
        return fetch(u, { cache: isStatic ? "no-cache" : "reload" }).then(function (res) { // no-cache: never pin a copy the browser kept from mid-deploy
          return res.status === 200 ? clean(res).then(function (r) { return (isStatic ? stat : pages).put(u, r); }) : null;
        }).catch(function () {});
      });
    }));
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== V && k !== S && k !== A && k !== M; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return pruneStatic(); }).then(function () { return self.clients.claim(); }));
});
/* من الحفظ الدائم: نحذف الإصدارات القديمة من ملف موجود في SHELL (رابط ?v= مختلف عن الحالي) */
function pruneStatic() {
  var cur = {};
  SHELL.forEach(function (u) { var p = u.split("?")[0]; cur[p] = u; });
  return caches.open(S).then(function (c) {
    return c.keys().then(function (ks) {
      return Promise.all(ks.map(function (rq) {
        var u = new URL(rq.url), key = (u.pathname + u.search).replace(/^\//, "");
        if (/^\/anatomy\/game\//.test(u.pathname)) return c.delete(rq); // صارت في حفظ التشريح A
        var want = cur[u.pathname.replace(/^\//, "")];
        return want && want !== key ? c.delete(rq) : null;
      }));
    });
  });
}
function timeoutFetch(req, ms) {
  return new Promise(function (ok, bad) {
    var done = false, t = setTimeout(function () { if (!done) { done = true; bad(new Error("timeout")); } }, ms);
    fetch(req, { cache: "no-cache" }).then(function (r) { if (!done) { done = true; clearTimeout(t); ok(r); } }, function (er) { if (!done) { done = true; clearTimeout(t); bad(er); } });
  });
}
self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== location.origin) return;
  var path = url.pathname;
  // ملفات المحاضرات المرفوعة (api/file/<id>): تُحفظ عند أول فتح وتعمل بلا إنترنت
  if (/^\/api\/file\//.test(path)) { e.respondWith(pdfFetch(req)); return; }
  // بيانات للقراءة فقط: الشبكة بمهلة قصيرة ثم آخر نسخة محفوظة (الجدول، الامتحانات، التبليغات، المرفوعات، تعديلات المواد)
  if (/^\/api\/(exams|timetable|announcements|uploads\.js|subjects\.js)$/.test(path)) {
    e.respondWith(caches.match(req).then(function (hit) {
      var net = (hit ? timeoutFetch(req, API_TIMEOUT) : fetch(req, { cache: "no-cache" })).then(function (res) { putIn(V, req, res); return res; });
      return net.catch(function () { return hit || Response.error(); });
    }));
    return;
  }
  // ملف الطالب الخاص: من نسخته المحفوظة إن وُجدت. لا يُحفظ هنا (offline-auto.js يعرف صاحب الجهاز والإعداد)
  if (/^\/api\/mine\/file\//.test(path)) { e.respondWith(caches.open(M).then(function (c) { return c.match(req.url); }).then(function (hit) { return hit || fetch(req); })); return; }
  if (/\/api\//.test(path)) return; // الحساب والمزامنة وغيرها: دائماً من الشبكة
  if (/\.pdf$/i.test(path)) { e.respondWith(pdfFetch(req)); return; }
  // نماذج مختبر التشريح الكبيرة: من الحفظ أولاً دائماً
  // قائمة الملفات والبيان تتغير مع كل استيراد: من الحفظ فوراً ثم تحديث بالخلفية
  if (/^\/anatomy\/(game\/manifest\.json|offline-files\.json)$/.test(path)) { e.respondWith(staleWhileRevalidate(req, A, e).catch(function () { return Response.error(); })); return; }
  // كل ملفات اللعبة (الشيفرة والنماذج والصور): من الحفظ أولاً دائماً، وتُحفظ في حفظ التشريح
  if (/^\/anatomy\/game\//.test(path)) { e.respondWith(cacheFirst(req, A)); return; }
  // الصور والخطوط والمكتبات: من الحفظ الدائم أولاً
  if (HEAVY.test(path)) { e.respondWith(cacheFirst(req, S)); return; }
  // JS/CSS: من الحفظ فوراً ثم تحديث خفيف في الخلفية (الرابط يحمل ?v= فنادراً يتغير)
  if (VERSIONED.test(path)) { e.respondWith(staleWhileRevalidate(req, S, e)); return; }
  // الدردشة والرسائل الخاصة تحتاج إنترنت أصلاً: الصفحة الأحدث من الشبكة، والمحفوظة إن تأخرت أو انقطع الاتصال
  if (/^\/(chat|dm)(\.html)?$/.test(path)) {
    e.respondWith(timeoutFetch(req, API_TIMEOUT).then(function (res) { putIn(V, req, res); return res; }).catch(function () { return offlineHit(req); }));
    return;
  }
  // الصفحات: من الحفظ فوراً ثم تحديث في الخلفية؛ وإن لم تُحفظ بعد فمن الشبكة
  e.respondWith(staleWhileRevalidate(req, V, e).catch(function () { return offlineHit(req); }));
});
function cacheFirst(req, name) {
  return caches.open(name).then(function (c) {
    return c.match(req).then(function (hit) {
      return hit || inAny(req.url).then(function (h2) {
        return h2 || fetch(req).then(function (res) { putIn(name, req, res); return res; });
      });
    });
  });
}
function staleWhileRevalidate(req, name, ev) {
  return caches.open(name).then(function (c) {
    return c.match(req, { ignoreSearch: name === V }).then(function (hit) {
      var net = fetch(req, { cache: "no-cache" }).then(function (res) { putIn(name, req, res); return res; });
      if (hit) { if (ev && ev.waitUntil) ev.waitUntil(net.catch(function () {})); return hit; }
      return net.catch(function () { return offlineHit(req); });
    });
  });
}
/* الرد بعد تحويل (مثل /index.html ← /) لا يصلح كجواب لصفحة بلا إنترنت (المتصفح يرفضه: ERR_FAILED)؛ نحفظ نسخة نظيفة منه */
function clean(res) {
  if (!res.redirected) return Promise.resolve(res);
  return res.clone().blob().then(function (b) { return new Response(b, { status: 200, statusText: "OK", headers: { "content-type": res.headers.get("content-type") || "text/html; charset=utf-8" } }); });
}
/* ملف PDF: من الحفظ أولاً، وإلا يُجلب كاملاً (حتى لو طلب القارئ جزءاً منه) ويُحفظ، فيعمل بعدها بلا إنترنت */
function pdfFetch(req) {
  return caches.match(req.url).then(function (hit) {
    if (hit) return hit;
    return fetch(req.url, { credentials: "same-origin" }).then(function (res) {
      if (res && res.status === 200) { var copy = res.clone(); caches.open(S).then(function (c) { c.put(req.url, copy); }); }
      return res;
    });
  });
}
/* نسخة محفوظة لطلب لا اتصال فيه: الرابط نفسه، أو بلا .html، أو مع .html، أو الرئيسية لصفحات التنقل */
function offlineHit(req) {
  var u = new URL(req.url), p = u.pathname, alts = [p];
  if (/\.html$/.test(p)) alts.push(p.replace(/\.html$/, "")); else if (!/\.[a-z0-9]+$/i.test(p)) alts.push(p.replace(/\/$/, "") + ".html");
  if (p === "/" || p === "") alts.push("/index.html");
  if (/\/$/.test(p)) alts.push(p + "index.html");
  var i = 0;
  function next() {
    if (i >= alts.length) return req.mode === "navigate" ? caches.match("/index.html", { ignoreSearch: true }).then(function (h) { return h || Response.error(); }) : Promise.resolve(Response.error());
    return caches.match(new Request(u.origin + alts[i++]), { ignoreSearch: true }).then(function (hit) { return hit || next(); });
  }
  return next();
}

/* Step 49: إشعارات الموقع (Web Push) — الرسالة مشفّرة من الخادم: {title, body, url, tag}
   Step 52 (اختياري في الرسالة): category, course, actions [{action, title, url}], count, ts.
   شكل الإشعار نفسه يحدده نظام الجهاز؛ هنا نختار الأيقونة والشارة والنص والأزرار فقط.
   الأزرار تظهر حيث يدعمها النظام (Android وChrome/Edge على الكمبيوتر)؛ في iPhone/iPad وSafari لا تظهر،
   والضغط على الإشعار نفسه يفتح الوجهة نفسها (البديل العامل). */
function notifyOptions(m) {
  var acts = Array.isArray(m.actions) ? m.actions.filter(function (a) { return a && a.action && a.title && a.url; }).slice(0, 2) : [];
  var max = (self.Notification && self.Notification.maxActions) || 0;
  var o = {
    body: m.body || "",
    tag: m.tag || "medixa",
    icon: "assets/icon-192.png",
    badge: "assets/notify-badge.png", // Android: شارة أحادية اللون في شريط الحالة
    lang: "ar",
    dir: "rtl",
    timestamp: typeof m.ts === "number" ? m.ts : Date.now(),
    renotify: false, // تحديث إشعار المادة نفسها (تجميع) يحلّ محل السابق بلا صوت جديد
    data: { url: m.url || "index.html", actions: {} }
  };
  acts.forEach(function (a) { o.data.actions[a.action] = a.url; });
  if (max > 0 && acts.length) o.actions = acts.slice(0, max).map(function (a) { return { action: a.action, title: a.title }; });
  return o;
}
self.addEventListener("push", function (e) {
  var m = {};
  try { m = e.data ? e.data.json() : {}; } catch (err) { m = { title: "Medixa", body: e.data ? e.data.text() : "" }; }
  e.waitUntil(self.registration.showNotification(m.title || "Medixa", notifyOptions(m)));
});
function safeTarget(u) {
  var t;
  try { t = new URL(u || "index.html", self.registration.scope); } catch (err) { t = null; }
  return t && t.origin === self.location.origin ? t : new URL("index.html", self.registration.scope);
}
self.addEventListener("notificationclick", function (e) {
  e.notification.close();
  var d = e.notification.data || {};
  var target = safeTarget((e.action && d.actions && d.actions[e.action]) || d.url);
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (list) {
    // نافذة مفتوحة من الموقع: ننقلها إلى الوجهة (المحاضرة نفسها) ونظهرها؛ وإن تعذّر النقل نفتح نافذة جديدة
    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      if ("focus" in c && "navigate" in c) {
        return c.focus().then(function (fc) { return (fc || c).navigate(target.href); }).catch(function () { return self.clients.openWindow(target.href); });
      }
    }
    return self.clients.openWindow(target.href);
  }));
});
