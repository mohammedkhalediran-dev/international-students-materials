/* معاينة فقط (فرع preview/chat-harness، لا يُدمج): بيانات وهمية للدردشة والرسائل الخاصة بلا خادم ولا حساب */
(function () {
  try { localStorage.setItem("ms.authed", "1"); localStorage.setItem("ms.sem", "3"); var th = new URLSearchParams(location.search).get("theme"); if (th) localStorage.setItem("ms.theme", JSON.stringify(th)); } catch (e) {}
  var now = Date.now(), H = 3600000, D = 86400000, ME = 1;
  var dmMsgs = [
    [2, "مرحبا، شلونك؟", -D - 3 * H], [1, "هلا، تمام الحمد لله", -D - 3 * H + 60000], [2, "مضبوطة", -D - 2 * H],
    [2, "👍", -2 * H], [2, "فول حتى ايموجي بي", -2 * H + 20000], [1, "يحتاجلها تعديلات شي", -2 * H + 40000], [1, "حط صورتك تكدر 😂", -2 * H + 50000],
    [2, "لا الرسائل فول مضبوطة", -2 * H + 70000], [2, "هسة احطها😂😂", -2 * H + 80000], [1, "التشفر نفس التلي", -H], [2, "[[re]]{\"id\":10,\"n\":\"أنت\",\"t\":\"التشفر نفس التلي\"}\nهاا", -H + 30000],
    [2, "محد يكدر يخترق الدردشة؟ هذا سؤال طويل شوية حتى نشوف شلون يلتف النص داخل الفقاعة لما يكون أكثر من سطر واحد", -H + 60000],
    [1, "الدولة ما تكدر تدخل", -50 * 60000], [2, "وعلي فول", -40 * 60000], [1, "دارك ويب", -30 * 60000], [1, "اخلي يرسل صور ؟", -29 * 60000],
    [1, "ومقاطع", -28 * 60000], [1, "ورسالة الصح اذا شافها لو لا https://example.com/test", -27 * 60000], [2, "😂😂😂", -5 * 60000]
  ].map(function (x, i) { return { id: i + 1, sender_id: x[0], body: x[1], created_at: now + x[2] }; });
  dmMsgs[12].edited_at = now - 45 * 60000;
  var chatMsgs = [
    [2, "زيد", "صباح الخير يا جماعة", -D - H], [3, "سارة", "صباح النور", -D - H + 60000], [3, "سارة", "متى امتحان التشريح؟", -D - H + 90000],
    [1, "محمد", "الأحد القادم", -3 * H], [4, "علي", "👍", -3 * H + 30000], [2, "زيد", "[[re]]{\"id\":3,\"n\":\"سارة\",\"t\":\"متى امتحان التشريح؟\"}\nوالمحاضرة السادسة مشمولة", -2 * H],
    [1, "محمد", "نعم مشمولة، والملف على الموقع https://medixa.pages.dev", -H], [3, "سارة", "شكراً جزيلاً 🌹", -30 * 60000], [5, "حسين", "رسالة طويلة حتى نشوف التفاف النص داخل الفقاعة لما يكون الكلام أكثر من سطر واحد ويحتاج مساحة", -10 * 60000]
  ].map(function (x, i) { return { id: i + 1, user_id: x[0], user_name: x[1], body: x[2], created_at: now + x[3], av: 0 }; });
  chatMsgs.forEach(function (m) { if (m.user_id === ME) m.seen = 2; });
  chatMsgs[6].edited_at = now - 50 * 60000;
  function res(o, s) { return Promise.resolve(new Response(JSON.stringify(o), { status: s || 200, headers: { "content-type": "application/json" } })); }
  var real = window.fetch.bind(window), dmLast = 0, chatLast = 0;
  window.fetch = function (u, o) {
    var url = String(u && u.url || u), method = (o && o.method) || "GET";
    if (/api\/auth\/me/.test(url)) return res({ ok: true, user: { id: ME, name: "محمد خالد", role: "admin", email: "" } });
    if (/api\/dm\/threads/.test(url)) return res({ ok: true, me: { id: ME }, items: [
      { peer: { id: 2, name: "ZAID ALI", role: "student", av: 0 }, last: { at: now - 5 * 60000, body: "😂😂😂" }, unread: 1, lastMine: false },
      { peer: { id: 3, name: "سارة أحمد", role: "rep", av: 0 }, last: { at: now - D, body: "شكراً" }, unread: 0, lastMine: true, lastSeen: true },
      { peer: { id: 5, name: "المشرف", role: "admin", av: 0 }, last: { at: now - 3 * D, body: "أهلاً بك في ميدكسا" }, unread: 0, lastMine: false }] });
    if (/api\/dm\/messages/.test(url)) { var a = Number((url.match(/after=(\d+)/) || [])[1]) || 0; return res({ ok: true, items: dmMsgs.filter(function (m) { return m.id > a; }), gone: [], now: Date.now(), peer: { id: 2, name: "ZAID ALI", role: "student", av: 0 }, blocked: false, me: ME, peerRead: 16, myRead: 18, unread: 1 }); }
    if (/api\/dm\/send/.test(url)) { var b = JSON.parse(o.body), src = b.reply_to && dmMsgs.filter(function (x) { return x.id === b.reply_to; })[0]; var m = { id: dmMsgs.length + 1, sender_id: ME, body: (src ? "[[re]]" + JSON.stringify({ id: src.id, n: src.sender_id === ME ? "محمد" : "ZAID", t: src.body.replace(/^\[\[re\]\][^\n]*\n/, "").slice(0, 80) }) + "\n" : "") + b.body, created_at: Date.now() }; dmMsgs.push(m); return res({ ok: true, item: m }, 201); }
    if (/api\/dm\/edit/.test(url)) { var be = JSON.parse(o.body); var me2 = dmMsgs.filter(function (x) { return x.id === be.message_id; })[0]; var head = /^\[\[re\]\][^\n]*\n/.exec(me2.body); me2.body = (head ? head[0] : "") + be.body; me2.edited_at = Date.now(); return res({ ok: true, item: { id: me2.id, body: me2.body, edited_at: me2.edited_at } }); }
    if (/api\/dm\//.test(url)) return res({ ok: true, items: [] });
    if (/api\/chat\/rooms/.test(url)) return res({ ok: true, items: [{ id: 3, slug: "s3", name: "الكورس الثالث", members: 87 }], me: { id: ME, mod: true }, needCourse: false });
    if (/api\/chat\/messages/.test(url)) { var a2 = Number((url.match(/after=(\d+)/) || [])[1]) || 0; if (/before=/.test(url)) return res({ ok: true, items: [], older: false }); return res({ ok: true, items: chatMsgs.filter(function (m) { return m.id > a2; }), older: false, more: false, gone: [], ticks: {}, lastRead: 7, unread: 2, now: Date.now() }); }
    if (/api\/chat\/edit/.test(url)) { var ce = JSON.parse(o.body); var cm = chatMsgs.filter(function (x) { return x.id === ce.message_id; })[0]; var ch = /^(\[\[(re|att)\]\][^\n]*\n)*/.exec(cm.body); cm.body = (ch ? ch[0] : "") + ce.body; cm.edited_at = Date.now(); return res({ ok: true, item: { id: cm.id, body: cm.body, edited_at: cm.edited_at } }); }
    if (/api\/chat\/send/.test(url)) { var c = JSON.parse(o.body); var m2 = { id: chatMsgs.length + 1, user_id: ME, user_name: "محمد", body: c.body, created_at: Date.now(), seen: 0 }; chatMsgs.push(m2); return res({ ok: true, item: m2 }, 201); }
    if (/api\/chat\//.test(url)) return res({ ok: true });
    if (/api\/(avatar|profile|push|reports|announcements|auth)/.test(url)) return res({ ok: true, items: [] });
    return real(u, o);
  };
})();
