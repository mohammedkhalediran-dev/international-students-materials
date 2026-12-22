/* المساعد الذكي داخل قارئ PDF (2026-12-22، بطلب محمد). زر ✦ في الرأس يفتح لوحة: بجانب الملف من 700px، ومن الأسفل على الهاتف.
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

  let box = null, frame = null;
  const btn = el('button', 'st-hdr-btn'); btn.type = 'button'; btn.id = 'st-ai-btn'; btn.innerHTML = SPARK; btn.title = 'اسأل المساعد عن الملف';
  btn.setAttribute('aria-label', btn.title); btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', 'st-ai');
  /* the phone keyboard covers the page without resizing it: keep the panel inside what is really visible */
  const fit = () => { const v = window.visualViewport; if (!box || box.hidden || !v) return; box.style.setProperty('--ai-vh', Math.round(v.height) + 'px'); box.style.setProperty('--ai-top', Math.round(v.offsetTop) + 'px'); };
  function build() {
    box = el('section'); box.id = 'st-ai'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'المساعد الذكي');
    const head = el('div', 'ai-bar'), x = el('button', 'ai-x', '✕'); x.type = 'button'; x.setAttribute('aria-label', 'إغلاق المساعد'); x.onclick = close;
    head.append(el('strong', '', book ? 'المساعد الذكي' : 'اسأل عن هذا الملف'), x);
    frame = el('iframe'); frame.title = 'المساعد الذكي'; frame.src = 'assistant.html?in=reader';
    frame.addEventListener('load', () => { theme(); try { frame.contentWindow.addEventListener('keydown', e => { if (e.key === 'Escape' && !e.defaultPrevented) close(); }); } catch {} });
    box.append(head, frame); document.body.append(box);
  }
  /* the panel follows the reader's light / dark, not the site's */
  const theme = () => { try { frame.contentDocument.documentElement.dataset.theme = document.body.classList.contains('medixa-dark') ? 'dark' : 'light'; } catch {} };
  function open() { if (M.closePops) M.closePops(); if (!box) build(); theme(); box.hidden = false; btn.setAttribute('aria-expanded', 'true'); document.documentElement.classList.add('st-ai-open'); fit(); }
  function close() { if (!box || box.hidden) return; box.hidden = true; btn.setAttribute('aria-expanded', 'false'); document.documentElement.classList.remove('st-ai-open'); btn.focus({ preventScroll: true }); }
  btn.onclick = () => { if (box && !box.hidden) close(); else open(); };
  addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  if (window.visualViewport) for (const ev of ['resize', 'scroll']) visualViewport.addEventListener(ev, fit);
  const eye = document.getElementById('st-viewmode'), more = document.getElementById('st-docmenu-btn');
  acts.insertBefore(btn, eye && eye.parentElement === acts ? eye : more && more.parentElement === acts ? more : null);
  M.assistant = { open, close };
})();
