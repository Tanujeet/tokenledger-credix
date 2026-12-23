# Tests

Run `npm test`. All tests are in `test/engine.test.ts` and run in CI on every push to `main`.

1. List spend includes input and output tokens.
2. Frontier requirements filter lower tiers.
3. A cheap workload can switch models.
4. Short prefixes do not earn caching savings.
5. Batch traffic is excluded from caching, and lever savings reconcile with the total (no double-counting).
6. Multiple workloads aggregate and commitment savings stay separate.
7. Valid intake accepts marked inferences.
8. Invalid intake rejects unknown models and impossible percentages.
9. Legacy Groq workloads remain readable, and recommendations respect context limits.
10. The intake request offers only current models, each with its size tier.

Tests 1–6 and 9 cover the cost engine. Tests 7, 8 and 10 cover LLM output validation and the intake request.

## Live intake eval (not in CI)

`npm run eval:intake` calls Groq with the production request for four descriptions and prints 14 pass/fail checks. It needs `GROQ_API_KEY` in `.env.local` and makes four API calls. It is kept out of CI because it depends on a paid, rate-limited provider and its output is not deterministic. Results are in PROMPTS.md.
