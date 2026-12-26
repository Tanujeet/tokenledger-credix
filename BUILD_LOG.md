# Build log

One entry per day of the six-day window (21–27 December 2026). Hours are my own time, not the time the AI tools ran.

## Day 1 — 2026-12-21
**Hours worked:** 1
**Shipped today:** Generated the first version with Codex from the brief: calculator, cost engine, intake route with schema validation, Postgres storage, public report page and OG image. Eight tests. Checked manual calculation, draft persistence and the AI fallback in the browser.
**Learned:** The cost math has to be deterministic, and the LLM only fills the form. Keeping the engine in one pure module made it easy to test. DeepSeek publishes only two current public API model IDs; a retired alias would give the wrong model and price.
**Stuck on:** No API keys, database or deployment yet.
**Tomorrow:** Pick an LLM provider for intake and set up the database and email.

## Day 2 — 2026-12-22
**Hours worked:** 0
**Shipped today:** Nothing. I spent the day on other job applications.
**Learned:** -
**Stuck on:** -
**Tomorrow:** Connect services, deploy, test on production.

## Day 3 — 2026-12-23
**Hours worked:** 3
**Shipped today:** Switched intake from OpenAI to Groq. Connected Neon and Resend. First push to GitHub with green CI, deployed to Vercel, mobile Lighthouse 96/100/96. Replaced Groq models that had been removed from Groq's catalog and added context-window filtering. Ran real descriptions through the live intake and found it passed only 6 of 14 checks, so I rewrote the prompt (now 12 of 14) and added an eval script and test 10. Wrote DEVLOG.md.
**Learned:** Provider model lists change within days, so the catalog needs a legacy flag instead of deletions. Groq's free tier rate-limits back-to-back calls with a 429. The small model ignores the instruction to mark only estimated fields as inferred.
**Stuck on:** Resend only delivers to my own address until a domain is verified. No customer conversations yet.
**Tomorrow:** Reach out to developers who pay for LLM APIs for three conversations. Make "inferred" deterministic instead of trusting the model.

## Day 4 — 2026-12-24
**Hours worked:** to be filled in at the end of the day
**Shipped today:** Intake now marks only the fields the user did not state, instead of all eight, and corrects a wrong provider or model size in code. Built with Claude Code. The intake eval went from 12 to 14 of 14 checks on three runs. Four new tests.
**Learned:** Groq's strict JSON schema does not stop the model from making up a model ID. With an enum the call fails with HTTP 400, so mapping unknown IDs in code works better.
**Stuck on:** Still no customer conversations. The eval has only four descriptions, so 14 of 14 says little about new ones.
**Tomorrow:** Talk to developers who pay for LLM APIs. Add descriptions to the eval that the fixes were not written against.

## Day 5 — 2026-12-25
**Hours worked:** to be filled in at the end of the day
**Shipped today:** Seven new intake eval descriptions, six with answers written before the first run. Those six scored 28 of 29 and exposed a pricing bug: an agent making 15 calls per booking was counted as one call per booking. Fixed it, and intake now retries once when Groq returns text that does not fit the schema. All 11 descriptions now score 46 of 47. Built with Claude Code.
**Learned:** Strict JSON mode can still fail. Groq returned HTTP 400 when the model wrote a refusal instead of JSON, and the same input worked on another try.
**Stuck on:** Still no customer conversations. We wrote every eval description ourselves, so real users may phrase things differently.
**Tomorrow:** Talk to developers who pay for LLM APIs, and use their own descriptions in the eval.

## Day 6 — 2026-12-26
**Hours worked:** to be filled in at the end of the day
**Shipped today:** Fixed the recommendation logic. It chose models by list price and only then applied batch and caching discounts, so some recommendations cost more than not switching. Models are now ranked by cost after discounts. Two new tests and a new report screenshot. Built with Claude Code.
**Learned:** Every existing test passed with this bug in place, because each one checked a single number. Comparing the recommendation with every alternative found it.
**Stuck on:** Still no customer conversations.
**Tomorrow:** Final checks and submission.
