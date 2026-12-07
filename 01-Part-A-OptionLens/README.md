# OptionLens

An educational multi-leg European option strategy analyser.

## Start

Requirements: Docker Engine and Docker Compose v2.20+ (root Compose uses include). From this folder run:

```sh
docker compose up --build
```

The three services are web (3000), API (4000) and PostgreSQL. Database health checks gate API startup; Prisma migrations run before the NestJS server starts. No .env is required for the isolated local demo. Copy .env.example and set a strong JWT secret for nonlocal use; never deploy local database credentials.

Demo email: demo@optionlens.example; password: demo-optionlens-2026. In the UI select Load sample, upload the synthetic NIFTY snapshot (spot 24000, lot size 75, 2026-12-01T10:00:00+05:30). Choose a preset or build one to four legs, analyze, save and reopen. The snapshot uses fixed illustrative dates; analysis uses its recorded time, not wall clock.

## Tests and quality

```sh
docker compose run --rm --no-deps api npm test
docker compose run --rm --no-deps api npm run lint
docker compose run --rm --no-deps web npm run lint
```

Alternatively cd api, npm install, npx prisma generate, npm test. Frontend: cd web, npm install, npm run build. Package installation requires network. Prettier scripts are included. CI is described in the repository; inspect actual results before claiming a pass.

You may also run `docker compose up --build` from the repository root; the root Compose file includes this project's services.

## Architecture

Frontend uses React useState for local workspace state, useEffect for data fetching/scenario debounce, and a shared typed fetch wrapper. CSS uses responsive grid, dark theme tokens, and a horizontally scrollable table to avoid extra UI dependencies.

Next.js App Router provides a responsive single workspace with auth, upload, builder, saved strategies, results and explanation. NestJS modules expose REST endpoints and use class-validator DTOs, JWT guard and a global exception filter. PostgreSQL/Prisma stores users, saved strategies/legs, option-chain snapshots and computed result snapshots (JSONB). Cross-database references are checked for ownership on access. Results have no dependency on saved strategies: analysis can be performed before saving.

The engine is a pure TypeScript module without HTTP or persistence. It values European options using Black–Scholes, no dividends, configured risk-free rate (0.065 default), ACT/365 and expiry 15:30 IST. The CDF uses a numerical approximation. IV bisection checks lower and upper bounds, brackets and converges or returns null. The PDF explicitly asks to reject market premiums below undiscounted intrinsic; a European put with positive rates may legitimately fall below this threshold, so the requirement is stricter than the theoretical lower bound. At zero IV, Greeks are marked undefined rather than fabricated. If any leg lacks valid IV, today's entire curve is unavailable rather than misleadingly partial.

Signed quantity equals side sign × lots × lot size. Greeks are calculated per unit then scaled; theta is per calendar day and vega per percentage point. The expiry payoff is computed at zero and each strike; beyond the last strike its slope equals total signed call quantity. Break-even roots are found by linear interpolation of exact piecewise segments, with zero-payoff intervals represented separately. This is independent of chart sampling. Today's curve uses each leg's recovered IV and subtracts its entry premium at every spot. Risk measures are nonnegative profit/loss magnitudes, or Unlimited. Underlying prices are restricted to nonnegative values.

## How the engine works

Buy one 24000 CE at 150 and sell one 24200 CE at 70, lot size 75. Debit = (150−70)×75 = ₹6,000. At or below 24000, loss = ₹6,000. At or above 24200, profit = (200−80)×75 = ₹9,000. Between the two strikes, P&L = (spot−24000−80)×75. Breakeven = 24080. Example independent of the synthetic CSV.

## Precision, time and safety

Postgres stores premiums and strikes as DECIMAL(18,6); the analytical engine uses JS double precision, avoids rounding intermediate values and formats rupees to two decimal places in the UI. Extremely large quantities and tiny values are outside its intended range; production use should set bounds and adopt decimal arithmetic for accounting. Dates are explicit ISO timestamps with an offset or Z, stored verbatim and converted to milliseconds for calculation. CSV currently accepts one symbol and expiry per snapshot and validates headers, numeric fields, prices, types, uniqueness and expiry.

Passwords are bcrypt-hashed and JWTs expire after two hours. Tokens are held in browser session storage (XSS risk; production should use secure HttpOnly cookies and distributed rate limiting; this implementation uses Helmet and per-process request throttling). The local demo account is intentionally public: do not store sensitive data.

## AI provider

EXPLAIN_PROVIDER=mock is default. To enable real provider, set EXPLAIN_PROVIDER=real, LLM_API_KEY, LLM_MODEL and optional LLM_URL (OpenAI-compatible endpoint). Prompt is in api/src/explain.prompt.ts. Server computes allowed plain-language statements and validates exact membership, falling back to mock when invalid. This deliberately sacrifices free-form creativity for grounding. No external output has been tested in this session.

## Deployment

The application is deployed on Vercel as two projects, both backed by a Prisma Postgres database provided through Neon:

- Frontend: https://optionlens-web.vercel.app
- API: https://optionlens-api.vercel.app/api (health: https://optionlens-api.vercel.app/api/health)

The Next.js project lives in `web`; the NestJS API is exposed as a single Vercel function at `api/index.js`, which serves every route through the catch-all route in `api/vercel.json`. `scripts/deploy-migrate.mjs` applies Prisma migrations during the build using `DATABASE_URL_UNPOOLED` when available.

Environment variables are stored in Vercel project settings, never in the repository. `DATABASE_URL` comes from the Neon integration; the API also needs `JWT_SECRET`, `WEB_ORIGIN`, `RISK_FREE_RATE`, `EXPLAIN_PROVIDER` and the optional demo/provider values. The frontend needs `NEXT_PUBLIC_API_URL`. See [DEPLOYMENT.md](../DEPLOYMENT.md) for the full runbook. See [FACT_CHECK_REPORT.md](../FACT_CHECK_REPORT.md) for independent financial reference values.

## Integration smoke test

With Compose running, execute `node scripts/smoke.mjs` (Node 22). It verifies authentication, invalid CSV rejection, database persistence, expected risk numbers, IV, mock explanations, scenario repricing, cross-user isolation and frontend availability. The CI compose-smoke job runs this against all three containers.

## Known limitations and unfinished verification

No live market feed or broker integration is required or implemented. The one selected optional feature is the IV/time scenario slider. IV shifts are additive percentage points, clamped to zero; elapsed time is capped at expiry. At expiry the theoretical curve equals expiry payoff. No trading charges included in Part A. Exact risk assumes same-expiry European options, static contract lot size, nonnegative spot and entry at LTP. CSV uses a synthetic dataset. Initial GitHub Actions run confirmed 11 API tests passed and the web build and Part B tests passed, but the API TypeScript build failed on a nullable premium. The null guard has been corrected; inspect the latest CI run for verification. Full Docker end-to-end validation passed on commit ca4ca6e (run 46834716275). Later revisions have their own CI checks. The live frontend and API are deployed (see Deployment) and the hosted smoke test passes; the 5–7 minute recording is still pending. The deployed API uses `EXPLAIN_PROVIDER=mock`; a real LLM provider still needs output verification before it is enabled.
