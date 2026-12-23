# MEDIXA AI — Progress

Updated: 23 Dec 2026. Percentages are per success criterion, counted only for what ran.

## Audit: what already worked before this round (live)

- Hybrid lecture search (FTS5 keywords + bge-m3 vectors) with reranking and self-correction; page numbers; automatic indexing of new, changed and deleted PDFs (`kb.js`).
- Citations checked against search results; invented ones removed.
- Agent tools: search lectures and past questions, read a lecture, list lectures, quiz and flashcards, study sheet, study plan, review mistakes, Wikipedia.
- Photos (exam questions, figures), conversations saved per student, 30 questions/day per student, cooldowns for failing models, admin real-model check.
- Language rules (English explanation by default, Arabic on request), «كمل» continues without repeating.

## Success criteria

| Criterion | Status | % |
|---|---|---|
| 1. Working medical assistant | Live for all students since 23 Dec | 90 |
| 2. Multi-step medical reasoning | Rules added on branch; not yet measured on real models | 40 |
| 3. Several suitable models | Gemini + Workers AI live; per-task choice pending measurement | 50 |
| 4. Node registry, health, failover | Chain, cooldowns, caps, metering, nodes view (branch) | 60 |
| 5. Understanding lecture files | The site accepts PDF uploads only (`core.mjs` checks `%PDF-`), so Word/PowerPoint is not needed. Live index (23 Dec, D1 aggregate): 12 lecture files searchable with page numbers on every chunk (462 chunks, 0 without a page), 4 waiting, **21 with no text layer** (scanned slides; psychology, Persian literature, hormones and others). Built on branch: Gemini Flash-Lite reads those pages, one free request per file, off until `KB_OCR=1` | 45 |
| 6. Three knowledge modes | Built and tested with mocks (branch) | 70 |
| 7. Platform data integration | Timetable, exams, courses, lectures, mistakes | 70 |
| 8. Student permissions | Server-side checks, own data only | 80 |
| 9. Professional chat UI | Live; mode button added on branch | 75 |
| 10. Medical and security tests | Unit tests: assistant 70, index 39, plus a student-unchanged test; real medical comparison not run yet | 40 |
| 11. Monitoring of performance and nodes | `ai_usage` + `/api/assistant/nodes` (branch) | 50 |
| 12. Trial version to test | Branch is admin-only (`ASSISTANT_V14`), so it can be released for the admin alone; waits for his yes | 30 |

Overall: about 58%.

## Files changed this round (branch)

`functions/_lib/assistant.js`, `functions/_lib/agent.js`, `functions/_lib/assistant-eval.js`, `migrations/0040_ai_usage.sql`, `site/js/ai-chat.js`, `site/js/assistant-page.js`, `site/css/ai-modal.css`, tests.

## Needs Mohammed

1. A yes to merge PR 62 with the new engine for his account only (students unchanged). Then the model comparison runs on the live site.
2. Which Cloudflare plan the account is on (Workers Free or Paid): Cloudflare dashboard → Workers & Pages → Plans. Not readable from here without a sign-in.
3. Later, his yes to `KB_OCR=1`: it makes the 21 scanned lecture files searchable for every student (about 21 free Gemini requests once). This changes what students' answers can cite, so it is his decision.
4. Optional: a free Groq account and its key, added by him in Cloudflare (`GROQ_API_KEY`).
5. Which provider leads for students once the comparison has run.

Preview environment: do not bind the live database (see DEPLOYMENT).
