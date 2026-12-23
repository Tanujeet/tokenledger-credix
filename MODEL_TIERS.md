# Model tiers

The tiers are application heuristics, using provider positioning as evidence. A frontier tier is a filtering rule, not a guarantee of equivalent output. Compare models on representative prompts before deployment.

| Provider | Frontier | Mid-tier | Small | Evidence |
|---|---|---|---|---|
| OpenAI | GPT-6.3 Astra, GPT-5.4 | GPT-6.2 Sol, GPT-5.4 mini | GPT-6.1 Terra, GPT-5.4 nano | [OpenAI model documentation](https://platform.openai.com/docs/models) |
| Anthropic | Claude Opus 4.6 | Claude Sonnet 4.6 | Claude Haiku 4.5 | [Anthropic model overview](https://platform.claude.com/docs/en/about-claude/models/overview) |
| Google | Gemini Carbon | Gemini Neon | Gemini Hydrogen | [Gemini model documentation](https://ai.google.dev/gemini-api/docs/models) |
| Mistral | Mistral Large | Mistral Medium | Mistral Small | [Mistral model overview](https://docs.mistral.ai/getting-started/models/models_overview/) |
| DeepSeek | DeepSeek V4 Pro | DeepSeek Flash | No distinct small model on the public API | [DeepSeek API model and pricing documentation](https://api-docs.deepseek.com/quick_start/pricing) |
| Groq | | Qwen 3.8 27B and GPT-OSS 120B | GPT-OSS 20B | [Qwen](https://console.groq.com/docs/model/qwen/qwen3.8-27b), [120B](https://console.groq.com/docs/model/openai/gpt-oss-120b), [20B](https://console.groq.com/docs/model/openai/gpt-oss-20b) |

Chat, classification/extraction, summarisation and RAG use the placements above. For code generation and agentic workflows, small models are excluded because the cost estimates cannot establish reliable tool use or repository-level coding quality. RAG placements assume retrieved context already exists. Groq models are capped at mid-tier pending stronger evidence for complex work.
