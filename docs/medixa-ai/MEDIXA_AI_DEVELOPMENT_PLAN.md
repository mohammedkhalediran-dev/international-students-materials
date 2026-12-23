# MEDIXA AI — Development plan (assistant only, 0 USD)

Branch: `dev/medixa-ai-engine` (draft PR #62). Merging deploys to production, so each release needs Mohammed's explicit yes.

| # | Stage | Status |
|---|---|---|
| 1 | Audit what exists vs the directive | Done (see PROGRESS) |
| 2 | Three knowledge modes, enforced by the server + UI selector | Done on branch, tested with mocks |
| 3 | Medical reasoning rules (cases, differential, MCQs, labs, images, real-patient note) | Done on branch |
| 4 | Daily caps per provider, usage metering, clear "allowance used up" state, nodes view | Done on branch |
| 5 | Model comparison on medical questions with known answers (admin) | Done on branch; real numbers need a run on real models |
| 6 | Run the comparison on real models; choose the model per task (reasoning, explanation, photos) | Needs real models: a working preview or a release |
| 7 | File understanding: Word and PowerPoint indexing (now PDF only), table extraction, slide numbers | Next |
| 8 | Source-only and citation tests on real lectures; provider-failure test | After 6 |
| 9 | Release to students | Mohammed's yes |

Out of reach at 0 USD (stated, not simulated): own GPU inference nodes, a 24/7 Ollama node, guaranteed service for thousands of students, reliable medical image diagnosis.
