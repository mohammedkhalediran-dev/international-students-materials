# Question Bank Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans, inline. CLAUDE.md forbids subagents unless Mohammed asks. Steps use `- [ ]`.

**Goal:** Original Persian exam files plus an interactive English test (Arabic translation, explanations after submit), for course files and the ministry "علوم پایه" exams.

**Architecture:** Static data per exam set, a pure logic module, and one view module inside `workspace.html?view=questions`; the existing lecture practice (`site/js/questions.js`) stays as the third section.

**Tech Stack:** Plain JS, no framework or build; Node checks; Playwright (Python).

**Spec:** `docs/superpowers/specs/2026-12-25-question-bank-design.md`

## Global Constraints
- No DB migration, external service or new key. Results and unfinished tests live in localStorage.
- UI text in AR, EN, FA; question translation and explanation in Arabic. Colors and spacing from `:root`; no `style=""`; respect reduced motion; test at 440×956.
- No fake data and no empty section or page on the live site; test fixtures stay under `tests/`.
- Never guess an unreadable question. No student names or personal data in published files.
- After changes: bump `?v=` and `var V`, run `python3 scripts/gen-sw-shell.py`. Files are covered by the site login (`functions/_middleware.js`).

## Review Focus
- Saved unfinished test after the set's data was corrected: restore only answers whose question id still exists with a valid option.
- Corrupt or full localStorage: the test still runs.
- Submit with unanswered questions: confirm first, count blanks separately.
- A 200-question exam on a phone: number grid scrolls and does not push the question off screen.
- Answer not from an official key: "الجواب غير مراجَع" shown in review.

---

### Task 1: Data format and validator
**Files:** Create `site/data/bank/index.js`, `tests/bank_data_check.js`, `tests/fixtures/bank/{index,sample}.js`; modify `scripts/check-study.cjs` (add suite).

**Interfaces (Produces):**
- `window.BANK_INDEX = [{id, section:"course"|"ministry", courseId?, title:{ar,en,fa}, count, pdf}]` (live file starts as `[]`).
- `site/data/bank/<id>.js`: `window.BANK[id] = [{id, en, ar, options:[{en,ar}], answer, verified, why, subject?, image?}]`; `answer` is 0-based, `subject` is `{ar,en,fa}` and required for ministry sets.

- [ ] Write `tests/bank_data_check.js [dir]` failing on: duplicate set or question id, `count` mismatch, missing pdf/image file, 2–5 options violated, `answer` out of range, `ar`/`why` without Arabic letters, `verified` not boolean, ministry question without `subject`, `courseId` not in `courses.js`.
- [ ] Run on a deliberately broken copy of the fixture: expect FAIL naming the field; on the fixture and on the live folder: PASS.
- [ ] Commit.

### Task 2: Logic module
**Files:** Create `site/js/bank-core.js`, `tests/bank_core_check.cjs`; add to `check-study.cjs`.

**Interfaces (Produces):** `window.BankCore` (also `module.exports`):
- `grade(questions, answers) -> {correct, total, blank, wrong:[id]}` where `answers` is `{qid: optionIndex}`; `wrong` excludes blanks.
- `restore(saved, questions) -> {answers, flags, index}`
- `best(history, setId) -> {correct,total}|null` (highest ratio)
- `subjects(questions) -> [{subject, questions}]` in first-appearance order

- [ ] Tests: 3 questions, one right, one wrong, one blank → `{correct:1,total:3,blank:1,wrong:["q2"]}`; `restore` drops unknown ids, out-of-range options and clamps `index`; `restore(null)` and non-objects give empty state; `best` of 8/10 and 3/3 is 3/3.
- [ ] Run (FAIL), implement, run (PASS), commit.

### Task 3: Bank list and set page
**Files:** Create `site/js/bank.js`, `tests/bank_browser.py`; modify `site/workspace.html` (load scripts), `site/js/questions.js`, `site/css/style.css`.

**Interfaces:** Consumes Tasks 1–2. Produces `MEDIXA_VIEWS.questions` wrapper: `?view=questions` lists sections "ملفات المواد", "الوزاري — علوم پایه", "أسئلة المحاضرات" (existing `setup()`); `&set=<id>` shows title, count, best score, "الملف الأصلي" (opens `pdf`), "ابدأ الاختبار". Set data is loaded on demand by script tag.

- [ ] Browser test with fixtures served via Playwright routing: two sections appear; with empty index neither appears and lecture practice still works; unknown `set` returns to the list; 440×956 no horizontal scroll.
- [ ] Run (FAIL), implement, run (PASS), commit.

### Task 4: Test and review
**Files:** Modify `site/js/bank.js`, `site/css/style.css`, `tests/bank_browser.py`.

**Interfaces:** Progress key `ms.bankProgress.<setId>`; history appends to `ms.quizHistory` as `{at,title,set,correct,total,seconds}` (check `view=results` and `js/quick.js` still render it). Ministry sets offer "كامل" or one subject.

- [ ] Browser tests: English with Arabic under it; no right/wrong class before submit; flag and number grid navigate; reload resumes; submit with blanks asks; review shows chosen, correct, `why`, and the unverified label; "أعد أخطائي فقط" contains only wrong ids; throwing `localStorage.setItem` does not stop the test.
- [ ] Run (FAIL), implement, run (PASS), `npm test`, bump versions, regenerate SHELL, record in `docs/claude/project-base.md`, commit.

### Task 5: Import each file Mohammed sends (repeats; publish with the first set)
- [ ] Read every page of the PDF as images; transcribe, translate, explain; answers from the key, else `verified:false`.
- [ ] Crop figures to `site/assets/bank/<id>/`; put the original at `site/files/bank/<id>.pdf`; remove personal data.
- [ ] Compare question count and a sample of pages against the PDF; list unreadable or doubtful questions to Mohammed.
- [ ] `npm test`, merge `origin/cloudflare-upload`, publish per CLAUDE.md, confirm the new `V` in `medixa.pages.dev/sw.js`.
