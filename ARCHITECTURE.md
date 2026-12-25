# Architecture

```mermaid
flowchart LR
  Browser --> Intake[Next.js intake endpoint]
  Intake --> Quota[(Postgres quotas)]
  Intake --> Groq
  Groq --> Schema[Zod validation]
  Schema --> Finalize[Model correction and inferred fields]
  Finalize --> Browser
  Manual[Manual entry] --> Browser
  Browser --> Engine[Deterministic cost engine]
  Browser --> Share[Report and email endpoints]
  Share --> DB[(Postgres reports and leads)]
  Share --> Resend
  DB --> Public[Public report and Open Graph card]
```

Next.js and TypeScript share validation and pricing between the browser, public page and service endpoints. The description is sent server-side and is never stored as report data. The browser reviews the validated lines, persists the draft locally and calculates instantly. Generating a link saves the structured workload under a random UUID. Email and company details live in a separate table.

Intake limits payloads to 12 KB and descriptions to 2,000 characters. A call returns at most 3,000 completion tokens. If the reply does not fit the schema, it is retried once inside the same 12 seconds. The database atomically reserves up to 190 intake requests per UTC day, with five per IP per hour. Budget using a conservative 16,000 input tokens at $0.17/M and 3,000 output tokens at $0.36/M for openai/gpt-oss-20b gives about $0.73/day at list price, or about $1.45/day if every request were retried. Use a dedicated key and recheck rates before switching models. Reservations count failed requests. When intake reaches a limit or storage fails, manual calculations remain available. Use Vercel's trusted client IP header, or configure the equivalent at your reverse proxy. Reports and leads also have per-IP limits.

To handle 10,000 reports/day, use pooled connections, apply schema migrations at deploy time, move quota cleanup to a scheduled job and cache public reports and images. Queue delivery with idempotent retry and monitor quota contention, failure rates and provider spend.
