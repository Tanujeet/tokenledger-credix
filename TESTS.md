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
11. Intake marks only the fields the description does not state.
12. A number is not credited to the wrong field or to two workloads, and a count of multi-call tasks is not taken as the request count.
13. A model's provider or size is corrected only when the wording is unambiguous.
14. Model IDs the LLM made up are mapped onto the catalog.
15. Intake retries once when the reply does not fit the schema, and not on other errors.
16. A routing recommendation names two models from the catalog.
17. Over thousands of workloads, no recommendation costs more after discounts than staying put or than another eligible model, no lever is negative, and the levers add up to the total savings.

Tests 1–6, 9, 16 and 17 cover the cost engine. Tests 7, 8 and 10–15 cover LLM output validation, the intake request, its retry and its post-processing.

## Live intake eval (not in CI)

`npm run eval:intake` calls Groq with the production request for 11 descriptions and prints 47 pass/fail checks. Add `-- original` or `-- new` to run one set. It needs `GROQ_API_KEY` in `.env.local` and makes 11 API calls, plus any retries. It is kept out of CI because it depends on a paid, rate-limited provider and its output is not deterministic. Results are in PROMPTS.md.
