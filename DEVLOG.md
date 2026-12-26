# Dev log

Technical notes in the order the work happened. Times are IST. BUILD_LOG.md has the daily summary.

## 2026-12-21

- 20:47 Read the brief and generated the first version with Codex: Next.js App Router, TypeScript, zod schemas, a deterministic cost engine in `lib/engine.ts`, one API route for intake, reports and leads, Postgres storage and an OG image route.
- 20:55 Added eight `node:test` tests for the cost engine and intake schema. Lint, type-check, production build and tests passed locally.
- 20:57 Browser check of the local build: manual calculation, draft persistence after reload, and the manual-form fallback when no intake key is configured.
- Intake was written against OpenAI. No keys, database or deployment yet.

## 2026-12-22

- No work on the project.

## 2026-12-23

- 12:47 Switched the intake provider from OpenAI to Groq (`openai/gpt-oss-20b`, strict `json_schema` output). Reason: a free Groq key was the fastest way to get a working intake.
- 12:50 Connected Neon Postgres and Resend through `.env.local`. Verified live intake end to end locally: quota reservation in Neon, then a schema-valid extraction from Groq.
- 12:53 Resend domain lookup returned 401. Without a verified sending domain, Resend only delivers to the account owner's address, so report emails to other users do not work yet.
- 12:57 First commit and push (`feat: build TokenLedger cost optimizer`). GitHub Actions CI (lint, type-check, tests) green.
- 12:59 Deployed to Vercel with the CLI. GitHub auto-deploy is not connected, so each deploy is a manual `vercel --prod`.
- 13:01 Smoke test on production: intake, report storage, public report without contact fields, OG image. Mobile Lighthouse: Performance 96, Accessibility 100, Best Practices 96.
- 13:02 Groq's live model list no longer had the Llama IDs in the catalog. Added current Groq models (Qwen 3.8 27B, GPT-OSS 120B and 20B), marked the old IDs `legacy` so saved reports still render, excluded legacy models from recommendations and from the intake catalog, and filtered recommendations by context window. Added test 9.
- 13:05 Sent a test report email to my own address through Resend's test sender. It arrived.
- Afternoon: ran four descriptions through the live intake to check the prompt. It passed 6 of 14 checks (details in PROMPTS.md). Rewrote the prompt as numbered rules and sent the model catalog with provider and size tier. The intake request is now built in one function, `intakeRequest()` in `lib/prompt.ts`, used by both the route and a new eval script, `npm run eval:intake`. Result: 12 of 14 checks passed on two consecutive runs.
- The eval hit HTTP 429 from Groq's free tier on back-to-back calls. The script now waits 15 s between cases and reports provider errors separately from schema failures. In the app, the same 429 falls back to the manual form.
- Added test 10: the intake catalog excludes legacy models and carries the size tier.

## 2026-12-24

- Moved two intake decisions from the prompt into code (`finalizeIntake()` in the new `lib/intake.ts`), written with Claude Code: which fields to mark as inferred, and correcting a model whose provider or size contradicts the description.
- First eval after removing `inferred` from the prompt: 10 of 14. Two causes: the LLM made up `gemini-4-flash`, which failed validation, and it moved a "Claude" workload to OpenAI.
- Tried a model enum in the JSON schema. Groq returned HTTP 400 instead of picking a listed ID, so I reverted it and mapped unknown IDs in code.
- Final version: 14 of 14 on three runs. Added tests 11–14.

## 2026-12-25

- Written with Claude Code. Added six eval descriptions, with expected values fixed before the first run: 28 of 29 checks passed.
- The failure was a pricing bug. "15 tool calls per booking and 2,000 bookings a month" came back as 2,000 requests, 15 times too low, and was not marked for review. Added a prompt rule to count every call, and `lib/intake.ts` no longer treats the number of such tasks as a stated request count. A seventh new description checks the same fix on different wording.
- Two of the 11 descriptions got HTTP 400 from Groq in one run and none in the next. Eight direct calls with the injection description gave 400 twice (`json_validate_failed`): the model wrote a refusal instead of JSON. `callIntake()` now retries that error once within the same 12-second limit. Rate limits and other errors are not retried.
- Final run: 46 of 47. The remaining failure is an ambiguous sentence about shared tokens (PROMPTS.md). Added test 15 and extended test 12.

## 2026-12-26

- Written with Claude Code. While reviewing the engine we found that it picked a model by list price and applied batch and caching discounts afterwards. The pick could cost more than not switching.
- Measured it on 14,904 synthetic workloads (every catalog model, task and quality level, with mixed token, prefix and batch values). In 383, the recommendation cost more than staying on the current model with its own discounts, by up to 2.2 times. In 3,029, another eligible model was cheaper. Example: 100,000 summaries with a 90% shared prefix on `deepseek-flash` cost $9.09 a month with caching, but the app recommended `openai/gpt-oss-120b` at $20.05.
- `calculate()` now ranks models by cost after discounts. The same sweep gives 0 in both counts.
- The savings bars changed meaning. Batch and caching now show what the current model can save, and a switch or routing shows only what it adds on top. The total still adds up. Reports saved earlier are recalculated when opened, so their numbers can change.
- Added tests 16 and 17. Test 17 fails on the old engine.
- Replaced the report screenshot. The old one recommended a Groq model that no longer exists.

## Open items

- Three real customer conversations (CUSTOMER_CONVERSATIONS.md).
- `docs/demo.mp4` was recorded on 21 December, before the model catalog and engine fixes.
- Resend sending domain, so report emails reach any address.
- Connect Vercel to GitHub so pushes to `main` deploy automatically.
- The intake eval descriptions are all written by us. Replace some with real ones from customer conversations.
