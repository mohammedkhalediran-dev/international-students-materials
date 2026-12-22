/* js/msgx.js — مشترك بين دردشة الكورس (chat.js) والرسائل الخاصة (dm.js):
   التحديث الفوري (انتظار طويل على /api/msg/wait)، «يكتب الآن»، «متصل/آخر ظهور»، التفاعلات، الصور، والرسالة المثبتة.
   كل نص مستخدم يُكتب textContent فقط. */
(function () {
  "use strict";
  var IMG = "[[img]]";
  var REACTIONS = ["👍", "❤️", "😂", "🔥", "👏", "😮", "😢", "🙏"];
  function t(s) { return window.I18N && I18N.t ? I18N.t(s) : s; }
  function el(tag, cls, text) { return MS.el(tag, cls, text); }
  function loc() { return MS.lang === "en" ? "en-GB" : MS.lang === "fa" ? "fa" : "ar"; }
  function post(path, body) {
    return fetch("api/" + path, { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, j: j }; }); }, function () { return { status: 0, j: {} }; });
  }

  /* ---------- التحديث الفوري ----------
     o.target() ← "room=3" أو "peer=12" أو "" (القائمة فقط). o.onChange / o.onInbox / o.onTyping(أسماء، أرقام) / o.onPresence({online,lastSeen}) */
  function live(o) {
    var ctl = null, seq = 0, v = null, inbox = null, ty = "", bad = 0, timer = null, on = false;
    function next(ms) { clearTimeout(timer); timer = setTimeout(loop, ms); }
    function loop() {
      if (document.hidden || !on) return;
      var my = ++seq, tgt = o.target();
      ctl = window.AbortController ? new AbortController() : null;
      var qs = (tgt ? tgt + "&" : "") + (v === null ? "" : "v=" + v + "&") + (inbox === null ? "" : "inbox=" + inbox + "&") + "ty=" + ty;
      fetch("api/msg/wait?" + qs, { credentials: "same-origin", signal: ctl ? ctl.signal : undefined }).then(function (r) {
        if (!r.ok) { var e = new Error("http"); e.status = r.status; throw e; }
        return r.json();
      }).then(function (j) {
        if (my !== seq) return;
        bad = 0; api.ok = true;
        var ch = v !== null && String(j.v) !== String(v), ib = inbox !== null && String(j.inbox) !== String(inbox), first = v === null;
        v = j.v; inbox = j.inbox; ty = (j.typers || []).join(",");
        if (o.onTyping) o.onTyping(j.typing || [], j.typers || []);
        if (o.onPresence && j.lastSeen !== undefined) o.onPresence(j);
        if (ch || first) o.onChange(first);
        if (ib && o.onInbox) o.onInbox();
        next(40);
      }).catch(function (e) {
        if (my !== seq || (e && e.name === "AbortError")) return;
        api.ok = false; bad++;
        if (e && (e.status === 401 || e.status === 403 || e.status === 404)) return; // الاستعلام الدوري يكفي
        next(Math.min(60000, 2000 * Math.pow(2, bad)));
      });
    }
    function stop() { on = false; seq++; clearTimeout(timer); if (ctl) try { ctl.abort(); } catch (e) { /* انتهى */ } }
    function restart() { stop(); on = true; v = null; ty = ""; if (o.onTyping) o.onTyping([], []); loop(); }
    document.addEventListener("visibilitychange", function () { if (document.hidden) { var was = on; stop(); on = was; } else if (on) { seq++; loop(); } });
    window.addEventListener("online", function () { if (on) { bad = 0; seq++; loop(); } });
    var api = { ok: false, restart: restart, stop: stop };
    return api;
  }

  /* إشارة الكتابة: مرة كل 4 ثوانٍ على الأكثر، وتبدأ بعد حرفين */
  function typing(input, target) {
    var last = 0, key = "";
    input.addEventListener("input", function () {
      var g = target(), k = JSON.stringify(g), now = Date.now();
      if (!g || input.value.trim().length < 2 || (k === key && now - last < 4000)) return;
      last = now; key = k; post("msg/typing", g);
    });
    return { reset: function () { last = 0; } };
  }
  function typingText(names, group) { return !names.length ? "" : group ? (names.length > 1 ? names.length.toLocaleString(loc()) + " " + t("يكتبون الآن…") : names[0] + " " + t("يكتب الآن…")) : t("يكتب الآن…"); }
  function lastSeenText(p) {
    if (p.online) return t("متصل الآن");
    if (!p.lastSeen) return "";
    var m = Math.max(1, Math.round((Date.now() - p.lastSeen) / 60000)), s;
    try { var f = new Intl.RelativeTimeFormat(loc(), { numeric: "auto" }); s = m < 60 ? f.format(-m, "minute") : m < 1440 ? f.format(-Math.round(m / 60), "hour") : f.format(-Math.round(m / 1440), "day"); }
    catch (e) { s = new Date(p.lastSeen).toLocaleDateString(loc()); }
    return t("آخر ظهور") + " " + s;
  }

  /* ---------- التفاعلات ---------- */
  function react(kind, id, emoji, done) { post("msgx/react", { kind: kind, id: id, emoji: emoji }).then(function (r) { if (r.status === 200) done(r.j.rx); else done(null, r); }); }
  function toggled(rx, e) { // توقّع محلي قبل رد الخادم
    var out = [], had = false;
    (rx || []).forEach(function (x) { var n = x[1], me = x[2]; if (me) { n--; if (x[0] === e) had = true; me = 0; } if (x[0] === e && !had) { n++; me = 1; } if (n > 0) out.push([x[0], n, me]); });
    if (!had && !out.some(function (x) { return x[0] === e; })) out.push([e, 1, 1]);
    return out;
  }
  /* o: {kind, id, rx, set(rx), fail(r)} */
  function pick(o, emoji) {
    var before = o.rx;
    o.set(toggled(before, emoji));
    react(o.kind, o.id, emoji, function (rx, bad) { o.set(rx || before); if (bad && o.fail) o.fail(bad); });
  }
  function rxRow(o) {
    var row = el("div", "mx-rx"); row.setAttribute("data-i18n-skip", "");
    (o.rx || []).forEach(function (x) {
      var b = el("button", "mx-rx-b" + (x[2] ? " is-me" : "")); b.type = "button"; b.setAttribute("aria-pressed", String(!!x[2])); b.setAttribute("aria-label", x[0] + " " + x[1]);
      b.appendChild(el("span", "", x[0])); if (x[1] > 1) b.appendChild(el("small", "", x[1].toLocaleString(loc())));
      b.addEventListener("click", function (e) { e.stopPropagation(); pick(o, x[0]); });
      row.appendChild(b);
    });
    return row;
  }
  /* شريط الإيموجي أعلى قائمة الرسالة */
  function rxBar(o, close) {
    var bar = el("div", "mx-bar"); bar.setAttribute("role", "group"); bar.setAttribute("aria-label", t("تفاعل")); bar.setAttribute("data-i18n-skip", "");
    REACTIONS.forEach(function (e) {
      var mine = (o.rx || []).some(function (x) { return x[0] === e && x[2]; });
      var b = el("button", "mx-bar-b" + (mine ? " is-me" : ""), e); b.type = "button"; b.setAttribute("aria-label", e);
      b.addEventListener("click", function () { close(); pick(o, e); });
      bar.appendChild(b);
    });
    return bar;
  }
  function same(a, b) { return JSON.stringify(a || []) === JSON.stringify(b || []); }

  /* ---------- الصور ---------- */
  function parseImg(line) { try { var o = JSON.parse(line); return o && /^([0-9a-f]{32}|blob:.+)$/.test(o.id) ? o : null; } catch (e) { return null; } }
  function photoUrl(id) { return String(id).indexOf("blob:") === 0 ? id : "api/msgx/photo/" + id; }
  function photoBox(p) {
    var b = el("button", "mx-photo"); b.type = "button"; b.setAttribute("aria-label", t("عرض الصورة"));
    var w = Math.max(1, Number(p.w) || 4), h = Math.max(1, Number(p.h) || 3), r = Math.min(Math.max(w / h, 0.6), 2.2);
    b.style.setProperty("--ar", String(r));
    var im = el("img"); im.alt = t("صورة"); im.decoding = "async"; im.src = photoUrl(p.id);
    im.addEventListener("load", function () { b.classList.add("is-on"); });
    im.addEventListener("error", function () { b.classList.add("is-bad"); b.textContent = t("الصورة غير متاحة."); });
    b.appendChild(im);
    b.addEventListener("click", function (e) { e.stopPropagation(); if (!b.classList.contains("is-bad")) view(im.src); });
    return b;
  }
  function view(src) {
    var back = document.activeElement, v = el("div", "mx-view"); v.setAttribute("role", "dialog"); v.setAttribute("aria-modal", "true"); v.setAttribute("aria-label", t("صورة"));
    var im = el("img"); im.src = src; im.alt = t("صورة"); v.appendChild(im);
    var x = el("button", "mx-view-x", "✕"); x.type = "button"; x.setAttribute("aria-label", t("إغلاق")); v.appendChild(x);
    function close() { v.remove(); document.removeEventListener("keydown", key, true); if (back && back.focus) back.focus({ preventScroll: true }); }
    function key(e) { if (e.key === "Escape") { e.stopPropagation(); close(); } }
    v.addEventListener("click", function (e) { if (e.target === im) im.classList.toggle("is-zoom"); else close(); });
    document.addEventListener("keydown", key, true);
    document.body.appendChild(v); x.focus();
  }
  /* تصغير على الجهاز: أطول ضلع 1280 ثم أصغر حتى تصير تحت 400 كيلوبايت (يحذف أيضاً بيانات الموقع من الصورة) */
  function shrink(file) {
    return new Promise(function (ok, bad) {
      var url = URL.createObjectURL(file), im = new Image();
      im.onerror = function () { URL.revokeObjectURL(url); bad(new Error("bad_image")); };
      im.onload = function () {
        var side = 1280, q = 0.82;
        (function step() {
          var k = Math.min(1, side / Math.max(im.naturalWidth, im.naturalHeight)), w = Math.max(1, Math.round(im.naturalWidth * k)), h = Math.max(1, Math.round(im.naturalHeight * k));
          var c = document.createElement("canvas"); c.width = w; c.height = h;
          var g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.drawImage(im, 0, 0, w, h);
          c.toBlob(function (b) {
            c.width = c.height = 0;
            if (!b) { URL.revokeObjectURL(url); bad(new Error("bad_image")); return; }
            if (b.size > 400 * 1024 && side > 500) { side = Math.round(side * 0.8); q = Math.max(0.6, q - 0.06); step(); return; }
            URL.revokeObjectURL(url); ok({ blob: b, w: w, h: h });
          }, "image/jpeg", q);
        })();
      };
      im.src = url;
    });
  }
  var PHOTO_ERR = { photo_limit: "وصلت إلى حد الصور اليومي (30 صورة).", storage_full: "مساحة الصور ممتلئة حالياً. أخبر المشرف.", muted: "أنت مكتوم مؤقتاً.", bad_image: "تعذر قراءة هذه الصورة.", too_big: "الصورة كبيرة جداً." };
  function upload(p) {
    return fetch("api/msgx/photo?w=" + p.w + "&h=" + p.h, { method: "POST", credentials: "same-origin", headers: { "content-type": "image/jpeg" }, body: p.blob })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (r.status !== 201) throw new Error(PHOTO_ERR[j.error] || "تعذر رفع الصورة، حاول مرة أخرى."); return j.id; }); }, function () { throw new Error("تعذر الاتصال، تحقق من الإنترنت."); });
  }
  function choose(cb) {
    var i = el("input"); i.type = "file"; i.accept = "image/*"; i.className = "visually-hidden"; i.tabIndex = -1;
    i.addEventListener("change", function () { var f = i.files && i.files[0]; i.remove(); if (f) cb(f); });
    i.addEventListener("cancel", function () { i.remove(); });
    document.body.appendChild(i); i.click();
  }
  function onPaste(input, cb) {
    input.addEventListener("paste", function (e) {
      var fs = e.clipboardData && e.clipboardData.files; if (!fs) return;
      for (var k = 0; k < fs.length; k++) if (/^image\//.test(fs[k].type)) { e.preventDefault(); cb(fs[k]); return; }
    });
  }
  /* نافذة معاينة قبل الإرسال: الصورة وتعليق وزر إرسال. send({blob,w,h}, caption) */
  function compose(file, caption, send, fail) {
    shrink(file).then(function (p) {
      var url = URL.createObjectURL(p.blob), s = el("div", "mx-comp"); s.setAttribute("role", "dialog"); s.setAttribute("aria-modal", "true"); s.setAttribute("aria-label", t("إرسال صورة"));
      var box = el("div", "mx-comp-box"), head = el("div", "mx-comp-head"); head.appendChild(el("strong", "", "إرسال صورة"));
      var x = el("button", "mx-comp-x", "✕"); x.type = "button"; x.setAttribute("aria-label", t("إلغاء")); head.appendChild(x); box.appendChild(head);
      var im = el("img"); im.src = url; im.alt = t("صورة"); box.appendChild(im);
      var f = el("form", "mx-comp-form"), c = el("input", "mx-comp-cap"); c.type = "text"; c.maxLength = 900; c.value = caption || ""; c.placeholder = t("أضف تعليقاً…"); c.setAttribute("aria-label", t("أضف تعليقاً…")); c.setAttribute("dir", "auto");
      var go = el("button", "mx-comp-go", "إرسال"); go.type = "submit"; f.appendChild(c); f.appendChild(go); box.appendChild(f); s.appendChild(box);
      function close(keep) { s.remove(); document.removeEventListener("keydown", key, true); if (!keep) URL.revokeObjectURL(url); }
      function key(e) { if (e.key === "Escape") { e.stopPropagation(); close(); } }
      x.addEventListener("click", function () { close(); });
      s.addEventListener("click", function (e) { if (e.target === s) close(); });
      f.addEventListener("submit", function (e) { e.preventDefault(); close(true); p.url = url; send(p, c.value.trim()); });
      document.addEventListener("keydown", key, true);
      document.body.appendChild(s); go.focus({ preventScroll: true });
    }, function () { fail(PHOTO_ERR.bad_image); });
  }

  /* ---------- الرسالة المثبتة: شريط أعلى المحادثة ---------- */
  function pinBar(box, o) { // o: {pin, canUnpin, jump(id), unpin(id)}
    var k = o.pin ? o.pin.id + "|" + o.pin.t + "|" + (o.canUnpin ? 1 : 0) : "";
    if (box.dataset.k === k) return;
    box.dataset.k = k; box.textContent = ""; box.hidden = !o.pin;
    if (!o.pin) return;
    var b = el("button", "mx-pin-b"); b.type = "button";
    b.appendChild(el("strong", "", "رسالة مثبتة"));
    var s = el("span", "", o.pin.t); s.setAttribute("dir", "auto"); s.setAttribute("data-i18n-skip", ""); b.appendChild(s);
    b.addEventListener("click", function () { o.jump(o.pin.id); }); box.appendChild(b);
    if (o.canUnpin) { var x = el("button", "mx-pin-x", "✕"); x.type = "button"; x.setAttribute("aria-label", t("إلغاء التثبيت")); x.addEventListener("click", function () { o.unpin(o.pin.id); }); box.appendChild(x); }
  }
  function pin(kind, id, on) { return post("msgx/pin", { kind: kind, id: id, on: on }); }

  window.MsgX = { IMG: IMG, live: live, typing: typing, typingText: typingText, lastSeenText: lastSeenText, rxRow: rxRow, rxBar: rxBar, same: same, parseImg: parseImg, photoBox: photoBox, choose: choose, onPaste: onPaste, compose: compose, upload: upload, pinBar: pinBar, pin: pin };
})();
