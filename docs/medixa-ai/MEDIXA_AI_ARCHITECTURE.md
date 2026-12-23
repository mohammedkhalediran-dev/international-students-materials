# MEDIXA AI — Architecture (assistant only)

Scope: the MEDIXA AI Assistant only (Mohammed, 23 Dec 2026). The platform (accounts, universities, lectures management, permissions) is used through existing safe interfaces and not rebuilt.

Budget: **0 USD per month.** No paid plan, card, GPU or paid fallback.

## Where it runs

Everything runs on Cloudflare, 24/7, with nothing on Mohammed's computer:

| Part | Where | File |
|---|---|---|
| API gateway (auth, rate limits, routing) | Cloudflare Pages Functions | `functions/api/[[path]].js` → `functions/_lib/assistant.js` |
| Orchestrator (prepare context, pick mode, run agent or direct answer, verify citations, save) | same | `handleAssistant()` in `assistant.js` |
| Model router (provider chain, per-model attempts, cooldowns, daily caps) | same | `providerChain`, `streamChain`, `streamOneV12`, `cooldownFor`, `overCap` |
| Agent with platform tools | same | `functions/_lib/agent.js` |
| Medical Knowledge Engine (RAG) | D1 (FTS5 + 1024-bit bge-m3 vectors) + Workers AI | `functions/_lib/kb.js` |
| Platform Context Engine (timetable, exams, courses) | D1 live reads | `platformContext()` in `assistant.js` |
| Evaluation Engine | admin-only endpoints, results in `ai_eval_runs` | `functions/_lib/assistant-eval.js` |
| Monitoring (per provider and model: requests, errors, latency, usage, cap, cooldown) | D1 `ai_usage`, `ai_cooldown` | `/api/assistant/nodes` |
| Chat UI | static site | `site/js/ai-chat.js`, `site/assistant.html` |

## "Nodes" within zero dollars

A node is a real model provider reached over HTTPS. There are no self-hosted GPU nodes: free hosting has no GPUs, and a node on a personal computer would not be available 24/7.

| Node | Models | Free allowance (provider's page, 23 Dec 2026) | Status |
|---|---|---|---|
| Gemini API (Google AI Studio, free tier) | gemini-flash-lite-latest (text first), gemini-flash-latest (photos first) | Flash about 20 requests/day (seen in its 429 error); Flash-Lite larger (exact number only in AI Studio). Resets midnight Pacific. | Connected, key in Cloudflare |
| Workers AI | @cf/openai/gpt-oss-120b, then llama-3.3-70b, llama-3.1-8b; llama-4-scout for photos; bge-m3 for search vectors | 10,000 neurons/day on Workers Free and Paid, reset 00:00 UTC. On Workers Free, use above it fails; on Workers Paid it is billed ($0.011 / 1,000 neurons). | Connected (binding `AI`) |
| Groq (free plan) | openai/gpt-oss-120b, llama-3.3-70b-versatile | about 10 requests/min, 100/day for gpt-oss-120b (docs page is ambiguous between Free and Developer) | Not connected (no `GROQ_API_KEY`) |

Adding or removing a node needs no rebuild: set or remove its key (Cloudflare secret) or change `AI_PROVIDERS` (order). A node counts as working only after a real request answers (admin "افحص المساعد على النماذج الحقيقية").

Failover: per model, a failed or silent model is skipped (`ai_cooldown`: 429/day → until reset; 429 → 2 min; no first byte → 10 min; 404 → 6 h; 5xx → 1 min), then the next provider. Daily caps (`WORKERS_AI_DAILY_NEURONS` 7000, `GEMINI_DAILY_CAP` 450, `GROQ_DAILY_CAP` 90) stop a provider before its free allowance ends. When all are out, students see that the free allowance is used up; the site, lectures and files keep working.

## Knowledge modes (enforced by the server)

| Mode | `kmode` | Server behaviour |
|---|---|---|
| محاضراتي فقط (Source-Only) | `source` | Searches Medixa sources; if nothing is found, answers that it isn't in the sources **without calling a model** (no quota used). No Wikipedia tool. Rule: no outside facts, cite every point, show conflicts. |
| المعرفة الطبية (Medical Knowledge) | `medical` | No lecture search. General medical knowledge, stated certainty, no invented references. |
| محاضراتي + المعرفة الطبية (default) | `both` | Lecture section first with citations, general knowledge in a separate section. |

Citations: every `(مN، ص X)` is checked against what the search returned; invented numbers are removed (`checkCitations`).

## Data safety

- Auth and roles checked on the server for every request; students see only their own conversations and their semester's courses.
- Keys are Cloudflare secrets only. Lecture text and the question go to the model provider; no student identity is sent.
- Conversations are not used for training. The UI says it is a learning tool and does not replace clinical assessment.

## Workers AI models (checked against Cloudflare docs, 23 Dec 2026)

- Live chain on Workers: gpt-oss-120b, then Llama 3.3 70B, then gpt-oss-20b. Llama 3.1 8B fp8 was removed: Cloudflare retired it on 20 Nov 2026 (HTTP 410).
- Gemma 4 26B runs with `chat_template_kwargs.enable_thinking=false`; Qwen 3.8 27B with `reasoning_effort=low` (default is xhigh).
- Neurons per million output tokens: gpt-oss-20b 27,273; Gemma 4 27,273; gpt-oss-120b 68,182; Llama 4 Scout 77,273; DeepSeek V4.1 Flash 109,091; Llama 3.3 204,805; Qwen 3.8 290,909.
- DeepSeek V4.1 Flash (1017 and 1214) requires the Workers Paid plan, so it is outside the zero-cost budget.
