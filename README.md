# TokenLedger

TokenLedger estimates LLM API spend for engineers and founders. It compares model choices, caching, routing, and batching, then produces a shareable report.

## Quick start

1. Run `npm ci`.
2. Copy `.env.example` to `.env.local`. Set `DATABASE_URL` to a PostgreSQL connection string with table creation rights. Set `GROQ_API_KEY` for optional intake, `RESEND_API_KEY` and `MAIL_FROM` for email, and `APP_URL` to the canonical origin.
3. Run `npm run dev` and open http://localhost:3000.
4. Import the repository into Vercel with the Next.js preset. Set the same environment variables and connect PostgreSQL. Optionally set NEXT_PUBLIC_METERLINE_CALL_URL to your booking page. Set `APP_URL` to the deployed origin and verify the Resend sender domain.

## Decisions

- Browser-side pricing gives immediate results during a database outage. Public sharing still requires storage.
- Manual entry is always available. AI fills fields and leaves review to the user.
- Public reports store structured usage separately from contact details. Anyone with the URL can read the usage data.
- Caching uses only online requests because combining batch and cache discounts is provider-dependent.
- Models are ranked by cost after batch and caching discounts, not by list price. A lower list price can still cost more than staying on the current model with its discounts.
- Quality tiers narrow recommendations without a live eval. Teams should test recommended models on their own traffic.

## Screenshots

![Landing page](docs/screenshots/landing.jpg)
![Workload calculator](docs/screenshots/workload.jpg)
![Savings estimate](docs/screenshots/report.jpg)

[Local calculator walkthrough](docs/demo.mp4)

[Live app](https://tokenledger-credix.vercel.app)
