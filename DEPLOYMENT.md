# Deployment runbook

The application is deployed on Vercel as two projects backed by a Prisma Postgres database provisioned through the Neon Vercel integration.

| Piece | URL |
| --- | --- |
| Frontend (Next.js) | https://optionlens-web.vercel.app |
| API (NestJS, single Vercel function) | https://optionlens-api.vercel.app/api |
| API health | https://optionlens-api.vercel.app/api/health |

## Architecture on Vercel

- `01-Part-A-OptionLens/web` is a standard Next.js project (`optionlens-web`).
- `01-Part-A-OptionLens/api` is an API-only project (`optionlens-api`). `api/index.js` exports the Nest/Express handler, and `vercel.json` routes every `/api/*` request to it. The handler strips the `/api` prefix before passing the request to Nest.
- `vercel.json` builds with `npx prisma generate && node scripts/deploy-migrate.mjs && npx tsc -p tsconfig.json`. The migration script prefers `DATABASE_URL_UNPOOLED` for DDL and falls back to `DATABASE_URL`.
- Persistence is PostgreSQL only: users, strategies/legs, chain snapshots (JSONB) and result snapshots (JSONB). MongoDB/Mongoose has been removed.

## Environment variables

Store these in Vercel project settings. Never commit them.

API project (`optionlens-api`):
- `DATABASE_URL` (provided by the Neon integration)
- `DATABASE_URL_UNPOOLED` (provided by the Neon integration; used for migrations)
- `JWT_SECRET` — random value of at least 32 characters
- `DEPLOYMENT_ENV=production`
- `WEB_ORIGIN=https://optionlens-web.vercel.app`
- `RISK_FREE_RATE=0.065`
- `EXPLAIN_PROVIDER=mock` (or `real` with `LLM_URL`, `LLM_API_KEY`, `LLM_MODEL`)
- `DEMO_EMAIL` / `DEMO_PASSWORD` — disposable public demo account

Frontend project (`optionlens-web`):
- `NEXT_PUBLIC_API_URL=https://optionlens-api.vercel.app/api`
- `NEXT_PUBLIC_DEMO_EMAIL` / `NEXT_PUBLIC_DEMO_PASSWORD` — public autofill values only

`NEXT_PUBLIC_*` values are embedded in the browser bundle at build time. Never put database or API secrets in them.

## Redeploy

From the repository root:

```sh
cd 01-Part-A-OptionLens/api && vercel deploy --prod
cd ../web && vercel deploy --prod
```

Deploy the API first when endpoint or schema changes are involved, then the frontend. Migrations run during the API build.

## Local verification

Docker Compose v2.20+, Node 22. From the repository root:

```sh
docker compose up --build -d --wait
node 01-Part-A-OptionLens/scripts/smoke.mjs
```

Open http://localhost:3000. Stop with `docker compose down` (omit `-v` unless intentionally deleting local data).

## Hosted verification

```sh
# PowerShell
$env:API_URL='https://optionlens-api.vercel.app/api'
$env:WEB_URL='https://optionlens-web.vercel.app'
node 01-Part-A-OptionLens/scripts/smoke.mjs
```

The smoke test covers authentication, invalid CSV rejection, persistence, payoff numbers, IV/Greeks, mock explanations, scenario repricing, cross-user isolation and frontend availability.

## Security notes

- `.env`, `.env*.local` and `.vercel/` are ignored by git at the repository root and in both app folders. Only `.env.example` templates are tracked.
- Deployment credentials live in Vercel; the Neon connection string is not present in any tracked file.
- The demo account is intentionally public. Do not store sensitive data in it.
- JWT tokens expire after two hours and are held in browser session storage; production hardening should move them to secure HttpOnly cookies.
