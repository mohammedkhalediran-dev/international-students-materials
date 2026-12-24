/* المساعد الذكي داخل قارئ PDF (2026-12-22، بطلب محمد). زر ✦ في الرأس يفتح لوحة. على الشاشة العريضة (900px فأكثر وبالعرض) عمود
   بجانب الصفحة يُعاد قياسها لتظهر كاملة بجانبه (مقبض للعرض، نقل لليمين أو اليسار)، وغير ذلك لوحة سفلية بثلاثة ارتفاعات تُسحب بالإصبع.
   لا تغطي شريط الأدوات ولا تمنع الكتابة، وتُصغَّر إلى زر عائم. يُتذكَّر الجانب والعرض والارتفاع (medixa.studio.assist.v1).
   اللوحة إطار لصفحة assistant.html?in=reader (أنماط القارئ والمساعد لا تختلط)، يُحمَّل عند أول فتح فقط ويبقى بعد الإغلاق.
   window.MedixaReaderAssistant هو ما يقرؤه الإطار (js/assistant-page.js). لا يُرسل شيء قبل أن يسأل الطالب. */
(() => {
  'use strict';
  const M = window.MedixaStudio, acts = document.getElementById('studio-hdr-actions');
  if (!M || !acts || document.documentElement.classList.contains('st-embed')) return;
  const raw = new URLSearchParams(location.search).get('file') || '', book = /^notebook:/.test(raw);
  const SPARK = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 4l1.7 4.8L17.5 10.5l-4.8 1.7L11 17l-1.7-4.8L4.5 10.5l4.8-1.7z"/><path d="M18.5 15.5v4M16.5 17.5h4"/></svg>';
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
  /* the page in front of the student; on a blank sheet, the PDF page before it */
  const page = () => { const R = M.reader; let i = R.pages.findIndex(p => p.id === R.current()); while (i > 0 && R.pages[i].kind !== 'src') i--; return R.pages[i] && R.pages[i].kind === 'src' ? R.pages[i].id : 1; };
  /* through the reader's own store: it holds the study data in memory, so a write behind its back would be lost or refused */
  const save = (mode, items) => {
    const D = window.MedixaStudyStore; if (!D) return false;
    return items.every(it => mode === 'cards' ? D.addCard({ question: it.q, answer: it.a, page: it.page || 1 }) : D.addQuiz({ question: it.q, options: it.options.slice(), correct: it.correct, page: it.page || 1, explanation: it.why || '' }));
  };
  window.MedixaReaderAssistant = {
    file: book ? '' : raw, title: M.tabs && M.tabs.titleFor ? M.tabs.titleFor(raw) : document.title,
    doc: () => (M.reader && M.reader.doc) || null, page, save, back: 'pdf-notes.html' + location.search
  };

  let box = null, frame = null, chip = null, grip = null, moveB = null;
  const KEY = 'medixa.studio.assist.v1', MINW = 300, root = document.documentElement;
  const st = (() => { try { const v = JSON.parse(localStorage.getItem(KEY)); return v && typeof v === 'object' ? v : {}; } catch { return {}; } })();
  if (st.side !== 'r') st.side = 'l';
  if (![0, 1, 2].includes(st.snap)) st.snap = 1;
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify({ side: st.side, w: st.w, snap: st.snap })); } catch {} };
  const wide = matchMedia('(min-width: 900px) and (orientation: landscape)');
  const maxW = () => Math.max(MINW, Math.min(640, Math.round(innerWidth * .5)));
  const clampW = w => Math.min(maxW(), Math.max(MINW, Math.round(w)));
  const isOpen = () => !!box && !box.hidden;
  const btn = el('button', 'st-hdr-btn'); btn.type = 'button'; btn.id = 'st-ai-btn'; btn.innerHTML = SPARK; btn.title = 'اسأل المساعد عن الملف';
  btn.setAttribute('aria-label', btn.title); btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', 'st-ai');

  /* room the bottom sheet may use: below the top pills (and a top drawing bar), above a bottom drawing bar or the keyboard */
  function room() {
    const v = window.visualViewport, vh = v ? Math.round(v.offsetTop + v.height) : innerHeight;
    const hd = document.querySelector('header'), tb = document.getElementById('studio-toolbar');
    let top = hd ? Math.max(0, hd.getBoundingClientRect().bottom) : 0, bottom = Math.max(0, innerHeight - vh);
    const t = tb && tb.getBoundingClientRect();
    if (t && t.height) { if (t.top > innerHeight / 2) bottom = Math.max(bottom, innerHeight - t.top + 6); else top = Math.max(top, t.bottom + (innerWidth > 720 ? 52 : 0)); }   /* 52: the colours bar that hangs under it, always reserved */
    top = Math.max(top, v ? v.offsetTop : 0) + 8;
    return { top, bottom, vh, avail: Math.max(200, innerHeight - top - bottom) };
  }
  const snaps = a => [Math.min(a, Math.max(280, Math.round(a * .36))), Math.min(a, Math.max(360, Math.round(a * .62))), a];
  const px = (n, v) => root.style.setProperty(n, Math.round(v) + 'px');
  /* one place that turns state into layout */
  function fit() {
    const shown = isOpen(), side = shown && wide.matches, sheet = shown && !wide.matches;
    root.classList.toggle('st-ai-open', shown);
    root.classList.toggle('st-ai-side', side); root.classList.toggle('st-ai-sheet', sheet);
    root.classList.toggle('st-ai-l', side && st.side === 'l'); root.classList.toggle('st-ai-r', side && st.side === 'r');
    if (chip) { chip.dataset.side = st.side; chip.classList.toggle('low', !wide.matches); if (!wide.matches && !chip.hidden) px('--st-ai-bottom', room().bottom); }
    if (!shown) return;
    const r = room();
    if (side) {
      const w = clampW(st.w || Math.min(420, innerWidth * .34));
      px('--st-ai-w', w); px('--st-ai-vh', r.vh);
      grip.setAttribute('aria-valuenow', String(w)); grip.setAttribute('aria-valuemin', String(MINW)); grip.setAttribute('aria-valuemax', String(maxW()));
      moveB.title = st.side === 'l' ? 'انقل اللوحة إلى اليمين' : 'انقل اللوحة إلى اليسار'; moveB.setAttribute('aria-label', moveB.title);
    } else { px('--st-ai-bottom', r.bottom); px('--st-ai-h', snaps(r.avail)[st.snap]); }
  }

  function dragging(on) { root.classList.toggle('st-ai-dragging', on); }
  /* width of the side column: the handle on the edge that faces the page */
  function wireGrip() {
    grip.addEventListener('pointerdown', e => { e.preventDefault(); grip.setPointerCapture(e.pointerId); dragging(true); });
    grip.addEventListener('pointermove', e => { if (!grip.hasPointerCapture(e.pointerId)) return; st.w = clampW((st.side === 'l' ? e.clientX : innerWidth - e.clientX) - 12); fit(); });
    const end = e => { if (!grip.hasPointerCapture(e.pointerId)) return; grip.releasePointerCapture(e.pointerId); dragging(false); keep(); };
    grip.addEventListener('pointerup', end); grip.addEventListener('pointercancel', end);
    grip.addEventListener('keydown', e => {
      const grow = st.side === 'l' ? 'ArrowRight' : 'ArrowLeft', less = st.side === 'l' ? 'ArrowLeft' : 'ArrowRight';
      if (e.key !== grow && e.key !== less) return;
      e.preventDefault(); st.w = clampW((st.w || box.offsetWidth) + (e.key === grow ? 24 : -24)); keep(); fit();
    });
  }
  /* height of the bottom sheet: drag its bar; it rests on one of three heights, and dragging far down minimizes */
  function wireSheet(bar) {
    let d = null;
    bar.addEventListener('pointerdown', e => {
      if (wide.matches || e.target.closest('button')) return;
      e.preventDefault(); bar.setPointerCapture(e.pointerId); d = { id: e.pointerId, y: e.clientY, h: box.offsetHeight, last: e.clientY, t: e.timeStamp, v: 0 }; dragging(true);
    });
    bar.addEventListener('pointermove', e => {
      if (!d || e.pointerId !== d.id) return;
      d.v = (e.clientY - d.last) / Math.max(1, e.timeStamp - d.t); d.last = e.clientY; d.t = e.timeStamp;
      px('--st-ai-h', Math.max(80, Math.min(room().avail, d.h + d.y - e.clientY)));
    });
    const end = e => {
      if (!d || e.pointerId !== d.id) return;
      const moved = d.y - e.clientY, h = d.h + moved, list = snaps(room().avail), v = e.timeStamp - d.t > 120 ? 0 : d.v;
      d = null; dragging(false);
      if (Math.abs(moved) < 8) { fit(); return; }
      if (h < list[0] - 90 || (st.snap === 0 && v > .8)) { minimize(); return; }
      const aim = h - v * 160;                                   /* a quick flick goes one step further */
      st.snap = list.reduce((best, x, i) => Math.abs(x - aim) < Math.abs(list[best] - aim) ? i : best, 0);
      keep(); fit();
    };
    bar.addEventListener('pointerup', end); bar.addEventListener('pointercancel', end);
  }
  const icon = d => '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
  const barBtn = (cls, label, svg, on) => { const b = el('button', cls); b.type = 'button'; b.title = label; b.setAttribute('aria-label', label); b.innerHTML = svg; b.onclick = on; return b; };
  function build() {
    box = el('section'); box.id = 'st-ai'; box.hidden = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'المساعد الذكي');
    const head = el('div', 'ai-bar'), tools = el('div', 'ai-tools');
    const handle = barBtn('ai-handle', 'غيّر ارتفاع اللوحة', '', () => {});
    handle.addEventListener('keydown', e => { if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return; e.preventDefault(); st.snap = Math.max(0, Math.min(2, st.snap + (e.key === 'ArrowUp' ? 1 : -1))); keep(); fit(); });
    moveB = barBtn('ai-b ai-move', 'انقل اللوحة', icon('<path d="M7 8l-4 4 4 4M17 8l4 4-4 4M3 12h18"/>'), () => { st.side = st.side === 'l' ? 'r' : 'l'; keep(); fit(); });
    const min = barBtn('ai-b ai-min', 'صغّر المساعد', icon('<path d="M5 12h14"/>'), minimize);
    const x = barBtn('ai-b ai-x', 'إغلاق المساعد', icon('<path d="M6 6l12 12M18 6L6 18"/>'), close);
    tools.append(moveB, min, x);
    head.append(handle, el('strong', '', book ? 'المساعد الذكي' : 'اسأل عن هذا الملف'), tools);
    grip = el('div', 'ai-grip'); grip.tabIndex = 0; grip.setAttribute('role', 'separator'); grip.setAttribute('aria-orientation', 'vertical'); grip.setAttribute('aria-label', 'تغيير عرض المساعد');
    frame = el('iframe'); frame.title = 'المساعد الذكي'; frame.src = 'assistant.html?in=reader';
    frame.addEventListener('load', () => { theme(); try { frame.contentWindow.addEventListener('keydown', e => { if (e.key === 'Escape' && !e.defaultPrevented) close(); }); } catch {} });
    box.append(head, frame, grip); document.body.append(box);
    chip = el('button'); chip.type = 'button'; chip.id = 'st-ai-chip'; chip.hidden = true; chip.innerHTML = SPARK; chip.append(el('span', '', 'المساعد'));
    chip.setAttribute('aria-label', 'أعد فتح المساعد'); chip.onclick = open; document.body.append(chip);
    wireGrip(); wireSheet(head);
  }
  /* the panel follows the reader's light / dark, not the site's */
  const theme = () => { try { frame.contentDocument.documentElement.dataset.theme = document.body.classList.contains('medixa-dark') ? 'dark' : 'light'; } catch {} };
  function open() { if (M.closePops) M.closePops(); if (!box) build(); theme(); box.hidden = false; chip.hidden = true; btn.setAttribute('aria-expanded', 'true'); fit(); }
  function hide(toChip) {
    if (!box || (box.hidden && (toChip || chip.hidden))) return;
    box.hidden = true; chip.hidden = !toChip; btn.setAttribute('aria-expanded', 'false'); dragging(false); fit();
    (toChip ? chip : btn).focus({ preventScroll: true });
  }
  function close() { hide(false); }
  function minimize() { hide(true); }
  btn.onclick = () => { if (isOpen()) close(); else open(); };
  addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  addEventListener('resize', fit); wide.addEventListener('change', fit);
  if (window.visualViewport) for (const ev of ['resize', 'scroll']) visualViewport.addEventListener(ev, fit);
  const eye = document.getElementById('st-viewmode'), more = document.getElementById('st-docmenu-btn');
  acts.insertBefore(btn, eye && eye.parentElement === acts ? eye : more && more.parentElement === acts ? more : null);
  M.assistant = { open, close, minimize };
})();
