# Retrospective

## 1. The hardest bug and how I found it

The hardest one did not throw an error. After the first production deploy on 23 December, the smoke test passed: intake worked, reports saved, and the OG image rendered. When we checked Groq's live model list during that test, none of the three Llama model IDs in the catalog (`meta-llama/llama-4-maverick-17b-128e-instruct`, `llama-3.3-70b-versatile`, `llama-3.1-8b-instant`) were on it. The calculator would still recommend them, at prices for models a user could no longer call. A savings estimate that points to a model you cannot use is worse than no estimate.

My first thought was to swap the IDs. That would have broken every report already saved with the old IDs: the report page looks up the model and would have failed. So the fix had three parts. First, add the current Groq models (Qwen 3.8 27B, GPT-OSS 120B and 20B) with prices from their model cards. Second, keep the old ones with a `legacy` flag. Legacy models can still be priced for old reports, but they are never recommended, never offered in the intake catalog, and hidden from the model dropdown unless the line already uses one. Third, the new Groq models have a 131k context window, so recommendations are now filtered by `input + output <= context`. Otherwise a 180k-token workload could be "optimised" onto a model that cannot accept it.

Test 9 covers this. An old `llama-3.1-8b-instant` line still prices correctly, and a 180k-token line never gets a Groq recommendation.

What I took from it: model catalogs go stale in days, and the deployed check against the provider's live list caught what the unit tests could not.

## 2. A decision I reversed

The first version used OpenAI for the plain-English intake, because the brief's example mentions GPT models and it is the default choice. On 23 December I switched to Groq running `openai/gpt-oss-20b`.

What changed my mind was practical, not a benchmark. I needed a working key that day, and a free Groq key was the quickest to get. After switching, the reasons to keep it were better than the reason I started with. The task is a small extraction into a strict schema, so a 20B model is enough. Groq supports strict `json_schema` output, so malformed JSON is rare. Calls took about 1–3.5 seconds in my tests. The list price is low: $0.17/M input and $0.36/M output, which puts the hard cap of 190 intake requests/day at about $0.73/day, or $1.45 if every one needed its single retry. Both are under the $5/day limit.

The trade-off showed up later. The small model follows some rules poorly. It marked every field as "inferred" no matter what the prompt said, so code now decides that, and Groq's free tier returns HTTP 429 when calls arrive back to back. Neither breaks the product, because a 429 falls back to the manual form and the user reviews every field. But it means part of the intake logic should move out of the prompt and into code. If accuracy becomes the bottleneck, the switch is one constant (`intakeModel`) plus the spend-cap numbers, because the request is built in a single function.

## 3. How the intake prompt evolved

The first prompt was one paragraph: convert the description to JSON, use allowed model IDs, default unknown percentages to zero, and mark everything assumed as inferred. The catalog was only a list of IDs.

I sent the brief's own example to the live app: "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets." It broke in three ways:

- "Long system prompt" came back as `prefix: 0`, and input was only 200 tokens, so the caching lever showed nothing.
- "Nightly job" came back as `batch: 0`, so the batch lever showed nothing.
- The ticket tagger was moved to `mistral-large-latest`, a provider the user never mentioned.

A second input showed the opposite problem. For "Claude for code review … also we embed docs", the model invented `prefix: 100` and `batch: 100`, called code review "Chat", and turned embeddings into a fake chat line on a Gemini flagship.

The fix:

- Rewrote the prompt as numbered rules, one per field, with explicit cues. "System prompt or shared context" means estimate a prefix. "Nightly, overnight or scheduled" means batch 100. "Code review" means Code generation. Skip embeddings.
- Sent each catalog model with its provider and size tier, so "GPT-4-class" or "flash" can be matched by size and not by guessing from IDs.
- Added `npm run eval:intake`, which runs four descriptions through the exact production request and checks 14 properties.

The score went from 6/14 to 12/14 on two runs. Two failures remain. The model still marks every field as inferred, and it still maps "flash" to the mid tier. I thought both belonged in code, not in more prompt text. On 24 December I moved them there (`lib/intake.ts`), and the same four descriptions then passed 14/14.

Those fixes were written against those four descriptions, so on 25 December I added new ones with the answers written down first. They scored 28/29 and exposed a real bug: an agent making 15 calls per booking was priced as one call per booking, and the number was shown as if the user had stated it. After the fix, the 11 descriptions score 46/47. PROMPTS.md has the failure that remains.

## 4. How I used AI coding tools

Codex (OpenAI) generated most of the first version on 21 December from the brief: the engine, route, UI, tests and first drafts of the docs. On 23 December it also switched the provider, deployed, and made the Groq catalog fix. Later on 23 December I used Claude Code to run the live intake checks, rewrite the prompt, write the eval script and test 10, and fill in this documentation from the git history and the eval output. From 24 to 26 December the intake and engine fixes were also built with Claude Code.

What I did not trust them with:

- **Secrets.** I pasted keys into the Codex chat, which was a mistake. Codex itself warned me to rotate them. The keys live only in `.env.local`, and I checked that no key appears in git history or the client bundle.
- **Customer conversations.** These cannot be generated, so CUSTOMER_CONVERSATIONS.md says honestly that none have happened yet.
- **The final cost numbers.** These need checking against the pricing pages.

Times the tools were wrong and it was caught:

- The first Codex build shipped a Groq catalog of models Groq no longer serves. It passed every unit test and was only caught against the live model list.
- The first intake prompt passed its schema tests but scored 6/14 on real descriptions. Schema-valid is not the same as correct.
- The generated `PROMPTS.md` had a broken code fence around the output schema, which showed up as raw text on GitHub. It was found on review.

The honest summary is that this codebase was mostly AI-generated. My contribution was choosing services, testing on production and finding where the output was wrong.

## 5. Self-rating

- **Discipline: 3/10.** I lost Day 2 entirely, and most of the work landed on one day.
- **Code quality: 6/10.** The engine is typed, pure and tested, but some components are dense one-liners that are hard to review.
- **Design sense: 6/10.** The pages are clean and score 100 on accessibility, but the results page is functional rather than something people would want to share.
- **Problem-solving: 6/10.** I caught the stale model catalog and the weak prompt by testing against live services, not just unit tests.
- **Product thinking: 5/10.** The GTM and unit-economics reasoning is there, but without real user conversations it is still my assumption, not evidence.
