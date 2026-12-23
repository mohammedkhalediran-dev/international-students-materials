# MEDIXA AI — Test report

## Automated (no model calls)

`npm test` passes. `tests/assistant_v12_check.mjs`: 63 checks, including the three modes, Source-Only with no source (no model call), Arabic headings, no Wikipedia in Source-Only, daily caps, metering, quota-exhausted message, nodes view (admin only), model comparison grading. Old-path suites pinned to `ASSISTANT_V12=0`. Chat UI harnesses ui..ui10 pass.

## Real models (production admin check, counted requests)

| Date (UTC) | What | Requests | Result |
|---|---|---|---|
| 22 Dec ~23:05 | First real check | 5 probe + 13 | All answered by Gemini Flash-Lite after Flash hit its daily limit (20). |
| 22 Dec ~23:50 | Language, photo, follow-up | 6 | Arabic question → English; «اشرحها بالعربي» → Arabic and stays; «هلو» Arabic; photo MCQ correct (abducens nerve), first word 0.6–3.8 s. |
| 23 Dec ~00:20 | «كمل» after a long answer | 2 | Second answer all new; no repetition. |
| 23 Dec ~00:30 | Workers AI alone (gpt-oss-120b) | 3 | Language rules hold; whole answer after 11–19 s, not streamed. |

Medical comparison on 8 known-answer questions: **not run yet** (needs real models on the branch).

Not yet tested: load and concurrency, provider failure on production, Source-Only on real lectures.
