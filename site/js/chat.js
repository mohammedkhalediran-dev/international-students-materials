/* js/chat.js — دردشة الكورس بأسلوب تلغرام: فقاعات بذيل ومجموعات، علامات ✓ / ✓✓ (إيصالات القراءة)، فاصل «غير مقروءة»،
   قائمة ضغطة مطوّلة، زر نزول بعدّاد، إرسال متفائل. التحديث فوري عبر MsgX.live (js/msgx.js)، والاستعلام الدوري احتياط: كل 45 ثانية، أو 15 إن تعذر الفوري.
   كل نص مستخدم يُكتب بـ textContent / createTextNode فقط. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var el = function (tag, cls, text) { return MS.el(tag, cls, text); };
  var room = null, last = 0, me = null, timer = null, seen = {}, since = 0, pend = null;
  var items = [];                  // [{id, m, node, mine, tmp, cont, dayNode, divNode, st}] بترتيب الظهور
  var lastRead = null, srvUnread = 0, divId = 0, readAck = 0, readMark = 0, vis = {}, readTimer = null, pollTimer = null, tmpN = 0, fresh = true, busy = false;
  var live = null, typer = null, pinned = null, subText = "", polling = false, pollAgain = false;
  var hasOlder = false, loadingOlder = false, olderBox = null; // السجل الأقدم: يُحمَّل عند التمرير للأعلى (50 رسالة كل مرة)
  var ERR = { muted: "أنت مكتوم مؤقتاً.", slow_down: "تمهّل قليلاً قبل الرسالة التالية.", poll_closed: "انتهى التصويت", poll_limit: "وصلت إلى حد التصويتات اليومي (10).", unauthorized: "سجّل الدخول للمشاركة في الدردشة.", not_found: "الدردشة غير مفعّلة بعد." };
  var COARSE = window.matchMedia && matchMedia("(pointer: coarse)").matches;

  MS.initShared(); MS.initHeader();
  $("footBottom").textContent = "© " + new Date().getFullYear() + " " + SITE.title;

  function note(text) { var n = $("chatNote"); n.textContent = text ? (window.I18N && I18N.t ? I18N.t(text) : text) : ""; n.hidden = !text; }
  function api(method, path, body) {
    var o = { method: method, credentials: "same-origin", headers: {} };
    if (body !== undefined) { o.body = JSON.stringify(body); o.headers["content-type"] = "application/json"; }
    return fetch("api/chat/" + path, o).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, j: j }; }); })
      .catch(function () { return { status: 0, j: {} }; });
  }
  function fail(r) {
    if (r.status === 401) { note("سجّل الدخول للمشاركة في الدردشة."); return; }
    if (r.status === 0) { note("تعذر الاتصال، تحقق من الإنترنت."); return; }
    note(ERR[r.j && r.j.error] || "حدث خطأ، حاول مرة أخرى.");
  }
  function I18N_t(x) { return window.I18N && I18N.t ? I18N.t(x) : x; }

  /* ---------- الأيقونات: علامات الإرسال (SVG مبني بالـDOM) ---------- */
  var NS = "http://www.w3.org/2000/svg";
  var TICK = { pending: ["circle"], sent: ["M6 6l3.4 3.4L16 2"], seen: ["M1 6l3.4 3.4L11 2", "M6 6l3.4 3.4L16 2"] };
  function tickSvg(state) {
    var sv = document.createElementNS(NS, "svg");
    sv.setAttribute("viewBox", "0 0 17 11"); sv.setAttribute("aria-hidden", "true"); sv.setAttribute("class", "chat-tick-svg");
    if (state === "pending") {
      var c = document.createElementNS(NS, "circle"); c.setAttribute("cx", "8.5"); c.setAttribute("cy", "5.5"); c.setAttribute("r", "4.2"); sv.appendChild(c);
      var h = document.createElementNS(NS, "path"); h.setAttribute("d", "M8.5 3.2v2.4l1.7 1"); sv.appendChild(h);
    } else TICK[state].forEach(function (d) { var pa = document.createElementNS(NS, "path"); pa.setAttribute("d", d); sv.appendChild(pa); });
    return sv;
  }
  var TICK_LBL = { pending: "قيد الإرسال", sent: "أُرسلت الرسالة", seen: "شاهدها عضو واحد على الأقل" };
  function setState(it, st) {
    if (!it.ticks || it.st === st) return;
    it.st = st;
    it.ticks.textContent = ""; it.ticks.appendChild(tickSvg(st));
    it.ticks.dataset.st = st;
    it.ticks.setAttribute("aria-label", I18N_t(TICK_LBL[st]));
    it.node.classList.toggle("is-seen", st === "seen");
  }

  /* ---------- التواريخ والتجميع ---------- */
  function loc() { return MS.lang === "en" ? "en-GB" : MS.lang === "fa" ? "fa" : "ar"; }
  function startOf(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); }
  function sameDay(a, b) { return startOf(new Date(a)) === startOf(new Date(b)); }
  function dayLabel(ts) {
    var d = new Date(ts), now = new Date(), diff = Math.round((startOf(now) - startOf(d)) / 864e5);
    if (diff === 0 || diff === 1) { try { return new Intl.RelativeTimeFormat(loc(), { numeric: "auto" }).format(-diff, "day"); } catch (e) { /* قديم */ } }
    return d.toLocaleDateString(loc(), { day: "numeric", month: "long", year: d.getFullYear() !== now.getFullYear() ? "numeric" : undefined });
  }
  function sep(it, key, want, make) {
    if (want && !it[key]) { it[key] = make(); $("log").insertBefore(it[key], it.node); }
    else if (!want && it[key]) { it[key].remove(); it[key] = null; }
  }
  /* الأسماء والصورة على أول/آخر رسالة في المجموعة (نفس الشخص خلال 5 دقائق في اليوم نفسه) كما في تلغرام */
  function layout() {
    var prev = null;
    items.forEach(function (it) {
      var day = !prev || !sameDay(prev.m.created_at, it.m.created_at);
      var dv = !!divId && it.id === divId;
      it.cont = !!prev && !day && !dv && prev.m.user_id === it.m.user_id && Math.abs(it.m.created_at - prev.m.created_at) < 300000;
      sep(it, "dayNode", day, function () { return el("div", "chat-day", dayLabel(it.m.created_at)); });
      sep(it, "divNode", dv, function () { return el("div", "chat-unread", "رسائل غير مقروءة"); });
      it.node.classList.toggle("g-first", !it.cont);
      prev = it;
    });
    items.forEach(function (it, i) { var nx = items[i + 1]; it.node.classList.toggle("g-last", !(nx && nx.cont)); });
  }
  function nearBottom(px) { var log = $("log"); return log.scrollHeight - log.scrollTop - log.clientHeight <= (px || 80); }
  function toEnd(smooth) {
    var log = $("log");
    if (smooth && window.matchMedia && !matchMedia("(prefers-reduced-motion: reduce)").matches) log.scrollTo({ top: log.scrollHeight, behavior: "smooth" });
    else log.scrollTop = log.scrollHeight;
  }

  /* الحذف للجميع: تُزال الفقاعة كأنها لم تكن، بلا أي أثر */
  function drop(id) {
    var i = items.findIndex(function (x) { return x.id === id; });
    if (i < 0) return;
    var it = items[i];
    if (io) io.unobserve(it.node);
    delete vis[id]; delete seen[id];
    [it.dayNode, it.divNode, it.node].forEach(function (n) { if (n) n.remove(); });
    items.splice(i, 1);
    if (divId === id) { var nx = items[i]; divId = nx && !nx.mine ? nx.id : 0; }
    layout(); badgeUpdate();
  }

  /* ---------- إضافة رسالة ---------- */
  function addMsg(m, tmp) {
    if (!tmp && seen[m.id]) return null;
    var stick = nearBottom();
    var it = { id: m.id, m: m, mine: !!(me && m.user_id === me.id), tmp: !!tmp, st: "" };
    it.node = build(m, it);
    var idx = items.length;
    if (!tmp) while (idx > 0 && items[idx - 1].tmp) idx--;
    items.splice(idx, 0, it);
    var nx = items[idx + 1];
    $("log").insertBefore(it.node, nx ? (nx.dayNode || nx.divNode || nx.node) : null);
    seen[m.id] = it.node;
    if (!tmp && io) io.observe(it.node);
    if (!fresh) it.node.classList.add("pop");
    layout();
    if (it.mine) { setState(it, tmp ? "pending" : (m.seen > 0 ? "seen" : "sent")); toEnd(!fresh); }
    else if (stick && !fresh) toEnd(true);
    else if (!fresh) badgeUpdate();
    return it;
  }
  /* نص الرسالة كتلغرام: روابط http/https قابلة للضغط (عناصر DOM فقط)، وإيموجي وحده يظهر كبيراً بلا فقاعة */
  var URL_RE = /\bhttps?:\/\/[^\s<>"']+/gi;
  function appendRich(node, text, at) {
    function put(s) { MsgX.atText(node, s, at, me && me.id); }
    var i = 0, m; text = String(text || ""); URL_RE.lastIndex = 0;
    while ((m = URL_RE.exec(text))) {
      var url = m[0].replace(/[)\].,!?؛،:]+$/, "");
      if (m.index > i) put(text.slice(i, m.index));
      var a = document.createElement("a"); a.href = url; a.textContent = url; a.target = "_blank"; a.rel = "noopener noreferrer nofollow"; a.dir = "ltr";
      node.appendChild(a);
      i = m.index + url.length; URL_RE.lastIndex = i;
    }
    if (i < text.length) put(text.slice(i));
  }
  function emojiOnly(t) {
    t = String(t || "").replace(/\s+/g, "");
    if (!t || t.length > 24) return false;
    try {
      if (!/^(?:\p{Extended_Pictographic}|\p{Emoji_Modifier}|\p{Regional_Indicator}|\u200d|\ufe0f)+$/u.test(t)) return false;
      var n = window.Intl && Intl.Segmenter ? Array.from(new Intl.Segmenter().segment(t)).length : Array.from(t).length;
      return n <= 3;
    } catch (e) { return false; }
  }
  function hue(id) { return 1 + (Math.abs(Number(id) || 0) % 6); }
  function build(m, it) {
    var mine = it.mine;
    var box = el("div", "chat-msg hue-" + hue(m.user_id) + (mine ? " is-mine" : "") + (it.tmp ? " is-tmp" : ""));
    box.dataset.id = m.id;
    if (!mine) {
      var initial = (String(m.user_name || "?").trim().charAt(0) || "?").toUpperCase();
      var av = el("span", "chat-avatar", initial);
      av.setAttribute("aria-hidden", "true"); av.setAttribute("data-i18n-skip", "");
      if (m.av) {
        var im = el("img"); im.alt = ""; im.decoding = "async";
        im.src = "api/avatar/" + m.user_id + "?v=" + m.av;
        im.addEventListener("load", function () { av.textContent = ""; av.appendChild(im); av.classList.add("has-img"); });
      }
      box.appendChild(av);
    }
    var bub = el("div", "chat-bubble"); bub.tabIndex = 0;
    if (!mine) { var nm = el("strong", "chat-name", m.user_name); nm.setAttribute("data-i18n-skip", ""); bub.appendChild(nm); }
    var parsed = parseAtt(m.body);
    it.parsed = parsed;
    if (parsed.fw) bub.appendChild(MsgX.fwBox(parsed.fw));
    if (parsed.re) bub.appendChild(quoteBox(parsed.re));
    if (parsed.att) bub.appendChild(attCard(parsed.att));
    if (parsed.img) { bub.appendChild(MsgX.photoBox(parsed.img)); box.classList.add("is-photo"); if (!parsed.text) box.classList.add("is-bare"); }
    if (parsed.voice) { bub.appendChild(MsgX.voiceBox(parsed.voice)); box.classList.add("is-voice"); if (!parsed.text) box.classList.add("is-bare"); }
    if (parsed.video) { bub.appendChild(MsgX.videoBox(parsed.video)); if (!parsed.text) box.classList.add("is-bare"); }
    if (parsed.file) { bub.appendChild(MsgX.fileBox(parsed.file)); if (!parsed.text) box.classList.add("is-bare"); }
    var body = el("p", "chat-body"); body.setAttribute("dir", "auto"); body.setAttribute("data-i18n-skip", "");
    if (parsed.poll) { box.classList.add("is-poll", "is-bare"); it.pollNode = el("div"); bub.appendChild(it.pollNode); paintPoll(it); }
    if (parsed.at && !mine && (parsed.at.u || []).some(function (x) { return me && x[0] === me.id; })) box.classList.add("is-tome");
    appendRich(body, parsed.text, parsed.at);
    var big = !parsed.re && !parsed.att && !parsed.img && !parsed.voice && !parsed.video && !parsed.file && !parsed.fw && emojiOnly(parsed.text);
    if (big) box.classList.add("is-emoji");
    var meta = el("span", "chat-meta");
    if (m.edited_at) meta.appendChild(el("span", "chat-edited", "مُعدَّلة"));
    meta.appendChild(el("span", "chat-time", new Date(m.created_at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })));
    if (mine) { it.ticks = el("span", "chat-ticks"); it.ticks.setAttribute("role", "img"); meta.appendChild(it.ticks); }
    if (big) { bub.appendChild(body); bub.appendChild(meta); } // الإيموجي الكبير: الوقت تحته في حبة
    else { body.appendChild(meta); bub.appendChild(body); }
    var more = el("button", "chat-more"); more.type = "button"; more.setAttribute("aria-label", "خيارات الرسالة"); more.setAttribute("aria-haspopup", "menu");
    more.addEventListener("click", function (e) { e.stopPropagation(); var r = more.getBoundingClientRect(); openMenu(it, r.left, r.bottom); });
    bub.appendChild(more);
    it.rxNode = null; it.bub = bub; paintRx(it);
    box.appendChild(bub);
    gestures(box, bub, it);
    return box;
  }

  /* ---------- التفاعلات ---------- */
  function rxOf(it) { return { kind: "room", id: it.id, rx: it.rx || [], set: function (rx) { setRx(it, rx); }, fail: fail }; }
  function paintRx(it) {
    if (it.rxNode) { it.rxNode.remove(); it.rxNode = null; }
    if (it.rx && it.rx.length) { it.rxNode = MsgX.rxRow(rxOf(it)); it.bub.appendChild(it.rxNode); }
  }
  function setRx(it, rx) { if (MsgX.same(it.rx, rx)) return; var stick = nearBottom(); it.rx = rx || []; paintRx(it); if (stick) toEnd(false); }

  /* ---------- التصويت ---------- */
  function paintPoll(it) {
    var n = MsgX.pollBox(it.parsed.poll, { st: it.poll, off: it.tmp, sel: it.pollSel || (it.pollSel = []), vote: function (v) { return sendVote(it, v); } });
    it.pollNode.replaceWith(n); it.pollNode = n;
  }
  function setPoll(it, st) { if (!it.pollNode || !st || JSON.stringify(it.poll) === JSON.stringify(st)) return; var stick = nearBottom(); it.poll = st; paintPoll(it); if (stick) toEnd(false); }
  function sendVote(it, v) {
    return api("POST", "vote", { message_id: it.id, opts: v }).then(function (r) { if (r.status === 200) { if (!v.length) it.pollSel = []; setPoll(it, r.j.poll); note(""); } else { fail(r); paintPoll(it); } });
  }
  function newPoll() {
    var to = room;
    MsgX.pollForm(function (p) {
      return api("POST", "send", { room: to, poll: p }).then(function (r) {
        if (r.status === 201) { note(""); if (to === room) { toEnd(false); poll(); } return ""; }
        return r.status === 0 ? "تعذر الاتصال، تحقق من الإنترنت." : ERR[r.j.error] || "حدث خطأ، حاول مرة أخرى.";
      });
    });
  }

  /* ---------- الرسالة المثبتة ---------- */
  function paintPin() {
    MsgX.pinBar($("pinBar"), { pin: pinned, canUnpin: !!(me && me.mod), jump: function (id) { jumpTo(id, 10); }, unpin: function (id) { setPin(id, false); } });
  }
  function setPin(id, on) { MsgX.pin("room", id, on).then(function (r) { if (r.status === 200) poll(); else fail(r); }); }

  /* ---------- قائمة الرسالة (ضغطة مطوّلة / زر أيمن / لوحة المفاتيح) والسحب للرد ---------- */
  var menuFor = null;
  function closeMenu() { var c = $("ctx"); if (!c.hidden) c.hidden = true; if (menuFor) { menuFor.node.classList.remove("is-picked"); menuFor = null; } }
  function copyText(t) {
    var done = function () { MS.toast ? MS.toast("تم النسخ.") : note("تم النسخ."); };
    if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(t).then(done, function () { /* محجوب */ }); return; }
    var ta = el("textarea"); ta.value = t; document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); done(); } catch (e) { /* لا نسخ */ }
    ta.remove();
  }
  function openMenu(it, x, y) {
    if (it.tmp) return;
    closeMenu();
    var c = $("ctx"), mine = it.mine, mod = me && me.mod;
    c.textContent = "";
    c.appendChild(MsgX.rxBar(rxOf(it), closeMenu));
    function row(label, fn, danger, ico) {
      var b = el("button", "chat-ctx-row" + (danger ? " is-danger" : ""), label); b.type = "button"; b.setAttribute("role", "menuitem");
      if (ico) b.dataset.ico = ico;
      b.addEventListener("click", function () { closeMenu(); fn(); });
      c.appendChild(b);
    }
    row("رد", function () { startReply({ id: it.id, n: it.m.user_name, t: replyText(it.parsed) }); }, false, "reply");
    var txt = it.parsed.text || (it.parsed.att && it.parsed.att.title) || "";
    if (txt) row("نسخ الرسالة", function () { copyText(txt); }, false, "copy");
    var pl = it.parsed.poll, ps = it.poll;
    if (pl && ps && !ps.x && ps.me.length) row("سحب صوتي", function () { sendVote(it, []); }, false, "retry");
    if (pl && !(ps && ps.x) && (mine || (mod && it.m.can_mod))) row("إنهاء التصويت", function () { api("POST", "closepoll", { message_id: it.id }).then(function (r) { if (r.status === 200) setPoll(it, r.j.poll); else fail(r); }); }, false, "check");
    if (!pl) row("إعادة توجيه", function () { MsgX.forward({ kind: "room", id: it.id }, function (to) { if (to.room && to.id === room) poll(); }); }, false, "forward");
    if (mine && Date.now() - it.m.created_at < 48 * 3600000 && it.parsed.text && !it.parsed.fw) row("تعديل", function () { startEdit(it); }, false, "edit");
    if (mod) { var isPin = !!pinned && pinned.id === it.id; row(isPin ? "إلغاء التثبيت" : "تثبيت", function () { setPin(it.id, !isPin); }, false, "pin"); }
    if (mine || (me && me.mod)) row("شوهدت بواسطة", function () { showSeenBy(it); }, false, "seen");
    if (!mine) row("رسالة خاصة", function () { location.href = "dm.html?u=" + it.m.user_id; }, false, "dm");
    if (!mine) row("إبلاغ", function () {
      var why = window.prompt(I18N_t("اكتب سبب البلاغ"));
      if (why) api("POST", "report", { message_id: it.id, reason: why }).then(function (r) { r.status === 200 ? note("تم إرسال البلاغ.") : fail(r); });
    }, false, "report");
    if (mod && !mine && it.m.can_mod) row("كتم 10 دقائق", function () {
      api("POST", "mute", { user_id: it.m.user_id, minutes: 10 }).then(function (r) { r.status === 200 ? note("تم الكتم.") : fail(r); });
    }, false, "mute");
    var canDel = mine ? (mod || Date.now() - it.m.created_at <= 15 * 60 * 1000) : (mod && it.m.can_mod); // ما يقبله الخادم فقط
    if (canDel) row("حذف", function () { api("POST", "delete", { message_id: it.id }).then(function (r) { r.status === 200 ? drop(it.id) : fail(r); }); }, true, "delete");
    if (window.I18N && I18N.apply) try { I18N.apply(c); } catch (e) { /* ترجمة اختيارية */ }
    c.hidden = false; menuFor = it; it.node.classList.add("is-picked");
    var w = c.offsetWidth, h = c.offsetHeight, vw = window.innerWidth, vh = window.innerHeight;
    var left = Math.min(Math.max(8, x), vw - w - 8), top = y + 6 + h > vh - 8 ? Math.max(8, y - h - 6) : y + 6;
    c.style.setProperty("--cx", left + "px"); c.style.setProperty("--cy", top + "px");
    var f = c.querySelector(".chat-ctx-row"); if (f) f.focus({ preventScroll: true });
  }
  document.addEventListener("pointerdown", function (e) { if (!$("ctx").hidden && !e.target.closest("#ctx")) closeMenu(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") { closeMenu(); closeSeen(); $("emojiPanel").hidden = true; if (editing || replyTo) { if (editing) stopEdit(); replyTo = null; paintPending(); } } });
  $("log").addEventListener("scroll", function () { closeMenu(); badgeUpdate(); if ($("log").scrollTop < 240) loadOlder(); }, { passive: true });
  window.addEventListener("resize", closeMenu);

  function gestures(box, bub, it) {
    var timer = null, sx = 0, sy = 0, dx = 0, swiping = false, fired = false, active = false;
    function clear() { clearTimeout(timer); timer = null; }
    bub.addEventListener("contextmenu", function (e) { e.preventDefault(); clear(); openMenu(it, e.clientX, e.clientY); });
    bub.addEventListener("dblclick", function (e) { if (!COARSE && !it.tmp && !e.target.closest("a, button")) startReply({ id: it.id, n: it.m.user_name, t: replyText(it.parsed) }); }); // الكمبيوتر: نقرتان للرد
    bub.addEventListener("keydown", function (e) {
      if (e.key === "ContextMenu" || (e.key === "F10" && e.shiftKey) || (e.key === "Enter" && e.target === bub)) {
        e.preventDefault(); var r = bub.getBoundingClientRect(); openMenu(it, r.left + 12, r.bottom - 8);
      }
    });
    bub.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse" || e.target.closest("a, button") || it.tmp) return;
      active = true; fired = false; swiping = false; sx = e.clientX; sy = e.clientY; dx = 0;
      timer = setTimeout(function () { fired = true; active = false; openMenu(it, sx, sy); }, 460);
    });
    bub.addEventListener("pointermove", function (e) {
      if (!active) return;
      var mx = e.clientX - sx, my = e.clientY - sy;
      if (!swiping && Math.abs(mx) + Math.abs(my) > 8) clear();
      if (!swiping && mx < -10 && Math.abs(mx) > Math.abs(my) * 1.5) { swiping = true; try { bub.setPointerCapture(e.pointerId); } catch (x) { /* لا التقاط */ } }
      if (swiping) { dx = Math.max(mx, -88); box.style.setProperty("--sw", dx + "px"); box.style.setProperty("--swp", Math.min(1, Math.abs(dx) / 56)); }
    });
    function end() {
      clear();
      if (swiping && dx <= -56) startReply({ id: it.id, n: it.m.user_name, t: replyText(it.parsed) });
      box.classList.remove("is-swiping"); box.style.removeProperty("--sw"); box.style.removeProperty("--swp");
      active = false; swiping = false;
    }
    bub.addEventListener("pointerup", end); bub.addEventListener("pointercancel", end);
    bub.addEventListener("pointermove", function () { if (swiping) box.classList.add("is-swiping"); });
    bub.addEventListener("click", function (e) { if (fired) { e.preventDefault(); e.stopPropagation(); fired = false; } }, true);
  }

  /* «شوهدت بواسطة»: لصاحب الرسالة وللمشرف فقط (الخادم يتحقق) */
  function closeSeen() { $("seenSheet").hidden = true; }
  function showSeenBy(it) {
    var sh = $("seenSheet"), list = $("seenList"); list.textContent = "";
    $("seenCount").textContent = ""; sh.hidden = false;
    list.appendChild(el("p", "chat-sheet-empty", "جارٍ التحميل…"));
    api("GET", "seenby?message_id=" + it.id).then(function (r) {
      list.textContent = "";
      if (r.status !== 200) { list.appendChild(el("p", "chat-sheet-empty", "لا يمكن عرض هذه القائمة.")); return; }
      if (!r.j.items.length) { list.appendChild(el("p", "chat-sheet-empty", "لم يشاهدها أحد بعد.")); return; }
      $("seenCount").textContent = String(r.j.total);
      r.j.items.forEach(function (u) {
        var row = el("div", "chat-seen-row hue-" + hue(u.id));
        var av = el("span", "chat-avatar", (String(u.name || "?").trim().charAt(0) || "?").toUpperCase()); av.setAttribute("aria-hidden", "true");
        if (u.av) { var im = el("img"); im.alt = ""; im.src = "api/avatar/" + u.id + "?v=" + u.av; im.addEventListener("load", function () { av.textContent = ""; av.appendChild(im); }); }
        row.appendChild(av);
        var nm = el("strong", "", u.name); nm.setAttribute("data-i18n-skip", ""); row.appendChild(nm);
        list.appendChild(row);
      });
    });
    if (window.I18N && I18N.apply) try { I18N.apply(sh); } catch (e) { /* ترجمة اختيارية */ }
  }
  $("seenX").addEventListener("click", closeSeen);
  $("seenSheet").addEventListener("click", function (e) { if (e.target === $("seenSheet")) closeSeen(); });

  /* ---------- القراءة: لا تُرسل إلا حين تظهر الرسالة فعلاً والصفحة مرئية ---------- */
  var io = ("IntersectionObserver" in window) ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { var id = Number(e.target.dataset.id); if (!id) return; if (e.isIntersecting) vis[id] = 1; else delete vis[id]; });
    scheduleRead();
  }, { root: $("log"), threshold: 0.5 }) : null;
  function maxVisible() {
    var mx = 0;
    if (io) for (var k in vis) mx = Math.max(mx, Number(k));
    else if (nearBottom(40) && items.length) mx = items[items.length - 1].id;
    return mx;
  }
  function scheduleRead() {
    var mv = maxVisible();
    if (mv > readMark && !document.hidden) { readMark = mv; badgeUpdate(); }
    clearTimeout(readTimer);
    readTimer = setTimeout(sendRead, 500);
  }
  var countTimer = null; // بعد القراءة يُحدَّث عدّاد القائمة
  function sendRead() {
    if (!room || document.hidden || busy) return;
    var up = Math.max(maxVisible(), 0);
    if (up <= Math.max(readAck, lastRead || 0) || up <= 0) return;
    busy = true;
    api("POST", "read", { room: room, upTo: up }).then(function (r) {
      busy = false;
      if (r.status === 200) { readAck = Math.max(readAck, r.j.lastRead || 0); clearTimeout(countTimer); countTimer = setTimeout(dmCount, 1500); }
      else if (r.status === 429) { clearTimeout(readTimer); readTimer = setTimeout(sendRead, 1200); }
      if (maxVisible() > readAck) { clearTimeout(readTimer); readTimer = setTimeout(sendRead, 800); }
    });
  }

  /* ---------- زر النزول وعدّاد غير المقروء ---------- */
  function unreadLocal() {
    var n = 0, from = Math.max(readMark, readAck, lastRead || 0);
    items.forEach(function (it) { if (!it.mine && !it.tmp && it.id > from) n++; });
    return n;
  }
  function badgeUpdate() {
    var down = $("toBottom"), far = !nearBottom(160), n = far ? unreadLocal() : 0;
    down.classList.toggle("show", far);
    var b = $("toBottomN"); b.textContent = n ? String(n) : ""; b.hidden = !n;
    down.setAttribute("aria-label", I18N_t("انتقل إلى آخر الرسائل") + (n ? " (" + n + ")" : ""));
  }
  $("toBottom").addEventListener("click", function () { toEnd(true); });

  /* ---------- المرفقات ---------- */
  var ATT = "[[att]]";
  var RE = "[[re]]";
  var HREF_OK = /^(?!\/\/)[\w\-.\/?=&#%]+$/;
  function parseAtt(body) { var p = MsgX.parts(body); if (p.att && !HREF_OK.test(p.att.href || "")) delete p.att; if (p.re && !p.re.id) delete p.re; return p; }
  var ATT_ICO = { lecture: "book", announcement: "bell", tomorrow: "calendar", week: "calendar" };
  var ATT_LBL = { lecture: "ملف محاضرة", announcement: "تبليغ", tomorrow: "محاضرات غداً", week: "الجدول الأسبوعي" };
  function attCard(a) {
    var c = el("a", "chat-att att-" + a.type);
    c.href = a.href;
    var ico = el("span", "chat-att-ico"); ico.appendChild(MS.icon(ATT_ICO[a.type] || "book", 20)); c.appendChild(ico);
    var t = el("span", "chat-att-txt");
    t.appendChild(el("small", "", ATT_LBL[a.type] || ""));
    t.appendChild(el("strong", "", a.title));
    if (a.sub) t.appendChild(el("span", "chat-att-sub", a.sub));
    c.appendChild(t);
    return c;
  }
  var replyTo = null, editing = null;
  function startEdit(it) {
    replyTo = null; pend = null; editing = it;
    $("msg").value = it.parsed.text; $("msg").dispatchEvent(new Event("input")); paintPending(); $("msg").focus();
  }
  /* استبدال فقاعة بعد تعديل نصها (من المرسل أو من الاستعلام) */
  function rebuild(it) {
    var old = it.node; it.node = build(it.m, it);
    if (it.mine) { var st = it.st; it.st = ""; setState(it, st || "sent"); }
    if (io) { io.unobserve(old); io.observe(it.node); }
    old.replaceWith(it.node); seen[it.id] = it.node; layout();
  }
  function replyText(p) { return MsgX.brief(p); }
  function quoteBox(r) {
    var q = el("button", "chat-quote"); q.type = "button";
    q.appendChild(el("strong", "", r.n || ""));
    q.appendChild(el("span", "", r.t || ""));
    q.addEventListener("click", function (e) {
      e.stopPropagation();
      jumpTo(Number(r.id), 6);
    });
    return q;
  }
  function stopEdit() { editing = null; setMsg(MsgX.draft(dkey())); } // يعود النص الذي كان يكتبه قبل التعديل
  function startReply(r) { if (editing) stopEdit(); replyTo = r; paintPending(); $("msg").focus(); }
  function paintPending() {
    var box = $("pending"); box.textContent = ""; box.hidden = !pend && !replyTo && !editing;
    $("send").classList.toggle("is-edit", !!editing); $("send").setAttribute("aria-label", I18N_t(editing ? "حفظ التعديل" : "إرسال"));
    if (editing) {
      var eb = el("div", "chat-pending-row chat-replying is-edit");
      var eq = el("span", "chat-quote is-static"); eq.appendChild(el("strong", "", "تعديل الرسالة"));
      var es = el("span", "", editing.parsed.text); es.setAttribute("data-i18n-skip", ""); eq.appendChild(es);
      eb.appendChild(eq);
      var ex = el("button", "chat-pending-x", "✕"); ex.type = "button"; ex.setAttribute("aria-label", "إلغاء التعديل");
      ex.addEventListener("click", function () { stopEdit(); paintPending(); });
      eb.appendChild(ex); box.appendChild(eb);
    }
    if (replyTo) {
      var rb = el("div", "chat-pending-row chat-replying");
      var q = el("span", "chat-quote is-static"); q.appendChild(el("strong", "", replyTo.n || "")); q.appendChild(el("span", "", replyTo.t || ""));
      rb.appendChild(q);
      var rx = el("button", "chat-pending-x", "✕"); rx.type = "button"; rx.setAttribute("aria-label", "إلغاء الرد");
      rx.addEventListener("click", function () { replyTo = null; paintPending(); });
      rb.appendChild(rx); box.appendChild(rb);
    }
    if (pend) {
      var ab = el("div", "chat-pending-row"); ab.appendChild(attCard(pend));
      var x = el("button", "chat-pending-x", "✕"); x.type = "button"; x.setAttribute("aria-label", "إزالة المرفق");
      x.addEventListener("click", function () { pend = null; paintPending(); });
      ab.appendChild(x); box.appendChild(ab);
    }
    sendBtnState();
  }
  function pick(a) { pend = a; paintPending(); closeSheet(); $("msg").focus(); }

  /* ورقة الاختيار: قائمة بخطوات (نوع المرفق ← المادة ← المحاضرة) */
  var stack = [];
  function showSheet(title, rows) {
    $("sheet").hidden = false;
    $("sheetTitle").textContent = window.I18N && I18N.t ? I18N.t(title) : title;
    $("sheetBack").hidden = stack.length <= 1;
    var list = $("sheetList"); list.textContent = "";
    if (!rows.length) list.appendChild(el("p", "chat-sheet-empty", "لا يوجد شيء للاختيار."));
    rows.forEach(function (r) {
      var b = el("button", "chat-sheet-row"); b.type = "button";
      if (r.icon) { var i = el("span", "chat-sheet-ico"); i.appendChild(MS.icon(r.icon, 20)); b.appendChild(i); }
      var t = el("span", "chat-sheet-txt"); t.appendChild(el("strong", "", r.title)); if (r.sub) t.appendChild(el("small", "", r.sub)); b.appendChild(t);
      b.addEventListener("click", r.go);
      list.appendChild(b);
    });
    if (window.I18N && I18N.apply) try { I18N.apply($("sheet")); } catch (e) { /* ترجمة اختيارية */ }
  }
  function closeSheet() { $("sheet").hidden = true; stack = []; $("attachBtn").focus(); }
  function push(title, rows) { stack.push({ title: title, rows: rows }); showSheet(title, rows); }
  function back() { stack.pop(); var top = stack[stack.length - 1]; if (top) showSheet(top.title, top.rows); else closeSheet(); }
  function two(n) { return ("0" + n).slice(-2); }
  function isoDay(d) { return d.getFullYear() + "-" + two(d.getMonth() + 1) + "-" + two(d.getDate()); }

  /* كل الملفات المرفوعة على المنصة (محاضرات وملازم واختبارات)، الأحدث أولاً، مع بحث */
  function allFiles() {
    var rows = [];
    (typeof COURSES !== "undefined" ? COURSES : []).forEach(function (c) {
      var cn = c.nameAr || c.name;
      c.lectures.forEach(function (l) {
        if (l.draft) return;
        l.files.forEach(function (f) {
          if (f.draft) return;
          rows.push({ added: f.added || "", title: f.label || l.title, sub: cn + " · " + I18N_t("المحاضرة") + " " + l.number, hay: [f.label, l.title, cn, c.name].join(" "),
            att: { type: "lecture", title: f.label || l.title, sub: cn + " · " + I18N_t("المحاضرة") + " " + l.number, href: "course.html?id=" + encodeURIComponent(c.id) + "#lec-" + l.number } });
        });
      });
      (c.extras || []).forEach(function (f) {
        rows.push({ added: f.added || "", title: f.label, sub: cn, hay: [f.label, cn, c.name].join(" "),
          att: { type: "lecture", title: f.label, sub: cn, href: "course.html?id=" + encodeURIComponent(c.id) } });
      });
    });
    rows.sort(function (a, b) { return a.added < b.added ? 1 : a.added > b.added ? -1 : 0; });
    return rows;
  }
  function filesSheet() {
    var all = allFiles();
    stack.push({ title: "اختر ملفاً", rows: [] });
    $("sheet").hidden = false;
    $("sheetTitle").textContent = I18N_t("اختر ملفاً");
    $("sheetBack").hidden = false;
    var list = $("sheetList"); list.textContent = "";
    var q = el("input", "field chat-sheet-search"); q.type = "search"; q.placeholder = I18N_t("ابحث عن ملف أو مادة");
    list.appendChild(q);
    var holder = el("div", "chat-sheet-files"); list.appendChild(holder);
    function paint() {
      var key = MS.norm ? MS.norm(q.value) : q.value.toLowerCase();
      holder.textContent = "";
      var shown = all.filter(function (r) { return !key || (MS.norm ? MS.norm(r.hay) : r.hay.toLowerCase()).indexOf(key) >= 0; }).slice(0, 80);
      if (!shown.length) holder.appendChild(el("p", "chat-sheet-empty", "لا يوجد شيء للاختيار."));
      shown.forEach(function (r) {
        var b = el("button", "chat-sheet-row"); b.type = "button";
        var i = el("span", "chat-sheet-ico"); i.appendChild(MS.icon("book", 20)); b.appendChild(i);
        var t = el("span", "chat-sheet-txt"); t.appendChild(el("strong", "", r.title)); t.appendChild(el("small", "", r.sub)); b.appendChild(t);
        b.addEventListener("click", function () { pick(r.att); });
        holder.appendChild(b);
      });
    }
    q.addEventListener("input", paint); paint();
  }
  function announcementRows() {
    push("اختر تبليغاً", []);
    fetch("api/announcements", { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : { items: [] }; }).then(function (d) {
      var rows = (d.items || []).slice(0, 15).map(function (a) {
        return { icon: "bell", title: a.title, sub: a.by, go: function () { pick({ type: "announcement", title: a.title, sub: String(a.body || "").slice(0, 140), href: "index.html#announcements" }); } };
      });
      var top = stack[stack.length - 1]; if (top) top.rows = rows; showSheet("اختر تبليغاً", rows);
    }).catch(function () { /* تبقى القائمة فارغة */ });
  }
  var DAYS_AR = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
  function tomorrowAttach() {
    var d = new Date(); d.setDate(d.getDate() + 1); var day = isoDay(d);
    fetch("api/timetable?from=" + day + "&to=" + day, { credentials: "same-origin", cache: "no-store" }).then(function (r) {
      if (r.status === 401 || r.status === 403) { note("الجدول متاح لطلاب الكورس الثالث فقط."); closeSheet(); return null; }
      return r.json();
    }).then(function (j) {
      if (!j) return;
      var items = (j.items || []).filter(function (o) { return o.date === day && o.state !== "cancelled" && o.state !== "moved"; });
      if (!items.length) { note("لا محاضرات غداً."); closeSheet(); return; }
      var sub = items.map(function (o) { return o.start + " " + o.subject + (o.room ? " (" + o.room + ")" : ""); }).join("\n");
      pick({ type: "tomorrow", title: I18N_t(DAYS_AR[d.getDay()]) + " " + d.getDate() + "/" + (d.getMonth() + 1), sub: sub, href: "timetable.html?date=" + day });
    }).catch(function () { note("تعذر الاتصال، تحقق من الإنترنت."); closeSheet(); });
  }
  function openSheet() {
    stack = [];
    push("إرفاق", [
      { icon: "plus", title: "صورة", sub: "من جهازك أو الكاميرا", go: function () { closeSheet(); MsgX.choose(photo); } },
      { icon: "plus", title: "فيديو", sub: "حتى 20 ميغابايت", go: function () { closeSheet(); MsgX.pickFiles("video/*", false, big); } },
      { icon: "book", title: "ملف من جهازك", sub: "PDF وWord وPowerPoint وExcel حتى 20 ميغابايت", go: function () { closeSheet(); MsgX.pickFiles(MsgX.DOCS, false, big); } },
      { icon: "chart", title: "إنشاء تصويت", sub: "سؤال وخيارات لطلاب الكورس", go: function () { closeSheet(); newPoll(); } },
      { icon: "book", title: "ملفات المنصة", sub: "كل الملفات المرفوعة: اختر ملفاً", go: filesSheet },
      { icon: "bell", title: "تبليغ", sub: "من تبليغات الدفعة", go: announcementRows },
      { icon: "calendar", title: "جدول محاضرات غداً", sub: "محاضرات الغد ومواعيدها", go: tomorrowAttach },
      { icon: "calendar", title: "الجدول الأسبوعي كامل", sub: "رابط الجدول الجامعي", go: function () { pick({ type: "week", title: I18N_t("الجدول الأسبوعي كامل"), sub: "", href: "timetable.html" }); } }
    ]);
  }
  $("attachBtn").addEventListener("click", openSheet);
  /* لوحة إيموجي صغيرة (رموز النظام فقط، لا صور) */
  var EMOJI = "😀 😂 🤣 😊 😍 🥰 😘 😎 🤔 😅 😢 😭 😡 😴 🤗 🙏 👍 👎 👏 🙌 💪 👌 ✌️ 🤝 ❤️ 💙 💚 💔 🔥 ⭐ ✨ 🎉 💯 ✅ ❌ ⚠️ 📚 📖 📝 📌 🩺 💊 🧠 🫀 🦴 🧪 🕐 ☕".split(" ");
  $("emojiBtn").addEventListener("click", function () {
    var pn = $("emojiPanel");
    if (!pn.hidden) { pn.hidden = true; return; }
    if (!pn.childNodes.length) EMOJI.forEach(function (e) {
      var b = el("button", "chat-emoji-k", e); b.type = "button"; b.setAttribute("data-i18n-skip", "");
      b.addEventListener("click", function () {
        var x = $("msg"), a = x.selectionStart == null ? x.value.length : x.selectionStart, z = x.selectionEnd == null ? a : x.selectionEnd;
        x.value = x.value.slice(0, a) + e + x.value.slice(z); x.selectionStart = x.selectionEnd = a + e.length; x.dispatchEvent(new Event("input"));
      });
      pn.appendChild(b);
    });
    pn.hidden = false;
  });
  document.addEventListener("pointerdown", function (e) { if (!$("emojiPanel").hidden && !e.target.closest("#emojiPanel, #emojiBtn")) $("emojiPanel").hidden = true; });
  $("sheetX").addEventListener("click", closeSheet);
  $("sheetBack").addEventListener("click", back);
  $("sheet").addEventListener("click", function (e) { if (e.target === $("sheet")) closeSheet(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !$("sheet").hidden) closeSheet(); });

  /* ---------- السجل الأقدم: عند الاقتراب من أعلى القائمة، مع تثبيت موضع القراءة ---------- */
  function olderState(on) {
    if (!olderBox) return;
    olderBox.hidden = !on;
  }
  function prependMsgs(list, rx, polls) { // list بترتيب تصاعدي
    var log = $("log"), h0 = log.scrollHeight, t0 = log.scrollTop;
    var anchor = items[0] ? (items[0].dayNode || items[0].divNode || items[0].node) : null;
    var add = [];
    list.forEach(function (m) {
      if (seen[m.id]) return;
      var it = { id: m.id, m: m, mine: !!(me && m.user_id === me.id), tmp: false, st: "", rx: (rx || {})[m.id], poll: (polls || {})[m.id] };
      it.node = build(m, it);
      log.insertBefore(it.node, anchor);
      seen[m.id] = it.node; add.push(it);
    });
    items = add.concat(items);
    layout();
    add.forEach(function (it) { if (it.mine) setState(it, it.m.seen > 0 ? "seen" : "sent"); if (io) io.observe(it.node); });
    log.scrollTop = t0 + (log.scrollHeight - h0);
  }
  function loadOlder(done, upto) {
    var first = items.filter(function (x) { return !x.tmp; })[0];
    if (!room || !hasOlder || loadingOlder || fresh || !first) { if (done) done(false); return; }
    loadingOlder = true; olderState(true);
    var mine = room;
    api("GET", "messages?room=" + room + "&before=" + first.id + (upto ? "&upto=" + upto : "")).then(function (r) {
      loadingOlder = false; olderState(false);
      if (mine !== room) return;
      if (r.status !== 200) { if (r.status !== 0) fail(r); if (done) done(false); return; }
      hasOlder = !!r.j.older;
      prependMsgs(r.j.items || [], r.j.rx, r.j.polls);
      if (done) done(true);
      else if (hasOlder && $("log").scrollHeight <= $("log").clientHeight + 40) loadOlder(); // الشاشة لم تمتلئ بعد
    });
  }
  /* الانتقال إلى رسالة مقتبسة: يحمّل الأقدم حتى يجدها (حد أقصى tries صفحات) */
  function jumpTo(id, tries) {
    var n = seen[id];
    if (n) {
      n.scrollIntoView({ block: "center", behavior: "smooth" });
      n.classList.add("flash"); setTimeout(function () { n.classList.remove("flash"); }, 1200);
      return;
    }
    if (!hasOlder || tries <= 0) { note("الرسالة الأصلية غير متاحة."); return; }
    loadOlder(function (ok) { if (ok) jumpTo(id, tries - 1); }, id);
  }

  /* ---------- الاستعلام: يوقظه التحديث الفوري؛ والدوري احتياط ولعلامات القراءة ---------- */
  function applySeen(id, n) { var i = items.findIndex(function (x) { return x.id === id; }); if (i >= 0 && items[i].mine && !items[i].tmp) setState(items[i], n > 0 ? "seen" : "sent"); }
  function waitingRead() {
    for (var i = items.length - 1; i >= 0; i--) { var it = items[i]; if (it.mine && !it.tmp) return it.st !== "seen" && Date.now() - it.m.created_at < 180000; }
    return false;
  }
  function schedule() {
    clearTimeout(pollTimer);
    if (!room) return;
    pollTimer = setTimeout(poll, live && live.ok ? (waitingRead() ? 8000 : 45000) : (waitingRead() ? 5000 : 15000));
  }
  function poll() {
    if (!room || document.hidden) { schedule(); return; }
    if (polling === room) { pollAgain = true; return; }
    var mine = room, first0 = items.filter(function (x) { return !x.tmp; })[0];
    polling = room; pollAgain = false;
    api("GET", "messages?room=" + room + "&after=" + last + "&since=" + since + (first0 ? "&from=" + first0.id : "")).then(function (r) {
      if (mine !== room) return;
      polling = false;
      if (r.status !== 200) { if (r.status !== 0) fail(r); schedule(); return; }
      if (r.j.now) since = r.j.now;
      (r.j.gone || []).forEach(function (id) { drop(id); });
      (r.j.edited || []).forEach(function (e) {
        var it = items.filter(function (x) { return x.id === e.id; })[0];
        if (it && (it.m.body !== e.body || it.m.edited_at !== e.edited_at)) { it.m.body = e.body; it.m.edited_at = e.edited_at; rebuild(it); }
      });
      var firstLoad = fresh;
      if (firstLoad) { lastRead = r.j.lastRead; readAck = lastRead || 0; readMark = readAck; srvUnread = r.j.unread || 0; hasOlder = !!r.j.older; }
      else if (r.j.lastRead != null) { lastRead = Math.max(lastRead || 0, r.j.lastRead); }
      if (firstLoad && lastRead != null && srvUnread > 0) {
        var f = r.j.items.filter(function (m) { return m.id > lastRead && !(me && m.user_id === me.id); })[0];
        if (f) divId = f.id;
      }
      r.j.items.forEach(function (m) {
        if (me && me.id === m.user_id) { // رسالتي: قد تكون الفقاعة المتفائلة ما زالت قائمة
          var tp = items.filter(function (x) { return x.tmp && x.m.body === m.body; })[0];
          if (tp) { settle(tp, m); last = Math.max(last, m.id); return; }
        }
        addMsg(m); last = Math.max(last, m.id);
      });
      items.forEach(function (it) { if (!it.tmp && it.id >= (r.j.rxFrom || 0)) { setRx(it, (r.j.rx || {})[it.id]); setPoll(it, (r.j.polls || {})[it.id]); } });
      pinned = r.j.pin || null; paintPin();
      Object.keys(r.j.ticks || {}).forEach(function (id) { applySeen(Number(id), r.j.ticks[id]); });
      r.j.items.forEach(function (m) { if (m.seen != null) applySeen(m.id, m.seen); });
      if (firstLoad) {
        fresh = false;
        var dn = items.filter(function (x) { return x.id === divId; })[0];
        if (dn) $("log").scrollTop = Math.max(0, (dn.divNode || dn.node).offsetTop - 12);
        else toEnd(false);
        badgeUpdate();
        if (hasOlder && $("log").scrollHeight <= $("log").clientHeight + 40) loadOlder();
      }
      scheduleRead();
      if (r.j.more || pollAgain) { clearTimeout(pollTimer); pollTimer = setTimeout(poll, 300); } // وصل أكثر من صفحة: أكمل فوراً
      else schedule();
    });
  }
  function open(id) {
    editing = null; replyTo = null; pend = null;
    room = id; polling = false; pollAgain = false; pinned = null; last = 0; since = 0; seen = {}; items = []; vis = {}; lastRead = null; readAck = 0; readMark = 0; divId = 0; srvUnread = 0; fresh = true;
    hasOlder = false; loadingOlder = false; mic.cancel(); find.close(); MsgX.stopVoice();
    $("log").textContent = "";
    olderBox = el("div", "chat-older", "جارٍ تحميل الرسائل الأقدم…"); olderBox.hidden = true; olderBox.setAttribute("role", "status");
    if (window.I18N && I18N.apply) try { I18N.apply(olderBox); } catch (e) { /* ترجمة اختيارية */ }
    $("log").appendChild(olderBox);
    badgeUpdate();
    Array.prototype.forEach.call($("rooms").children, function (b) { b.setAttribute("aria-selected", String(Number(b.dataset.id) === id)); });
    var cur = $("rooms").querySelector("[data-id=\"" + id + "\"]");
    if (cur) {
      $("roomTitle").textContent = cur.textContent; $("roomAv").textContent = cur.textContent.trim().charAt(0).toUpperCase();
      var mem = Number(cur.dataset.members);
      subText = mem > 0 ? mem.toLocaleString(loc()) + " " + I18N_t("عضو") : I18N_t("مجموعة الدردشة"); $("roomSub").textContent = subText; $("roomSub").classList.remove("is-live");
    }
    paintPin(); paintPending(); setMsg(MsgX.draft(dkey())); at.reset(); at.ready($("msg").value); poll();
    if (live) live.restart();
  }

  /* ---------- الإرسال المتفائل: ساعة ← ✓ ← ✓✓ ---------- */
  function settle(tp, real) { // تثبيت الفقاعة المؤقتة برقمها الحقيقي
    if (seen[real.id]) { removeTmp(tp); return; }
    delete seen[tp.id];
    tp.id = real.id; tp.m = real; tp.tmp = false; tp.node.dataset.id = real.id; tp.node.classList.remove("is-tmp");
    seen[real.id] = tp.node;
    tp.node.querySelector(".chat-time").textContent = new Date(real.created_at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
    items.sort(function (a, b) { return (a.tmp ? 1 : 0) - (b.tmp ? 1 : 0) || a.id - b.id; });
    if (io) io.observe(tp.node);
    setState(tp, real.seen > 0 ? "seen" : "sent");
    layout();
  }
  function removeTmp(tp) {
    var i = items.indexOf(tp); if (i < 0) return;
    [tp.dayNode, tp.divNode, tp.node].forEach(function (n) { if (n) n.remove(); });
    delete seen[tp.id]; items.splice(i, 1); layout();
  }
  /* صورة أو صوت: فقاعة فورية بالملف المحلي ريثما يُرفع. line(id) ← سطر الملف في نص الرسالة */
  /* الخادم يقبل رسالة كل 1.2 ثانية: كل ما يُرسل يمرّ في دور واحد بترتيبه، وما يُرفض للسرعة يُعاد مرة واحدة.
     prep() وعد يعيد جسم الطلب (بعد رفع الصورة إن وُجدت) */
  var sendQ = Promise.resolve(), sentAt = 0;
  function wait(ms) { return new Promise(function (r) { setTimeout(r, Math.max(0, ms)); }); }
  function postMsg(prep) {
    var go = function (pl) { return api("POST", "send", pl).then(function (r) { sentAt = Date.now(); return r; }); };
    var job = sendQ.then(prep).then(function (pl) {
      return wait(sentAt + 1250 - Date.now()).then(function () { return go(pl); }).then(function (r) { return r.status === 429 ? wait(1400).then(function () { return go(pl); }) : r; });
    });
    sendQ = job.catch(function () { /* يعالجه صاحبه */ });
    return job;
  }
  function sendMedia(line, url, cap, upload) {
    var rt = replyTo, to = room, head = rt ? RE + JSON.stringify({ id: rt.id, n: rt.n, t: rt.t }) + "\n" : "", tail = cap ? "\n" + cap : "";
    var tp = addMsg({ id: "tmp" + (++tmpN), user_id: me.id, user_name: "", body: head + line(url) + tail, created_at: Date.now() }, true);
    replyTo = null; pend = null; paintPending(); note("");
    postMsg(function () {
      return upload().then(function (pid) { tp.m.body = head + line(pid) + tail; var pl = { room: to, body: cap, media: pid }; if (rt) pl.reply_to = rt.id; return pl; });
    }).then(function (r) {
      if (r.status !== 201) { removeTmp(tp); fail(r); return; }
      if (to !== room) return;
      if (items.indexOf(tp) >= 0) settle(tp, r.j.item);
      last = Math.max(last, r.j.item.id); schedule();
    }).catch(function (e) { removeTmp(tp); note(e.message); });
  }
  function photo(files) {
    if (!room || editing) return;
    MsgX.compose(files, $("msg").value.trim(), function (p, cap) {
      clearMsg();
      sendMedia(function (id) { return MsgX.IMG + JSON.stringify({ id: id, w: p.w, h: p.h }); }, p.url, cap, function () { return MsgX.upload(p); });
    }, note);
  }
  /* فيديو أو مستند: يُرفع أولاً خارج طابور الإرسال حتى لا يوقف الرسائل النصية */
  function big(files) {
    if (!room || editing) return;
    var to0 = room;
    MsgX.composeBig(files[0], $("msg").value.trim(), function (p, cap) {
      if (to0 !== room) return;
      clearMsg();
      var up = MsgX.uploadBig(p, note);
      up.then(function (id) {
        if (to0 !== room) { note("لم يُرسل الملف لأنك غيّرت الغرفة أثناء الرفع."); return; }
        sendMedia(function (x) { return MsgX.bigLine(p, x); }, p.url, cap, function () { return Promise.resolve(id); });
      }, function (e) { if (to0 === room && cap) setMsg(cap); note(e.message); });
    }, note);
  }
  var mic = MsgX.recorder({ form: $("form"), btn: $("micBtn"), note: note, ready: function () { return !!room && !editing; }, send: function (p) {
    sendMedia(function (id) { return MsgX.VOICE + JSON.stringify({ id: id, d: p.d, w: p.w }); }, p.url, "", function () { return MsgX.uploadVoice(p); });
  } });
  var find = MsgX.finder({ btn: $("findBtn"), box: $("findBar"), path: function (q) { return "chat/search?room=" + room + "&q=" + q; }, who: function (m) { return me && m.by === me.id ? I18N_t("أنت") : m.n; }, jump: function (id) { jumpTo(id, 6); } });
  MsgX.onPaste($("msg"), photo);
  /* المسودة: ما كُتب ولم يُرسل يبقى لكل غرفة. setMsg يكتب في الحقل، وclearMsg يفرغه ويمسح المسودة */
  function dkey() { return "r" + room; }
  function fit() { var x = $("msg"); x.style.height = "auto"; x.style.height = Math.min(x.scrollHeight, 140) + "px"; x.style.overflowY = x.scrollHeight > 140 ? "auto" : "hidden"; sendBtnState(); }
  function setMsg(v) { $("msg").value = v; fit(); }
  function clearMsg() { setMsg(""); MsgX.draft(dkey(), ""); }
  var at = MsgX.mentions({ input: $("msg"), form: $("form"), load: function () { var rm = room; return api("GET", "members?room=" + rm).then(function (r) { return r.status === 200 && rm === room ? r.j.items : null; }); } });
  function sendBtnState() { var on = !!($("msg").value.trim() || pend); $("send").classList.toggle("show", on); $("send").classList.toggle("is-empty", !on); }
  $("form").addEventListener("submit", function (e) {
    e.preventDefault();
    var body = $("msg").value.trim();
    if ((!body && !pend) || !room) return;
    if (editing) {
      var ed = editing; stopEdit(); paintPending();
      if (body === ed.parsed.text) return;
      api("POST", "edit", { message_id: ed.id, body: body }).then(function (r) {
        if (r.status === 200) { ed.m.body = r.j.item.body; if (r.j.item.edited_at) ed.m.edited_at = r.j.item.edited_at; rebuild(ed); }
        else fail(r);
      });
      return;
    }
    var rt = replyTo, pa = pend, saved = $("msg").value;
    var payload = { room: room, body: body };
    if (pa) payload.attach = pa;
    if (rt) payload.reply_to = rt.id;
    var who = at.find(body); if (who.length) payload.mentions = who.map(function (x) { return x[0]; });
    /* فقاعة مؤقتة فوراً: النص كما سيظهر (الاقتباس والمرفق يُعاد رسمهما من الخادم عند التثبيت) */
    var shown = (who.length ? "[[at]]" + JSON.stringify({ u: who }) + "\n" : "") + (rt ? RE + JSON.stringify({ id: rt.id, n: rt.n, t: rt.t }) + "\n" : "") + (pa ? ATT + JSON.stringify(pa) + (body ? "\n" : "") : "") + body;
    var tp = addMsg({ id: "tmp" + (++tmpN), user_id: me.id, user_name: "", body: shown, created_at: Date.now() }, true);
    pend = null; replyTo = null; paintPending(); clearMsg(); note(""); if (typer) typer.reset();
    postMsg(function () { return payload; }).then(function (r) {
      if (payload.room !== room) { if (r.status !== 201) fail(r); return; } // انتقل إلى غرفة أخرى أثناء الإرسال
      if (r.status === 201) {
        var real = r.j.item;
        if (tp && items.indexOf(tp) >= 0) settle(tp, real);
        last = Math.max(last, real.id);
        schedule();
      } else {
        if (tp) removeTmp(tp);
        if (!$("msg").value) { setMsg(saved); MsgX.draft(dkey(), saved); } pend = pa; replyTo = rt; paintPending();
        fail(r);
      }
    });
  });
  $("msg").addEventListener("input", function () { fit(); if (!editing && room) MsgX.draft(dkey(), this.value); });
  $("msg").addEventListener("keydown", function (e) {
    /* الكمبيوتر: Enter يرسل (Shift+Enter سطر جديد). اللمس: Enter سطر جديد والإرسال بالزر */
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing && !COARSE) { e.preventDefault(); if (this.value.trim() || pend) $("form").requestSubmit(); }
  });
  /* زر «رسالة خاصة» في الرأس: عدد الرسائل الخاصة غير المقروءة */
  document.addEventListener("ms:unread", function (e) { var n = e.detail.dm; $("dmLinkN").hidden = !n; $("dmLinkN").textContent = n > 99 ? "99+" : n || ""; });
  function dmCount() { MS.unread(true); }
  dmCount(); window.addEventListener("pageshow", function (e) { if (e.persisted) dmCount(); });
  document.addEventListener("visibilitychange", function () { if (!document.hidden) { dmCount(); poll(); scheduleRead(); } else clearTimeout(pollTimer); });
  live = MsgX.live({
    target: function () { return room ? "room=" + room : ""; },
    onChange: function (first) { if (!first) poll(); },
    onTyping: function (names) { var s = MsgX.typingText(names, true); $("roomSub").textContent = s || subText; $("roomSub").classList.toggle("is-live", !!s); }
  });
  typer = MsgX.typing($("msg"), function () { return room && !editing ? { room: room } : null; });

  api("GET", "rooms").then(function (r) {
    if (r.status !== 200) { fail(r); return; }
    me = r.j.me;
    if (r.j.needCourse) { $("roomTitle").textContent = "اختر كورسك أولاً"; note("اختر كورسك من الصفحة الرئيسية ثم عد إلى الدردشة."); return; }
    r.j.items.forEach(function (rm) {
      var b = el("button", "chat-room", rm.name);
      b.type = "button"; b.dataset.id = rm.id; b.setAttribute("role", "tab");
      if (rm.members != null) b.dataset.members = rm.members;
      b.addEventListener("click", function () { open(rm.id); });
      $("rooms").appendChild(b);
    });
    if (r.j.items.length < 2) $("rooms").hidden = true; // غرفة كورس واحدة (الطالب)
    $("form").hidden = false; sendBtnState();
    var sem = MS.load ? MS.load("ms.sem", null) : null;
    var pick = r.j.items.filter(function (x) { return x.slug === "s" + sem; })[0] || r.j.items[0];
    if (pick) open(pick.id);
  });
})();
