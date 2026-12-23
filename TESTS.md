# Tests

Run `npm test`. All tests are in `test/engine.test.ts`.

1. List spend includes input and output tokens.
2. Frontier requirements filter lower tiers.
3. A cheap workload can switch models.
4. Short prefixes do not earn caching savings.
5. Batch traffic is excluded from caching and lever savings reconcile.
6. Multiple workloads aggregate and commitment savings stay separate.
7. Valid intake accepts marked inferences.
8. Invalid intake rejects unknown models and impossible percentages.
9. Legacy Groq workloads remain readable and recommendations respect context limits.
