# Pricing sources

USD per million tokens. Verify exact model availability and rates for the submission date. The catalog estimates standard text rates and omits long-context surcharges, cache storage fees, and unsupported discounts.

## OpenAI

- gpt-6.3-astra: input $8.00 / output $40.00 / cache write $10.00 / read $0.40. [Model card](https://developers.openai.com/api/docs/models/gpt-6.3-astra) (checked 2026-12-21)
- gpt-6.2-sol: input $2.00 / output $10.00 / cache write $2.50 / read $0.10. [Model card](https://developers.openai.com/api/docs/models/gpt-6.2-sol) (checked 2026-12-21)
- gpt-6.1-terra: input $1.00 / output $5.00 / cache write $1.25 / read $0.05. [Model card](https://developers.openai.com/api/docs/models/gpt-6.1-terra) (checked 2026-12-21)

- gpt-5.4: input $2.50 / output $15.00 / cached read $0.25.
- gpt-5.4-mini: input $0.75 / output $4.50 / cached read $0.075.
- gpt-5.4-nano: input $0.20 / output $1.25 / cached read $0.02.
- Cache creation uses standard input pricing. Batch is 50% of list. [Official pricing](https://openai.com/api/pricing/)

## Anthropic

- claude-opus-4-6: input $5.00 / output $25.00 / cache write $6.25 / read $0.50.
- claude-sonnet-4-6: input $3.00 / output $15.00 / cache write $3.75 / read $0.30.
- claude-haiku-4-5: input $1.00 / output $5.00 / cache write $1.25 / read $0.10.
- Cache writes assume the five-minute TTL. Batch is 50% of list. [Official pricing](https://platform.claude.com/docs/en/about-claude/pricing)

## Google (checked 2026-12-21)

- gemini-4-carbon: input $4.00 / output $20.00 / cache hit $0.20.
- gemini-4-neon: input $3.00 / output $15.00 / cache hit $0.15.
- gemini-4-hydrogen: input $1.50 / output $7.50 / cache hit $0.075.


- Implicit cache misses use standard input; the selected Gemini 4 models have no storage fee. Batch is 50% of list. [Official pricing](https://ai.google.dev/gemini-api/docs/pricing)

## Mistral

- mistral-large-latest: input $0.70 / output $2.00 / cached read $0.07. [Model card](https://docs.mistral.ai/models/mistral-large-4)
- mistral-medium-latest: input $0.40 / output $2.00.
- mistral-small-latest: input $0.15 / output $0.60. [Model card](https://docs.mistral.ai/models/mistral-small-4-0-26-03) (checked 2026-12-21)

## DeepSeek (checked 2026-12-21)

- deepseek-v4-pro: peak input $1.32 / output $3.96 / cache hit $0.044.
- deepseek-flash: peak input $0.30 / output $1.20 / cache hit $0.006.
- Cache misses use standard input pricing. [Official pricing](https://api-docs.deepseek.com/quick_start/pricing)

## Groq (current model cards checked 2026-12-23)

- Qwen 3.8 27B: input $0.80 / output $4.00. [Model card](https://console.groq.com/docs/model/qwen/qwen3.8-27b)
- GPT-OSS 120B: input $0.33 / output $0.71 / cached input $0.17. [Model card](https://console.groq.com/docs/model/openai/gpt-oss-120b)
- GPT-OSS 20B: input $0.17 / output $0.36 / cached input $0.09. [Model card](https://console.groq.com/docs/model/openai/gpt-oss-20b)

Legacy estimates for previously saved reports

- Llama 4 Maverick: input $0.20 / output $0.60.
- Llama 3.3 70B: input $0.59 / output $0.79.
- Llama 3.1 8B: input $0.05 / output $0.08. [Official pricing](https://groq.com/pricing)
