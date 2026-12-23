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
| 5. Understanding lecture files | PDF only; Word/PowerPoint not indexed | 50 |
| 6. Three knowledge modes | Built and tested with mocks (branch) | 70 |
| 7. Platform data integration | Timetable, exams, courses, lectures, mistakes | 70 |
| 8. Student permissions | Server-side checks, own data only | 80 |
| 9. Professional chat UI | Live; mode button added on branch | 75 |
| 10. Medical and security tests | Unit tests 63 checks; real medical comparison not run yet | 35 |
| 11. Monitoring of performance and nodes | `ai_usage` + `/api/assistant/nodes` (branch) | 50 |
| 12. Trial version to test | Needs a preview with real models or a release | 20 |

Overall: about 58%.

## Files changed this round (branch)

`functions/_lib/assistant.js`, `functions/_lib/agent.js`, `functions/_lib/assistant-eval.js`, `migrations/0040_ai_usage.sql`, `site/js/ai-chat.js`, `site/js/assistant-page.js`, `site/css/ai-modal.css`, tests.

## Needs Mohammed

1. A preview with real models: in Cloudflare Pages → Settings → Bindings / Variables, for the **Preview** environment add the same `DB` (D1), `LECTURES` (KV), `AI` (Workers AI) bindings and the `GEMINI_API_KEY` secret. Free; previews then use the same free allowance as students.
2. Which Cloudflare plan the account is on (Workers Free or Paid). On Paid, Workers AI above 10,000 neurons/day is billed; the new cap stops before that.
3. Optional: a free Groq account and its key, added by him in Cloudflare (`GROQ_API_KEY`).
4. Which provider leads for students once the comparison has run (his message named Workers AI; Gemini Flash-Lite is much faster today).
