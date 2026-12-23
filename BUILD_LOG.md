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
