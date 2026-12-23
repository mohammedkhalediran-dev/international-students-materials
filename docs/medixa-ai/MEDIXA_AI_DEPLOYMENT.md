# MEDIXA AI — Deployment

- Production: branch `cloudflare-upload` → medixa.pages.dev (Cloudflare Pages). A merge deploys; each needs Mohammed's yes.
- Development: `dev/medixa-ai-engine` (draft PR #62). Preview URLs have no model keys or AI binding until he adds them for the Preview environment.
- Migrations run automatically (`functions/_lib/migrations.generated.js`); 0040 adds `ai_usage`.

## Settings (Cloudflare Pages → Settings, all free)

| Name | Default | Meaning |
|---|---|---|
| `ASSISTANT_V12` | 1 | `0` returns students to the old assistant (redeploy to apply) |
| `AI_PROVIDERS` | gemini,groq,openrouter,workers | Provider order |
| `GEMINI_ORDER` | (text: Lite first) | `main` puts Flash first |
| `WORKERS_AI_DAILY_NEURONS` | 7000 | Chat cap per day (leaves ~3000 for search vectors and file reading) |
| `GEMINI_DAILY_CAP` | 450 | Requests per day |
| `GROQ_DAILY_CAP` | 90 | Requests per day |

## Monthly cost

0 USD today: Gemini free tier, Workers AI free allocation, D1/KV/Pages free limits. Risk: if the account is on Workers Paid, Workers AI above 10,000 neurons/day is billed; the cap prevents reaching it from chat.

## Roll back

Revert the release merge, or set `ASSISTANT_V12=0` and redeploy.
