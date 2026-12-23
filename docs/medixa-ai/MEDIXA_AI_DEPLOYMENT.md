# MEDIXA AI — Deployment

- Production: branch `cloudflare-upload` → medixa.pages.dev (Cloudflare Pages). A merge deploys; each needs Mohammed's yes.
- Development: `dev/medixa-ai-engine` (draft PR #62). Preview URLs have no model keys or AI binding.
- Do NOT bind the live D1 database or KV to the Preview environment: migrations run on the first API request, so any unmerged branch preview would migrate or write the students' real data. If a preview with real models is ever needed, use a separate empty test database.
- Release path chosen instead: merge with the new engine **admin-only** (`ASSISTANT_V14` off). Students keep today's assistant unchanged; the admin measures the models on the live site.
- Migrations run automatically (`functions/_lib/migrations.generated.js`); 0040 adds `ai_usage`.

## Settings (Cloudflare Pages → Settings, all free)

| Name | Default | Meaning |
|---|---|---|
| `ASSISTANT_V14` | 0 | `1` opens the new engine (three modes, medical reasoning, daily caps, quota message) to every student |
| `ASSISTANT_V14_USERS` | (empty) | Account ids that get the new engine before everyone, e.g. `8,12` |
| `KB_OCR` | 0 | `1` lets Gemini Flash-Lite read lecture PDFs that have no text layer (one free request per file, counted in `ai_usage` as `ocr:`). Needs `GEMINI_API_KEY`. Files up to 14 MB. Untested on Cloudflare: CPU time for encoding large files is unmeasured |
| `ASSISTANT_V12` | 1 | `0` returns students to the old assistant (redeploy to apply) |
| `AI_PROVIDERS` | gemini,groq,openrouter,workers | Provider order |
| `GEMINI_ORDER` | (text: Lite first) | `main` puts Flash first |
| `WORKERS_AI_DAILY_NEURONS` | 7000 | Chat cap per day (leaves ~3000 for search vectors and file reading) |
| `GEMINI_DAILY_CAP` | 450 | Requests per day |
| `GROQ_DAILY_CAP` | 90 | Requests per day |

## Monthly cost

0 USD today: Gemini free tier, Workers AI free allocation, D1/KV/Pages free limits. Risk: if the account is on Workers Paid, Workers AI above 10,000 neurons/day is billed; the cap prevents reaching it from chat.

## Roll back

Revert the release merge. For the new engine only: set `ASSISTANT_V14=0` (or remove it) and redeploy; students go back to today's assistant.

## What reaches students when PR 62 merges with ASSISTANT_V14 off

- Nothing they can see: same prompt, same answers path, same error text, no mode button (tested in `tests/assistant_v12_check.mjs` and a jsdom check).
- One new empty table `ai_usage` (additive, created automatically).
- Cache-busting version bumps on the site's files (`?v=ai176`).

## Cost of one model comparison run (admin)

7 models × 8 questions = 56 requests (Groq skipped without a key): 8 Gemini Flash (of its ~20 free per day), 8 Gemini Flash-Lite, 40 Workers AI (about 3,300 of the 10,000 free neurons per day, estimated). These allowances are shared by the whole site, so a run leaves less for students that day; run it once, at a quiet time.
