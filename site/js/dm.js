/* js/dm.js — الرسائل الخاصة بأسلوب تلغرام: قائمة محادثات + محادثة (لوحتان على الشاشة العريضة، لوحة واحدة على الصغيرة).
   dm.html?u=<رقم الحساب> يفتح المحادثة مباشرة. ✓ = أُرسلت ولم تُرَ، ✓✓ = رآها الطرف الآخر (يُحسب من dm_reads.last_read على الخادم).
   التحديث فوري عبر MsgX.live (js/msgx.js)، والاستعلام الدوري احتياط ويتوقف حين تكون الصفحة مخفية. النصوص تُكتب textContent فقط. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var el = function (tag, cls, text) { return MS.el(tag, cls, text); };
  var t = function (s) { return window.I18N && I18N.t ? I18N.t(s) : s; };
  var ERR = { pin_limit: "يمكنك تثبيت 5 محادثات فقط.", muted: "أنت مكتوم مؤقتاً.", slow_down: "تمهّل قليلاً قبل الرسالة التالية.", unauthorized: "سجّل الدخول لاستعمال الرسائل الخاصة.", not_found: "هذا الحساب غير متاح.",
    cant_message: "لا يمكنك مراسلة هذا الحساب.", you_blocked: "حظرتَ هذا الحساب. ارفع الحظر أولاً." };
  var ROLE = { admin: "مشرف", rep: "ممثل الدفعة" };
  var SVGNS = "http://www.w3.org/2000/svg";
  var GAP = 300000;          // رسائل المرسل نفسه خلال 5 دقائق تُجمَّع
  var POLL_MS = 5000;

  var me = null, peerId = null, peer = null, blocked = false, quiet = false, topped = false;
  var list = [], last = 0, since = 0, peerRead = 0, myRead = 0, openRead = 0, dividerId = 0, tseq = 0, loaded = false;
  var live = null, typer = null, pinned = null, presence = {}, typingNow = "", hasOlder = false, loadingOlder = false, polling = 0, pollAgain = false;
  var threads = [], filterQ = "";
  var vis = 0, readTimer = null, io = null;
  var queue = [], sending = false, mic = null, find = null;
  var wide = window.matchMedia("(min-width: 901px)");
  var coarse = window.matchMedia("(pointer: coarse)");

  MS.initShared(); MS.initHeader();
  $("footBottom").textContent = "© " + new Date().getFullYear() + " " + SITE.title;

  function note(text) { var n = $("dmNote"); n.textContent = text ? t(text) : ""; n.hidden = !text; }
  function api(method, path, body) {
    var o = { method: method, credentials: "same-origin", headers: {} };
    if (body !== undefined) { o.body = JSON.stringify(body); o.headers["content-type"] = "application/json"; }
    return fetch("api/dm/" + path, o).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, j: j }; }); }, function () { return { status: 0, j: {} }; });
  }
  function fail(r) { note(r.status === 401 ? ERR.unauthorized : (ERR[r.j && r.j.error] || "حدث خطأ، حاول مرة أخرى.")); }
  function i18n() { /* I18N يراقب الـDOM بنفسه ويترجم العقد المضافة؛ استدعاء apply هنا يكرّر المراقب */ }
  function hue(id) { return 1 + (Math.abs(Number(id) || 0) % 6); }
  function avatar(p, cls) {
    var a = el("span", cls + " dmh-" + hue(p.id), (String(p.name || "?").trim().charAt(0) || "?").toUpperCase());
    a.setAttribute("aria-hidden", "true");
    if (p.av) {
      var im = el("img"); im.alt = ""; im.src = "api/avatar/" + p.id + "?v=" + p.av;
      im.addEventListener("load", function () { a.textContent = ""; a.appendChild(im); });
    }
    return a;
  }
  function loc() { return MS.lang === "en" ? "en-GB" : MS.lang === "fa" ? "fa" : "ar"; }
  function clock(ms) { return new Date(ms).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }); }
  function sameDay(a, b) { return new Date(a).toDateString() === new Date(b).toDateString(); }
  function dayLabel(ms) {
    var now = Date.now();
    if (sameDay(ms, now)) return "اليوم";
    if (sameDay(ms, now - 86400000)) return "أمس";
    var o = { day: "numeric", month: "long" };
    if (new Date(ms).getFullYear() !== new Date(now).getFullYear()) o.year = "numeric";
    return new Date(ms).toLocaleDateString(loc(), o);
  }
  function listTime(ms) {
    var now = Date.now();
    if (sameDay(ms, now)) return clock(ms);
    if (now - ms < 6 * 86400000) return new Date(ms).toLocaleDateString(loc(), { weekday: "short" });
    return new Date(ms).toLocaleDateString(loc(), { day: "numeric", month: "short" });
  }

  /* ---------- أيقونة الحالة: ساعة ← ✓ ← ✓✓ ---------- */
  function svg(tag, attrs) { var n = document.createElementNS(SVGNS, tag); for (var k in attrs) n.setAttribute(k, attrs[k]); return n; }
  function tickIcon(st) {
    var s = svg("svg", { viewBox: "0 0 28 24", "aria-hidden": "true", focusable: "false" });
    if (st === "sending") { s.appendChild(svg("circle", { cx: "14", cy: "12", r: "7.5" })); s.appendChild(svg("path", { d: "M14 8v4.5l3 2" })); }
    else if (st === "failed") { s.appendChild(svg("circle", { cx: "14", cy: "12", r: "8" })); s.appendChild(svg("path", { d: "M14 7.8v5M14 16.2v.2" })); }
    else {
      if (st === "seen") s.appendChild(svg("path", { d: "M2 12.5l5 5 10.5-11" }));
      s.appendChild(svg("path", { d: "M9 12.5l5 5 10.5-11" }));
    }
    return s;
  }
  var ST_LABEL = { sending: "جارٍ الإرسال", sent: "أُرسلت", seen: "تمت المشاهدة", failed: "فشل الإرسال" };
  function tick(st) {
    var n = el("span", "dm-tick is-" + st); n.dataset.st = st;
    n.setAttribute("role", "img"); n.setAttribute("aria-label", t(ST_LABEL[st]));
    n.appendChild(tickIcon(st));
    return n;
  }
  function setTick(node, st) { if (node.dataset.st === st) return; node.className = "dm-tick is-" + st; node.dataset.st = st; node.setAttribute("aria-label", t(ST_LABEL[st])); node.textContent = ""; node.appendChild(tickIcon(st)); }
  function stOf(m) { return m.pending ? (m.failed ? "failed" : "sending") : (m.id <= peerRead ? "seen" : "sent"); }

  /* ---------- القائمة ---------- */
  function badgeOf(n) { return n > 99 ? "99+" : String(n); }
  function renderThreads() {
    var box = $("dmList"); box.textContent = "";
    var q = filterQ.trim().toLowerCase();
    var items = q ? threads.filter(function (it) { return String(it.peer.name).toLowerCase().indexOf(q) >= 0; }) : threads;
    if (!items.length) {
      var e = el("div", "dm-empty");
      if (q) e.appendChild(el("strong", "", "لا نتائج."));
      else { e.appendChild(el("strong", "", "لا محادثات بعد.")); e.appendChild(el("span", "", "ابدأ محادثة مع المشرف أو ممثل الدفعة أو زميل.")); }
      box.appendChild(e); return;
    }
    items.forEach(function (it) {
      var row = el("a", "dm-row" + (it.peer.id === peerId ? " is-active" : "")); row.href = "dm.html?u=" + it.peer.id;
      row.appendChild(avatar(it.peer, "dm-av"));
      var tx = el("span", "dm-row-txt");
      var top = el("span", "dm-row-top");
      top.appendChild(el("strong", "", it.peer.name));
      if (ROLE[it.peer.role]) top.appendChild(el("em", "dm-role", ROLE[it.peer.role]));
      if (it.quiet) { var qi = el("i", "dm-row-i"); qi.dataset.ico = "quiet"; qi.setAttribute("role", "img"); qi.setAttribute("aria-label", t("الإشعارات مكتومة")); top.appendChild(qi); }
      var tm = el("small", "dm-row-time", listTime(it.last.at)); top.appendChild(tm);
      tx.appendChild(top);
      var bot = el("span", "dm-row-bot");
      var dr = it.peer.id !== peerId && MsgX.draft("p" + it.peer.id);
      if (dr) bot.appendChild(el("span", "dm-draft", "مسودة:")); else if (it.lastMine) bot.appendChild(tick(it.lastSeen ? "seen" : "sent"));
      var snip = el("span", "dm-snip" + (it.unread ? " is-unread" : "")); snip.textContent = dr || it.last.body;
      bot.appendChild(snip);
      if (it.unread) bot.appendChild(el("span", "dm-badge", badgeOf(it.unread)));
      if (it.pin) { var pi = el("i", "dm-row-i is-pin"); pi.dataset.ico = "pin"; pi.setAttribute("role", "img"); pi.setAttribute("aria-label", t("مثبتة")); bot.appendChild(pi); }
      tx.appendChild(bot);
      row.appendChild(tx); rowMenu(row, it);
      row.addEventListener("click", function (ev) { if (ev.metaKey || ev.ctrlKey || ev.shiftKey) return; ev.preventDefault(); if (it.peer.id !== peerId) go(it.peer.id); else if (!wide.matches) setView("thread"); });
      box.appendChild(row);
    });
    i18n(box);
  }
  function loadList() {
    if (document.hidden) return Promise.resolve();
    return api("GET", "threads").then(function (r) {
      if (r.status !== 200) { if (r.status) fail(r); return; }
      me = r.j.me; note(""); threads = r.j.items || []; renderThreads(); MS.unread({ dm: threads.reduce(function (s, x) { return s + (x.unread || 0); }, 0) });
    });
  }

  /* ---------- التنقل بين القائمة والمحادثة ---------- */
  function setView(v) { $("dmApp").dataset.view = v; }
  function go(id) { history.pushState({ u: id }, "", "dm.html?u=" + id); route(); }
  function route() {
    var u = Number(new URLSearchParams(location.search).get("u")) || 0;
    if (u) openThread(u); else showList();
  }
  function showList() {
    resetThread(); setView("list");
    $("dmConv").hidden = true; $("dmEmptyPane").hidden = false;
    renderThreads(); loadList();
    if (live) live.restart();
  }
  function resetThread() {
    peerId = null; peer = null; list = []; last = 0; since = 0; peerRead = 0; myRead = 0; openRead = 0; dividerId = 0; loaded = false; blocked = false; vis = 0;
    pinned = null; presence = {}; typingNow = ""; hasOlder = false; loadingOlder = false; polling = 0; pollAgain = false; paintPin();
    clearTimeout(readTimer); readTimer = null; if (io) { io.disconnect(); io = null; }
    closeCtx(); closeMenu(); if (mic) mic.cancel(); if (find) find.close(); MsgX.stopVoice();
    if (typeof cancelBar === "function" && (replyTo || editing)) cancelBar();
  }
  function openThread(id) {
    resetThread(); peerId = id; queue = queue.filter(function (q) { return q.peer === id; });
    setView("thread"); $("dmConv").hidden = false; $("dmEmptyPane").hidden = true;
    $("log").textContent = ""; $("dmTitle").textContent = "…"; $("dmSub").textContent = "";
    var av = el("span", "dm-head-av"); av.id = "dmAv"; $("dmAv").replaceWith(av);
    $("form").hidden = false; $("dmBlocked").hidden = true; $("dmDown").hidden = true;
    setMsg(MsgX.draft(dkey())); renderThreads();
    poll(true);
    if (live) live.restart();
  }
  /* المسودة: ما كُتب ولم يُرسل يبقى لكل محادثة ويظهر في القائمة */
  function dkey() { return "p" + peerId; }
  function setMsg(v) { $("msg").value = v; grow(); }
  function clearMsg() { setMsg(""); MsgX.draft(dkey(), ""); }
  function setTop(on) { topped = !!on; $("dmPin").textContent = topped ? "إلغاء تثبيت المحادثة" : "تثبيت المحادثة"; }
  function setQuiet(q) { quiet = !!q; $("dmQuiet").textContent = quiet ? "تفعيل الإشعارات" : "كتم الإشعارات"; $("dmTitle").classList.toggle("is-quiet", quiet); }
  function applyPeer(p, b) {
    peer = p; blocked = b;
    $("dmTitle").textContent = p.name; paintSub();
    if (!$("dmAv").dataset.pid || $("dmAv").dataset.pid !== String(p.id)) { var av = avatar(p, "dm-head-av"); av.id = "dmAv"; av.dataset.pid = String(p.id); $("dmAv").replaceWith(av); }
    $("dmBlock").textContent = b ? "رفع الحظر" : "حظر";
    $("callBtn").hidden = $("videoCallBtn").hidden = b;
    $("form").hidden = b; $("dmBlocked").hidden = !b;
  }

  function paintSub() { // يكتب الآن ← متصل/آخر ظهور ← الدور
    if (!peer) return;
    var s = typingNow || (blocked ? "" : MsgX.lastSeenText(presence)) || t(ROLE[peer.role] || "طالب");
    $("dmSub").textContent = s; $("dmSub").classList.toggle("is-live", !!(typingNow || presence.online));
  }
  function paintPin() { MsgX.pinBar($("pinBar"), { pin: pinned, canUnpin: true, jump: function (id) { jumpTo(id, 10); }, unpin: function (id) { setPin(id, false); } }); }
  function setPin(id, on) { MsgX.pin("dm", id, on).then(function (r) { if (r.status === 200) poll(); else fail(r); }); }
  function rxOf(m) { return { kind: "dm", id: m.id, rx: m.rx || [], set: function (rx) { if (MsgX.same(m.rx, rx)) return; m.rx = rx || []; paintRx(m); }, fail: fail }; }
  function paintRx(m) {
    var box = $("log").querySelector('.dm-msg[data-id="' + m.id + '"] .dm-bub'); if (!box) return;
    var near = dist($("log")) < 90, old = box.querySelector(".mx-rx"); if (old) old.remove();
    if (m.rx && m.rx.length) box.appendChild(MsgX.rxRow(rxOf(m)));
    if (near) $("log").scrollTop = $("log").scrollHeight;
  }

  /* ---------- جلب الرسائل ---------- */
  function loadOlder(done, upto) {
    var f = list.filter(function (x) { return !x.pending; })[0], pid = peerId;
    if (!f || !hasOlder || loadingOlder || !loaded) { if (done) done(false); return; }
    loadingOlder = true;
    api("GET", "messages?peer=" + pid + "&before=" + f.id + (upto ? "&upto=" + upto : "")).then(function (r) {
      if (pid !== peerId) return;
      loadingOlder = false;
      if (r.status !== 200) { if (done) done(false); return; }
      hasOlder = !!r.j.older;
      var have = {}; list.forEach(function (x) { have[x.id] = 1; });
      (r.j.items || []).forEach(function (m) { if (!have[m.id]) { m.rx = (r.j.rx || {})[m.id] || []; list.push(m); } });
      list.sort(cmp);
      var log = $("log"), h0 = log.scrollHeight, t0 = log.scrollTop;
      render({ keep: true }); log.scrollTop = t0 + (log.scrollHeight - h0);
      if (done) done(true);
    });
  }
  function realMax() { var m = 0; list.forEach(function (x) { if (!x.pending && x.id > m) m = x.id; }); return m; }
  function poll(first) {
    var pid = peerId;
    if (!pid || document.hidden) return;
    if (polling === pid && !first) { pollAgain = true; return; }
    polling = pid; pollAgain = false;
    var f0 = list.filter(function (x) { return !x.pending; })[0];
    api("GET", "messages?peer=" + pid + "&after=" + last + "&since=" + since + (f0 ? "&from=" + f0.id : "")).then(function (r) {
      if (pid !== peerId) return;
      polling = 0; if (pollAgain) setTimeout(poll, 50);
      if (r.status !== 200) { if (first) { note(r.status === 404 ? ERR.not_found : "حدث خطأ، حاول مرة أخرى."); } return; }
      var j = r.j; if (first) { note(""); hasOlder = !!j.older; }
      pinned = j.pin || null; paintPin();
      me = { id: j.me }; if (j.now) since = j.now;
      var prevPeerRead = peerRead;
      peerRead = Math.max(peerRead, j.peerRead || 0);
      if (first) { myRead = openRead = j.myRead || 0; } else myRead = Math.max(myRead, j.myRead || 0);
      applyPeer(j.peer, j.blocked); setQuiet(j.quiet); setTop(j.pinned);
      var changed = false;
      (j.gone || []).forEach(function (id) { var n = list.length; list = list.filter(function (x) { return x.id !== id; }); if (list.length !== n) changed = true; });
      (j.edited || []).forEach(function (e) { list.forEach(function (x) { if (x.id === e.id && (x.body !== e.body || x.edited_at !== e.edited_at)) { x.body = e.body; x.edited_at = e.edited_at; changed = true; } }); });
      var have = {}; list.forEach(function (x) { have[x.id] = 1; });
      var added = [];
      (j.items || []).forEach(function (m) { last = Math.max(last, m.id); if (have[m.id]) return; have[m.id] = 1;
        if (m.sender_id === me.id) { var pi = list.findIndex(function (x) { return x.pending && !x.failed && x.body === m.body; }); if (pi >= 0) list.splice(pi, 1); }
        added.push(m); list.push(m); changed = true; });
      if (changed) list.sort(cmp);
      list.forEach(function (x) { if (x.pending || x.id < (j.rxFrom || 0)) return; var nx = (j.rx || {})[x.id] || []; if (!MsgX.same(x.rx, nx)) { x.rx = nx; if (!changed) paintRx(x); } });
      if (first) {
        dividerId = 0;
        for (var i = 0; i < list.length; i++) { if (list[i].sender_id !== me.id && list[i].id > openRead) { dividerId = list[i].id; break; } }
        render({ initial: true }); loaded = true;
      } else if (changed) {
        var mineNew = added.some(function (m) { return m.sender_id === me.id; });
        render({ stick: mineNew });
      } else if (peerRead !== prevPeerRead) updateTicks();
      updateDown();
      if (first || added.length) { var bump = added.filter(function (m) { return m.sender_id !== me.id; }).length; if (bump) loadList(); }
    });
  }
  function cmp(a, b) { var pa = a.pending ? 1 : 0, pb = b.pending ? 1 : 0; if (pa !== pb) return pa - pb; return pa ? a.seq - b.seq : a.id - b.id; }

  /* ---------- رسم المحادثة ---------- */
  function dist(log) { return log.scrollHeight - log.scrollTop - log.clientHeight; }
  function render(o) {
    o = o || {};
    var log = $("log"), near = dist(log) < 90, top = log.scrollTop;
    if (io) { io.disconnect(); io = null; }
    log.textContent = "";
    var seq = 0;
    for (var i = 0; i < list.length; i++) {
      var m = list[i], p = list[i - 1], n = list[i + 1];
      var gapP = p && p.sender_id === m.sender_id && sameDay(p.created_at, m.created_at) && (m.created_at - p.created_at) < GAP && m.id !== dividerId;
      var gapN = n && n.sender_id === m.sender_id && sameDay(n.created_at, m.created_at) && (n.created_at - m.created_at) < GAP && n.id !== dividerId;
      if (!p || !sameDay(p.created_at, m.created_at)) log.appendChild(el("div", "dm-day", dayLabel(m.created_at)));
      if (m.id === dividerId) { var dv = el("div", "dm-unread-div", "رسائل غير مقروءة"); dv.id = "dmDiv"; log.appendChild(dv); }
      log.appendChild(bubble(m, !gapP, !gapN));
      seq++;
    }
    i18n(log);
    if (o.initial) {
      var d = $("dmDiv");
      log.scrollTop = d ? Math.max(d.offsetTop - 56, 0) : log.scrollHeight;
    } else if (o.keep) { /* يضبطه loadOlder */ }
    else if (o.stick || near) log.scrollTop = log.scrollHeight;
    else log.scrollTop = top;
    observeIncoming();
  }
  /* نص الرسالة كتلغرام: روابط http/https قابلة للضغط (عناصر DOM فقط)، وإيموجي وحده يظهر كبيراً بلا فقاعة */
  var URL_RE = /\bhttps?:\/\/[^\s<>"']+/gi;
  function appendRich(node, text) {
    var i = 0, mm; text = String(text || ""); URL_RE.lastIndex = 0;
    while ((mm = URL_RE.exec(text))) {
      var url = mm[0].replace(/[)\].,!?؛،:]+$/, "");
      if (mm.index > i) node.appendChild(document.createTextNode(text.slice(i, mm.index)));
      var a = document.createElement("a"); a.href = url; a.textContent = url; a.target = "_blank"; a.rel = "noopener noreferrer nofollow"; a.dir = "ltr";
      node.appendChild(a);
      i = mm.index + url.length; URL_RE.lastIndex = i;
    }
    if (i < text.length) node.appendChild(document.createTextNode(text.slice(i)));
  }
  function emojiOnly(tx) {
    tx = String(tx || "").replace(/\s+/g, "");
    if (!tx || tx.length > 24) return false;
    try {
      if (!/^(?:\p{Extended_Pictographic}|\p{Emoji_Modifier}|\p{Regional_Indicator}|\u200d|\ufe0f)+$/u.test(tx)) return false;
      var n = window.Intl && Intl.Segmenter ? Array.from(new Intl.Segmenter().segment(tx)).length : Array.from(tx).length;
      return n <= 3;
    } catch (e) { return false; }
  }
  /* سطر الرد [[re]]{"id","n","t"} في أول الرسالة (الخادم يتحقق منه) */
  var RE = "[[re]]";
  function parse(body) { var p = MsgX.parts(body); if (p.re && !p.re.id) delete p.re; return p; }
  function quoteBox(r) {
    var q = el("button", "dm-quote"); q.type = "button";
    var nm = el("strong", "", r.n || ""); nm.setAttribute("data-i18n-skip", ""); q.appendChild(nm);
    var tx = el("span", "", r.t || ""); tx.setAttribute("dir", "auto"); tx.setAttribute("data-i18n-skip", ""); q.appendChild(tx);
    q.addEventListener("click", function (e) { e.stopPropagation(); jumpTo(Number(r.id)); });
    return q;
  }
  function jumpTo(id, tries) {
    var n = $("log").querySelector('.dm-msg[data-id="' + id + '"]');
    if (!n) { if (hasOlder && (tries == null ? 10 : tries) > 0) loadOlder(function (ok) { if (ok) jumpTo(id, (tries == null ? 10 : tries) - 1); }, id); else note("الرسالة الأصلية غير متاحة."); return; }
    n.scrollIntoView({ block: "center", behavior: "smooth" });
    n.classList.add("flash"); setTimeout(function () { n.classList.remove("flash"); }, 1200);
  }
  var EDIT_MS = 48 * 3600000;
  function bubble(m, first, lastOfGroup) {
    var mine = m.sender_id === (me && me.id), p = parse(m.body);
    m.parsed = p;
    var big = !p.re && !p.img && !p.voice && !p.video && !p.file && !p.fw && emojiOnly(p.text);
    var box = el("div", "dm-msg" + (mine ? " is-mine" : "") + (first ? " is-first" : "") + (lastOfGroup ? " is-last" : "") + (big ? " is-emoji" : "") + (p.img ? " is-photo" : "") + (p.voice ? " is-voice" : "") + ((p.img || p.voice || p.video || p.file) && !p.text ? " is-bare" : ""));
    box.dataset.id = String(m.id);
    var bub = el("div", "dm-bub");
    if (p.fw) bub.appendChild(MsgX.fwBox(p.fw));
    if (p.re) bub.appendChild(quoteBox(p.re));
    if (p.img) bub.appendChild(MsgX.photoBox(p.img));
    if (p.voice) bub.appendChild(MsgX.voiceBox(p.voice));
    if (p.video) bub.appendChild(MsgX.videoBox(p.video));
    if (p.file) bub.appendChild(MsgX.fileBox(p.file));
    var txt = el("p", "dm-txt"); txt.setAttribute("dir", "auto"); txt.setAttribute("data-i18n-skip", "");
    appendRich(txt, p.text);
    var meta = el("span", "dm-meta");
    if (m.edited_at) meta.appendChild(el("span", "dm-edited", "مُعدَّلة"));
    meta.appendChild(el("time", "dm-time", clock(m.created_at)));
    if (mine) meta.appendChild(tick(stOf(m)));
    if (big) { bub.appendChild(txt); bub.appendChild(meta); } // الإيموجي الكبير: الوقت تحته في حبة
    else { txt.appendChild(meta); bub.appendChild(txt); }
    if (!m.pending && m.rx && m.rx.length) bub.appendChild(MsgX.rxRow(rxOf(m)));
    box.appendChild(bub);
    bindMenu(bub, m, mine, box);
    return box;
  }
  function updateTicks() {
    var nodes = $("log").querySelectorAll(".dm-msg.is-mine");
    Array.prototype.forEach.call(nodes, function (box) {
      var id = Number(box.dataset.id); if (!id) return;
      var tk = box.querySelector(".dm-tick"); if (tk) setTick(tk, id <= peerRead ? "seen" : "sent");
    });
  }

  /* ---------- القراءة: لا تُعلَّم إلا حين تظهر الرسالة فعلاً والصفحة ظاهرة ---------- */
  function observeIncoming() {
    if (io) { io.disconnect(); io = null; }
    if (document.hidden || !("IntersectionObserver" in window)) return;
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { var id = Number(e.target.dataset.id); if (id > vis) vis = id; } });
      if (vis > myRead) scheduleRead();
    }, { root: $("log"), threshold: 0.3 });
    Array.prototype.forEach.call($("log").querySelectorAll(".dm-msg:not(.is-mine)"), function (b) { if (Number(b.dataset.id) > myRead) io.observe(b); });
  }
  function scheduleRead() { if (readTimer) return; readTimer = setTimeout(function () { readTimer = null; flushRead(); }, 350); }
  function flushRead() {
    if (document.hidden || !peerId || vis <= myRead) return;
    var up = vis, pid = peerId;
    api("POST", "read", { peer: pid, upto: up }).then(function (r) {
      if (r.status !== 200 || pid !== peerId) return;
      myRead = Math.max(myRead, up); updateDown();
      threads.forEach(function (it) { if (it.peer.id === pid) it.unread = unreadNow(); });
      renderThreads();
    });
  }
  function unreadNow() { var n = 0; list.forEach(function (m) { if (!m.pending && m.sender_id !== (me && me.id) && m.id > myRead) n++; }); return n; }

  /* ---------- زر النزول إلى آخر الرسائل ---------- */
  function updateDown() {
    var log = $("log"), far = dist(log) > 220, n = unreadNow();
    $("dmDown").hidden = !far;
    var b = $("dmDownN"); b.hidden = !n; b.textContent = n ? badgeOf(n) : "";
  }
  $("log").addEventListener("scroll", function () { updateDown(); if (this.scrollTop < 240) loadOlder(); }, { passive: true });
  $("dmDown").addEventListener("click", function () { var log = $("log"); log.scrollTo({ top: log.scrollHeight, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); });

  /* ---------- الإرسال: تفاؤلي بساعة ثم ✓ ثم ✓✓ ---------- */
  function send(body, rt) {
    if (!peerId || !me) return;
    var shown = (rt ? RE + JSON.stringify({ id: rt.id, n: rt.n, t: rt.t }) + "\n" : "") + body;
    var m = { id: "t" + (++tseq), seq: tseq, pending: true, sender_id: me.id, body: shown, text: body, replyTo: rt ? rt.id : null, created_at: Date.now() };
    list.push(m); queue.push({ m: m, peer: peerId, tries: 0 });
    render({ stick: true }); updateDown(); pump();
  }
  /* صورة أو صوت: فقاعة فورية بالملف المحلي ريثما يُرفع. line(id) ← سطر الملف في نص الرسالة */
  function sendMedia(line, url, cap, upload) {
    var rt = replyTo; replyTo = null; paintBar();
    var head = rt ? RE + JSON.stringify({ id: rt.id, n: rt.n, t: rt.t }) + "\n" : "", tail = cap ? "\n" + cap : "";
    var m = { id: "t" + (++tseq), seq: tseq, pending: true, sender_id: me.id, body: head + line(url) + tail, text: cap, upload: upload, replyTo: rt ? rt.id : null, created_at: Date.now() };
    m.sentBody = function (id) { return head + line(id) + tail; };
    list.push(m); queue.push({ m: m, peer: peerId, tries: 0 });
    render({ stick: true }); updateDown(); pump();
  }
  function photo(files) {
    if (!peerId || !me || editing) return;
    var pid = peerId;
    MsgX.compose(files, $("msg").value.trim(), function (p, cap) {
      if (pid !== peerId) return;
      clearMsg();
      sendMedia(function (id) { return MsgX.IMG + JSON.stringify({ id: id, w: p.w, h: p.h }); }, p.url, cap, function () { return MsgX.upload(p); });
    }, note);
  }
  mic = MsgX.recorder({ form: $("form"), btn: $("micBtn"), note: note, ready: function () { return !!peerId && !!me && !editing && !blocked; }, send: function (p) {
    sendMedia(function (id) { return MsgX.VOICE + JSON.stringify({ id: id, d: p.d, w: p.w }); }, p.url, "", function () { return MsgX.uploadVoice(p); });
  } });
  find = MsgX.finder({ btn: $("findBtn"), box: $("findBar"), path: function (q) { return "dm/search?peer=" + peerId + "&q=" + q; }, who: function (m) { return m.by === (me && me.id) ? t("أنت") : (peer && peer.name) || ""; }, jump: function (id) { jumpTo(id, 6); } });
  MsgX.onPaste($("msg"), photo);
  /* زر واحد: صورة أو فيديو أو ملف (آيفون يعرض قائمة المصدر بنفسه) */
  function attach(files) {
    var images = files.filter(MsgX.isImage), other = files.filter(function (f) { return !MsgX.isImage(f); });
    if (images.length) { photo(images); if (other.length) note("أرسل الفيديو أو الملف وحده."); return; }
    big(other);
  }
  function big(files) {
    if (!peerId || !me || editing) return;
    var pid = peerId;
    MsgX.composeBig(files[0], $("msg").value.trim(), function (p, cap) {
      if (pid !== peerId) return;
      clearMsg();
      MsgX.uploadBig(p, note).then(function (id) {
        if (pid !== peerId) { note("لم يُرسل الملف لأنك غيّرت المحادثة أثناء الرفع."); return; }
        sendMedia(function (x) { return MsgX.bigLine(p, x); }, p.url, cap, function () { return Promise.resolve(id); });
      }, function (e) { if (pid === peerId && cap) setMsg(cap); note(e.message); });
    }, note);
  }
  function call(video) { if (peerId && peer && !blocked && window.Calls) Calls.start(peerId, peer.name || "", video, note); }
  $("callBtn").addEventListener("click", function () { call(false); });
  $("videoCallBtn").addEventListener("click", function () { call(true); });
  $("dmPhoto").addEventListener("click", function () { MsgX.pickFiles(MsgX.ANY, true, attach); });
  function pump() {
    if (sending || !queue.length) return;
    sending = true;
    var q = queue[0];
    var payload = { peer: q.peer, body: q.m.text != null ? q.m.text : q.m.body };
    if (q.m.replyTo) payload.reply_to = q.m.replyTo;
    if (q.m.upload && !q.m.mediaId) { // ارفع الملف أولاً ثم أعد الدور
      q.m.upload().then(function (id) { q.m.mediaId = id; q.m.body = q.m.sentBody(id); sending = false; pump(); },
        function (e) { queue.shift(); q.m.failed = true; sending = false; if (q.peer === peerId) render({}); note(e.message); pump(); });
      return;
    }
    if (q.m.mediaId) payload.media = q.m.mediaId;
    if (typer) typer.reset();
    api("POST", "send", payload).then(function (r) {
      if (r.status === 201) {
        queue.shift();
        if (q.peer === peerId) {
          list = list.filter(function (x) { return x !== q.m; });
          var it = r.j.item;
          if (!list.some(function (x) { return x.id === it.id; })) list.push({ id: it.id, sender_id: it.sender_id, body: it.body, created_at: it.created_at });
          last = Math.max(last, it.id); list.sort(cmp);
          render({ stick: true });
        }
        loadList();
      } else if (r.status === 429 && q.tries < 4) { q.tries++; }
      else { queue.shift(); q.m.failed = true; if (q.peer === peerId) { render({}); } fail(r); }
    }).then(function () { sending = false; setTimeout(pump, 1300); });
  }
  function retry(m) {
    m.failed = false; queue.push({ m: m, peer: peerId, tries: 0 }); render({ stick: true }); pump();
  }

  /* ---------- حقل الكتابة ---------- */
  function grow() { var x = $("msg"); x.style.height = "auto"; x.style.height = Math.min(x.scrollHeight, 140) + "px"; x.style.overflowY = x.scrollHeight > 140 ? "auto" : "hidden"; $("send").classList.toggle("is-empty", !x.value.trim()); }
  /* الرد والتعديل: شريط فوق حقل الكتابة كتلغرام (✕ يلغيه) */
  var replyTo = null, editing = null;
  function paintBar() {
    var bar = $("dmBar"); bar.textContent = ""; bar.hidden = !replyTo && !editing;
    $("send").classList.toggle("is-edit", !!editing); $("send").setAttribute("aria-label", t(editing ? "حفظ التعديل" : "إرسال"));
    if (bar.hidden) return;
    var ic = el("span", "dm-bar-ico" + (editing ? " is-edit" : "")); ic.setAttribute("aria-hidden", "true"); bar.appendChild(ic);
    var q = el("span", "dm-bar-txt");
    q.appendChild(el("strong", "", editing ? "تعديل الرسالة" : (replyTo.n || "")));
    var sn = el("span", "", editing ? editing.parsed.text : replyTo.t); sn.setAttribute("dir", "auto"); sn.setAttribute("data-i18n-skip", ""); q.appendChild(sn);
    bar.appendChild(q);
    var x = el("button", "dm-bar-x"); x.type = "button"; x.setAttribute("aria-label", t(editing ? "إلغاء التعديل" : "إلغاء الرد"));
    x.addEventListener("click", cancelBar); bar.appendChild(x);
  }
  function cancelBar() { if (editing) setMsg(peerId ? MsgX.draft(dkey()) : ""); replyTo = null; editing = null; paintBar(); }
  function startReply(m) {
    if (m.pending) return;
    if (editing) cancelBar();
    var p = m.parsed || parse(m.body);
    replyTo = { id: m.id, n: m.sender_id === me.id ? t("أنت") : (peer && peer.name) || "", t: MsgX.brief(p) };
    paintBar(); $("msg").focus();
  }
  function startEdit(m) {
    replyTo = null; editing = m; m.parsed = m.parsed || parse(m.body);
    $("msg").value = m.parsed.text; grow(); paintBar(); $("msg").focus();
  }
  $("form").addEventListener("submit", function (e) {
    e.preventDefault();
    var body = $("msg").value.trim();
    if (!body || !peerId) return;
    if (editing) {
      var m = editing; cancelBar();
      if (body === m.parsed.text) return;
      api("POST", "edit", { message_id: m.id, body: body }).then(function (r) {
        if (r.status === 200) { m.body = r.j.item.body; if (r.j.item.edited_at) m.edited_at = r.j.item.edited_at; render({}); loadList(); }
        else fail(r);
      });
      return;
    }
    var rt = replyTo; replyTo = null; paintBar();
    clearMsg(); send(body, rt); $("msg").focus();
  });
  /* لوحة إيموجي صغيرة (رموز النظام فقط، لا صور) */
  var EMOJI = "😀 😂 🤣 😊 😍 🥰 😘 😎 🤔 😅 😢 😭 😡 😴 🤗 🙏 👍 👎 👏 🙌 💪 👌 ✌️ 🤝 ❤️ 💙 💚 💔 🔥 ⭐ ✨ 🎉 💯 ✅ ❌ ⚠️ 📚 📖 📝 📌 🩺 💊 🧠 🫀 🦴 🧪 🕐 ☕".split(" ");
  function toggleEmoji() {
    var pn = $("dmEmoji");
    if (!pn.hidden) { pn.hidden = true; return; }
    if (!pn.childNodes.length) EMOJI.forEach(function (e) {
      var b = el("button", "dm-emoji-k", e); b.type = "button"; b.setAttribute("data-i18n-skip", "");
      b.addEventListener("click", function () { insertAtCursor($("msg"), e); });
      pn.appendChild(b);
    });
    pn.hidden = false;
  }
  function insertAtCursor(x, s0) {
    var a = x.selectionStart == null ? x.value.length : x.selectionStart, b = x.selectionEnd == null ? a : x.selectionEnd;
    x.value = x.value.slice(0, a) + s0 + x.value.slice(b); x.selectionStart = x.selectionEnd = a + s0.length; x.dispatchEvent(new Event("input"));
  }
  $("dmEmojiBtn").addEventListener("click", toggleEmoji);
  document.addEventListener("pointerdown", function (e) { if (!$("dmEmoji").hidden && !e.target.closest("#dmEmoji, #dmEmojiBtn")) $("dmEmoji").hidden = true; });
  $("msg").addEventListener("input", function () { grow(); if (peerId && !editing) MsgX.draft(dkey(), this.value); });
  $("msg").addEventListener("keydown", function (e) {
    // الكمبيوتر: Enter يرسل وShift+Enter سطر جديد. أجهزة اللمس: Enter سطر جديد والإرسال بالزر.
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing && !coarse.matches) { e.preventDefault(); if (this.value.trim()) $("form").requestSubmit(); }
  });

  /* ---------- قائمة الرسالة (ضغطة مطوّلة / زر أيمن) ---------- */
  var ctxAt = 0;
  function closeCtx() { var c = $("dmCtx"); c.hidden = true; c.textContent = ""; }
  function copyText(s) {
    function fallback() { var ta = el("textarea"); ta.value = s; ta.className = "visually-hidden"; document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); } catch (x) { /* لا شيء */ } ta.remove(); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(s).catch(fallback); else fallback();
  }
  function removeMsg(m) { list = list.filter(function (x) { return x !== m; }); render({}); updateDown(); }
  /* قائمة صف المحادثة: زر أيمن أو ضغط مطوّل */
  function rowMenu(row, it) {
    var tm = null, sx = 0, sy = 0, held = false;
    row.addEventListener("click", function (e) { if (held) { held = false; e.preventDefault(); e.stopImmediatePropagation(); } }); // رفع الإصبع بعد الضغط المطوّل ليس فتحاً
    function open(x, y) {
      var c = $("dmCtx"); c.textContent = "";
      [[it.pin ? "إلغاء تثبيت المحادثة" : "تثبيت المحادثة", "pin", function () { setTopFor(it.peer.id, !it.pin); }],
        [it.quiet ? "تفعيل الإشعارات" : "كتم الإشعارات", "quiet", function () { setQuietFor(it.peer.id, !it.quiet); }],
        ["حذف المحادثة", "delete", function () { clearChat(it.peer.id); }]].forEach(function (o) {
        var b = el("button", "dm-ctx-item" + (o[1] === "delete" ? " is-danger" : ""), o[0]); b.type = "button"; b.setAttribute("role", "menuitem"); b.dataset.ico = o[1];
        b.addEventListener("click", function () { closeCtx(); o[2](); }); c.appendChild(b);
      });
      showCtx(c, x, y);
    }
    row.draggable = false;
    row.addEventListener("contextmenu", function (e) { e.preventDefault(); if (Date.now() - ctxAt > 500) open(e.clientX, e.clientY); });
    row.addEventListener("touchstart", function (e) { var p = e.touches[0]; sx = p.clientX; sy = p.clientY; held = false; clearTimeout(tm); tm = setTimeout(function () { held = true; open(sx, sy); }, 450); }, { passive: true });
    row.addEventListener("touchmove", function (e) { var p = e.touches[0]; if (Math.abs(p.clientX - sx) > 8 || Math.abs(p.clientY - sy) > 8) clearTimeout(tm); }, { passive: true });
    ["touchend", "touchcancel"].forEach(function (n) { row.addEventListener(n, function () { clearTimeout(tm); }, { passive: true }); });
  }
  function setTopFor(pid, on) { api("POST", "pin", { peer: pid, on: on }).then(function (r) { if (r.status !== 200) { fail(r); return; } if (pid === peerId) setTop(on); loadList(); }); }
  function setQuietFor(pid, on) {
    api("POST", "quiet", { peer: pid, on: on }).then(function (r) { if (r.status !== 200) { fail(r); return; } if (pid === peerId) setQuiet(on); loadList(); MS.toast(t(on ? "لن تصلك إشعارات من هذه المحادثة." : "ستصلك إشعارات هذه المحادثة.")); });
  }
  function clearChat(pid) {
    if (!window.confirm(t("تُحذف المحادثة من عندك وحدك، وتبقى عند الطرف الآخر. هل تتابع؟"))) return;
    api("POST", "clear", { peer: pid }).then(function (r) {
      if (r.status !== 200) { fail(r); return; }
      MsgX.draft("p" + pid, ""); threads = threads.filter(function (x) { return x.peer.id !== pid; });
      if (pid === peerId) { $("msg").value = ""; history.replaceState({}, "", "dm.html"); route(); } else renderThreads();
      loadList(); MS.toast(t("حُذفت المحادثة من عندك."));
    });
  }
  function openCtx(m, mine, x, y) {
    var c = $("dmCtx"); c.textContent = "";
    var ICO = { "رد": "reply", "نسخ": "copy", "تعديل": "edit", "إعادة توجيه": "forward", "تثبيت": "pin", "إلغاء التثبيت": "pin", "إعادة المحاولة": "retry", "حذف": "delete", "إبلاغ": "report" };
    function item(label, cls, fn) { var b = el("button", "dm-ctx-item" + (cls ? " " + cls : ""), label); b.type = "button"; b.setAttribute("role", "menuitem"); if (ICO[label]) b.dataset.ico = ICO[label]; b.addEventListener("click", function () { closeCtx(); fn(); }); c.appendChild(b); }
    var p = m.parsed || parse(m.body);
    if (!m.pending && !blocked) c.appendChild(MsgX.rxBar(rxOf(m), closeCtx));
    if (!m.pending) item("رد", "", function () { startReply(m); });
    if (p.text) item("نسخ", "", function () { copyText(p.text); });
    if (!m.pending) { var isPin = !!pinned && pinned.id === m.id; item(isPin ? "إلغاء التثبيت" : "تثبيت", "", function () { setPin(m.id, !isPin); }); }
    if (!m.pending) item("إعادة توجيه", "", function () { MsgX.forward({ kind: "dm", id: m.id }, function (to) { if (!to.room && to.id === peerId) poll(); loadList(); }); });
    if (mine && !m.pending && p.text && !p.fw && Date.now() - m.created_at < EDIT_MS) item("تعديل", "", function () { startEdit(m); });
    if (m.pending) {
      if (m.failed) item("إعادة المحاولة", "", function () { retry(m); });
      item("حذف", "is-danger", function () { queue = queue.filter(function (q) { return q.m !== m; }); removeMsg(m); });
    } else if (mine) {
      item("حذف", "is-danger", function () { api("POST", "delete", { message_id: m.id }).then(function (r) { if (r.status === 200) removeMsg(m); else fail(r); }); });
    } else {
      item("إبلاغ", "is-danger", function () {
        var why = window.prompt(t("اكتب سبب البلاغ"));
        if (why) api("POST", "report", { message_id: m.id, reason: why }).then(function (r) { r.status === 200 ? note("تم إرسال البلاغ.") : fail(r); });
      });
    }
    showCtx(c, x, y);
  }
  function showCtx(c, x, y) {
    c.hidden = false;
    var w = c.offsetWidth, h = c.offsetHeight, vw = window.innerWidth, vh = window.innerHeight;
    c.style.left = Math.max(8, Math.min(x, vw - w - 8)) + "px";
    c.style.top = Math.max(8, Math.min(y, vh - h - 8)) + "px";
    ctxAt = Date.now();
    var first = c.querySelector(".dm-ctx-item"); if (first && !coarse.matches) first.focus();
  }
  function bindMenu(bub, m, mine, box) {
    bub.addEventListener("contextmenu", function (e) { e.preventDefault(); openCtx(m, mine, e.clientX, e.clientY); });
    bub.addEventListener("dblclick", function (e) { if (!coarse.matches && !m.pending && !e.target.closest("a")) startReply(m); }); // الكمبيوتر: نقرتان للرد
    var tm = null, sx = 0, sy = 0, dx = 0, swiping = false;
    bub.addEventListener("touchstart", function (e) {
      var p = e.touches[0]; sx = p.clientX; sy = p.clientY; dx = 0; swiping = false; clearTimeout(tm);
      tm = setTimeout(function () { tm = null; openCtx(m, mine, sx, sy); }, 450);
    }, { passive: true });
    bub.addEventListener("touchmove", function (e) {
      var p = e.touches[0], mx = p.clientX - sx, my = p.clientY - sy;
      if (Math.abs(mx) > 8 || Math.abs(my) > 8) { clearTimeout(tm); tm = null; }
      if (!swiping && !m.pending && mx < -12 && Math.abs(mx) > Math.abs(my) * 1.5) swiping = true; // السحب لليسار للرد كتلغرام
      if (swiping) { dx = Math.max(mx, -90); box.classList.add("is-swiping"); box.style.setProperty("--sw", dx + "px"); box.style.setProperty("--swp", Math.min(1, Math.abs(dx) / 60)); }
    }, { passive: true });
    ["touchend", "touchcancel"].forEach(function (n) { bub.addEventListener(n, function () {
      clearTimeout(tm); tm = null;
      if (swiping) { if (dx <= -60) { startReply(m); if (navigator.vibrate) try { navigator.vibrate(10); } catch (x) { /* لا اهتزاز */ } } box.classList.remove("is-swiping"); box.style.removeProperty("--sw"); box.style.removeProperty("--swp"); swiping = false; }
    }, { passive: true }); });
    bub.addEventListener("click", function () { if (m.failed && Date.now() - ctxAt > 400) { var r = bub.getBoundingClientRect(); openCtx(m, mine, r.left + 16, r.bottom); } });
  }
  document.addEventListener("click", function (e) { if (!$("dmCtx").hidden && Date.now() - ctxAt > 150 && !e.target.closest("#dmCtx")) closeCtx(); if (!e.target.closest("#dmMenu, #dmMenuBtn")) closeMenu(); });
  $("log").addEventListener("scroll", function () { if (!$("dmCtx").hidden) closeCtx(); }, { passive: true });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") { closeCtx(); closeMenu(); $("dmEmoji").hidden = true; if (replyTo || editing) cancelBar(); if (!$("sheet").hidden) closeSheet(); } });

  /* ---------- قائمة الرأس: حظر / رفع الحظر ---------- */
  function closeMenu() { $("dmMenu").hidden = true; $("dmMenuBtn").setAttribute("aria-expanded", "false"); }
  $("dmMenuBtn").addEventListener("click", function () { var open = $("dmMenu").hidden; $("dmMenu").hidden = !open; this.setAttribute("aria-expanded", String(open)); if (open) $("dmQuiet").focus(); });
  $("dmBlock").addEventListener("click", function () {
    closeMenu();
    if (!peerId || !peer) return;
    api("POST", blocked ? "unblock" : "block", { peer: peerId }).then(function (r) {
      if (r.status === 200) { applyPeer(peer, !blocked); } else fail(r);
    });
  });
  $("dmQuiet").addEventListener("click", function () {
    closeMenu(); if (peerId) setQuietFor(peerId, !quiet);
  });
  $("dmPin").addEventListener("click", function () { closeMenu(); if (peerId) setTopFor(peerId, !topped); });
  $("dmClear").addEventListener("click", function () { closeMenu(); if (peerId) clearChat(peerId);
  });
  $("dmBack").addEventListener("click", function () { if (peerId) { history.pushState({}, "", "dm.html"); route(); } });
  window.addEventListener("popstate", route);
  $("dmFilter").addEventListener("input", function () { filterQ = this.value; renderThreads(); });

  /* ---------- الاستعلام الدوري ---------- */
  var ticksN = 0;
  setInterval(function () { // احتياط: كل 5 ثوانٍ إن تعذر الفوري، وإلا كل دقيقة
    ticksN++; if (document.hidden) return;
    var slow = live && live.ok;
    if (peerId && (!slow || ticksN % 12 === 0)) poll();
    if ((wide.matches || !peerId) && ticksN % (slow ? 12 : 3) === 0) loadList();
  }, POLL_MS);
  live = MsgX.live({
    target: function () { return peerId ? "peer=" + peerId : ""; },
    onChange: function (first) { if (!first && peerId) poll(); },
    onInbox: function () { loadList(); },
    onTyping: function (names) { typingNow = MsgX.typingText(names, false); paintSub(); },
    onPresence: function (p) { presence = p; paintSub(); }
  });
  typer = MsgX.typing($("msg"), function () { return peerId && !blocked && !editing ? { peer: peerId } : null; });
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) return;
    if (peerId) { poll(); observeIncoming(); }
    loadList();
  });

  /* ---------- محادثة جديدة: المشرف/الممثل + دليل كل الطلاب (كورسي / الكل) + بحث ---------- */
  function closeSheet() { $("sheet").hidden = true; $("dmNew").focus(); }
  function mySem() { try { var v = Number(JSON.parse(localStorage.getItem("ms.sem"))); return v >= 1 && v <= 3 ? v : null; } catch (x) { return null; } }
  function semLabel(n) { return t("الكورس") + " " + n; }
  function personRow(p) {
    var b = el("button", "dm-sheet-row dm-person"); b.type = "button";
    b.appendChild(avatar({ id: p.id, name: p.name, av: p.hasAvatar === false ? 0 : p.av }, "dm-av"));
    var tx = el("span", "dm-sheet-txt");
    tx.appendChild(el("strong", "", p.name));
    if (p.username) { var un = el("small", "dm-un", "@" + p.username); un.dir = "ltr"; un.setAttribute("data-i18n-skip", ""); tx.appendChild(un); }
    if (ROLE[p.role] || !p.username) tx.appendChild(el("small", "", ROLE[p.role] ? t(ROLE[p.role]) : t("طالب")));
    b.appendChild(tx);
    if (p.sem) b.appendChild(el("span", "dm-chip", semLabel(p.sem)));
    b.addEventListener("click", function () { closeSheet(); go(p.id); });
    return b;
  }
  var dir = { sem: null, q: "", next: 0, seq: 0 };
  function loadDir(reset) {
    var box = $("dmDir"), more = $("dmMore");
    if (!box) return;
    if (reset) { dir.next = 0; box.textContent = ""; }
    var seq = ++dir.seq;
    more.hidden = true;
    var wait = el("p", "dm-sheet-empty", "جارٍ التحميل…"); box.appendChild(wait);
    var qs = "people?limit=50&offset=" + dir.next + "&q=" + encodeURIComponent(dir.q) + (dir.sem ? "&sem=" + dir.sem : "");
    api("GET", qs).then(function (r) {
      if (seq !== dir.seq) return;
      wait.remove();
      if (r.status !== 200) { box.appendChild(el("p", "dm-sheet-empty", "حدث خطأ، حاول مرة أخرى.")); i18n(box); return; }
      if (!r.j.items.length && !dir.next) box.appendChild(el("p", "dm-sheet-empty", dir.q ? "لا يوجد طالب بهذا الاسم." : "لا يوجد طلاب بعد."));
      r.j.items.forEach(function (p) { box.appendChild(personRow(p)); });
      dir.next = r.j.next || (dir.next + r.j.items.length);
      more.hidden = !r.j.more;
      i18n(box);
    });
  }
  function setScope(sem) {
    dir.sem = sem;
    Array.prototype.forEach.call(document.querySelectorAll(".dm-seg button"), function (b) {
      b.setAttribute("aria-pressed", String((b.dataset.sem ? Number(b.dataset.sem) : null) === sem));
    });
    loadDir(true);
  }
  $("dmNew").addEventListener("click", function () {
    $("sheet").hidden = false;
    var box = $("sheetList"); box.textContent = "";
    box.appendChild(el("p", "dm-sheet-h", "المشرف وممثل الدفعة"));
    var staff = el("div", "dm-staff"); box.appendChild(staff);

    var head = el("div", "dm-dir-head");
    head.appendChild(el("p", "dm-sheet-h", "كل الطلاب"));
    var seg = el("div", "dm-seg"); seg.setAttribute("role", "group"); seg.setAttribute("aria-label", t("عرض الطلاب"));
    var sem = mySem();
    if (sem) {
      var bMine = el("button", "", "كورسي"); bMine.type = "button"; bMine.dataset.sem = String(sem);
      bMine.addEventListener("click", function () { setScope(sem); }); seg.appendChild(bMine);
    }
    var bAll = el("button", "", "كل الطلاب"); bAll.type = "button";
    bAll.addEventListener("click", function () { setScope(null); }); seg.appendChild(bAll);
    head.appendChild(seg);
    box.appendChild(head);

    var q = el("input", "dm-sheet-search"); q.type = "search"; q.placeholder = t("ابحث بالاسم"); q.setAttribute("aria-label", t("ابحث بالاسم"));
    box.appendChild(q);
    var found = el("div", "dm-dir"); found.id = "dmDir"; box.appendChild(found);
    var more = el("button", "dm-more", "عرض المزيد"); more.type = "button"; more.id = "dmMore"; more.hidden = true;
    more.addEventListener("click", function () { loadDir(false); });
    box.appendChild(more);

    api("GET", "staff").then(function (r) {
      if (r.status !== 200) { fail(r); return; }
      if (!r.j.items.length) staff.appendChild(el("p", "dm-sheet-empty", "لا يوجد شيء للاختيار."));
      r.j.items.forEach(function (p) { staff.appendChild(personRow(p)); });
      i18n(staff);
    });
    var tm = null;
    q.addEventListener("input", function () {
      clearTimeout(tm);
      tm = setTimeout(function () {
        var v = q.value.trim();
        if (v.length === 1) return;           // البحث يبدأ من حرفين؛ الفارغ يعيد الدليل كاملاً
        if (v === dir.q) return;
        dir.q = v; loadDir(true);
      }, 300);
    });
    dir.q = "";
    i18n($("sheet"));
    setScope(sem);
  });
  $("sheetX").addEventListener("click", closeSheet);
  $("sheet").addEventListener("click", function (e) { if (e.target === $("sheet")) closeSheet(); });

  /* ---------- بلاغات الرسائل الخاصة (للمشرف فقط) ----------
     تعرض البلاغات المفتوحة فقط (msg/reports?done=0) وتُنهيها من هنا: «تمت المراجعة» أو «حذف الرسالة».
     الإنهاء يُحفظ في الخادم، فتختفي البطاقة ولا تعود بعد التحديث. */
  function modApi(method, path, body) {
    var o = { method: method, credentials: "same-origin", headers: {} };
    if (body !== undefined) { o.body = JSON.stringify(body); o.headers["content-type"] = "application/json"; }
    return fetch("api/msg/" + path, o).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, j: j }; }); }, function () { return { status: 0, j: {} }; });
  }
  function reportCard(x, box) {
    var c = el("div", "dm-report");
    c.appendChild(el("strong", "", x.sender && x.sender.name || ""));
    if (x.media) { var m = el("img", "dm-report-img"); m.alt = ""; m.src = "api/msgx/photo/" + x.media; c.appendChild(m); }
    var b = el("p", "dm-report-body", x.deleted ? t("(الرسالة محذوفة)") : (x.text || "")); b.setAttribute("dir", "auto"); c.appendChild(b);
    (x.reports || []).forEach(function (r) {
      var why = el("small", "", r.name + ": " + (r.reason || "")); why.setAttribute("dir", "auto"); c.appendChild(why);
    });
    var acts = el("div", "dm-report-acts");
    function act(name, label, cls) {
      var btn = el("button", "dm-report-btn " + cls, t(label)); btn.type = "button";
      btn.addEventListener("click", function () {
        [].forEach.call(acts.querySelectorAll("button"), function (q) { q.disabled = true; });
        modApi("POST", "reports", { kind: x.kind, id: x.id, act: name }).then(function (r) {
          if (r.status === 200) { c.remove(); if (!box.querySelector(".dm-report")) box.remove(); }
          else { [].forEach.call(acts.querySelectorAll("button"), function (q) { q.disabled = false; }); note("حدث خطأ، حاول مرة أخرى."); }
        });
      });
      acts.appendChild(btn);
    }
    if (!x.deleted) act("delete", "حذف الرسالة", "is-danger");
    act("done", "تمت المراجعة", "is-ok");
    c.appendChild(acts);
    return c;
  }
  function adminReports() {
    modApi("GET", "reports?done=0").then(function (r) {
      if (r.status !== 200 || !r.j.items || !r.j.items.length) return;
      var items = r.j.items.filter(function (x) { return x.kind === "dm"; });
      if (!items.length) return;
      var box = el("div", "dm-reports"); box.appendChild(el("h2", "dm-sheet-h", t("بلاغات الرسائل الخاصة")));
      items.forEach(function (x) { box.appendChild(reportCard(x, box)); });
      $("dmList").after(box);
    });
  }

  api("GET", "threads").then(function (r) {
    if (r.status === 401) { note(ERR.unauthorized); $("dmNew").hidden = true; $("dmFilter").hidden = true; $("dmPrivacy").hidden = true; return; }
    if (r.status === 200) { me = r.j.me; threads = r.j.items || []; }
    route();
    if (r.status === 200 && r.j.me && r.j.me.mod) adminReports();
  });
})();
