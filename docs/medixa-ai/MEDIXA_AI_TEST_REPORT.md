# MEDIXA AI — Test report

## Automated (no model calls)

`npm test` passes. `tests/assistant_v12_check.mjs`: 80 checks, including an ordinary student getting today's assistant unchanged (same prompt, no caps, same errors); the three modes, Source-Only with no source (no model call), Arabic headings, no Wikipedia in Source-Only, daily caps, metering, quota-exhausted message, nodes view (admin only), model comparison grading. Provider failure (mocked): Gemini HTTP 500 → Workers AI answers and the error is metered; every provider at its daily cap → no provider call, «انتهت الحصة المجانية» message, the student's question not counted; a real outage (Gemini 429 + Workers error) → the usual «حاول بعد قليل», not counted. Security: students get 403 on the model comparison and the index, 404 on another student's conversation, 403 on a cross-site request; a `v14` or unknown `kmode` field in the request body changes nothing. `tests/assistant_kb_check.mjs`: 39 checks, including scanned-file reading (off by default, one request per file, page numbers kept, not retried when still empty). Old-path suites pinned to `ASSISTANT_V12=0`. Chat UI harnesses ui..ui10 pass.

## Real models (production admin check, counted requests)

| Date (UTC) | What | Requests | Result |
|---|---|---|---|
| 22 Dec ~23:05 | First real check | 5 probe + 13 | All answered by Gemini Flash-Lite after Flash hit its daily limit (20). |
| 22 Dec ~23:50 | Language, photo, follow-up | 6 | Arabic question → English; «اشرحها بالعربي» → Arabic and stays; «هلو» Arabic; photo MCQ correct (abducens nerve), first word 0.6–3.8 s. |
| 23 Dec ~00:20 | «كمل» after a long answer | 2 | Second answer all new; no repetition. |
| 23 Dec ~00:30 | Workers AI alone (gpt-oss-120b) | 3 | Language rules hold; whole answer after 11–19 s, not streamed. |

Medical comparison on 8 known-answer questions: **not run yet** (needs real models on the branch).

Not yet tested: load and concurrency, provider failure on production, Source-Only on real lectures, prompt injection inside lecture text (needs real models), Cloudflare CPU time for reading scanned files. Merge of PR 62 deferred by Mohammed on 23 Dec («ليس الآن»), so none of the branch runs on real models yet.
