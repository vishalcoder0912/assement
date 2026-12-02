# Deployment runbook

Status: local Compose and all four CI jobs passed on commit ca4ca6e (run 46834716275). Subsequent changes require their own CI result. Public hosting has not been provisioned.

## 1. Local verification

Docker Compose v2.20+, Node 22. From repository root:
```sh
docker compose up --build -d --wait
node 01-Part-A-OptionLens/scripts/smoke.mjs
```
Open http://localhost:3000 and use the local demo. Stop with docker compose down (do not add -v unless intentionally deleting local data).

## 2. Managed databases

Create a Neon PostgreSQL project and database; copy a connection string with TLS. Use a direct connection for Prisma migrations if the pooler does not support them. Create a MongoDB Atlas database and application user with access only to the OptionLens database; configure permitted network access for the backend, use TLS and do not expose credentials in logs. Keep credentials in Render secret settings. Test connectivity before launching.

## 3. Render API

Connect the fork and main branch. Create a Docker web service, root directory 01-Part-A-OptionLens/api, Dockerfile ./Dockerfile, health path /health. Set:
- DATABASE_URL and MONGO_URL from step 2
- JWT_SECRET: unique random value (node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
- DEPLOYMENT_ENV=production
- WEB_ORIGIN: exact Vercel HTTPS origin; update after Vercel assigns the domain.
- RISK_FREE_RATE=0.065
- EXPLAIN_PROVIDER=mock (or real with LLM_API_KEY and LLM_MODEL)
- DEMO_EMAIL and DEMO_PASSWORD: disposable shared demo account; do not use personal credentials.
- PORT: use the hosting platform's assigned port.

The container runs Prisma migrations then starts NestJS. Confirm /health returns {"status":"ok"}. Check deployment logs for migration and database failures. Never use the local JWT secret.

## 4. Vercel frontend

Import the fork; select Next.js and root 01-Part-A-OptionLens/web. Set NEXT_PUBLIC_API_URL to the Render HTTPS API URL (no trailing slash). If using a custom public demo, set NEXT_PUBLIC_DEMO_EMAIL and NEXT_PUBLIC_DEMO_PASSWORD to match the disposable account. NEXT_PUBLIC variables are public and embedded at build time; never put API keys or database secrets here. Deploy, set WEB_ORIGIN on Render to the exact frontend origin, and redeploy API if needed.

## 5. Verify hosted app

Open public frontend in an incognito browser. Sign in, upload sample, analyze each preset, check charts and mock explanation. Register a separate user and confirm they cannot read the demo user's snapshots. Run:
```sh
API_URL=https://YOUR-API WEB_URL=https://YOUR-FRONTEND node 01-Part-A-OptionLens/scripts/smoke.mjs
```
This creates disposable test records; run against a demo environment with mock explanations enabled. The smoke script uses Unix environment syntax; on PowerShell set $env:API_URL and $env:WEB_URL first.

Check production dependency audits, health and logs, database backup/restore settings and host limits. Review actual provider security settings before exposing service. Free plan terms may change.

## 6. Submission evidence (fill only after verification)

- GitHub: https://github.com/Vishal-Mernstack/assement
- Live frontend: pending
- Live API health: pending
- Hosted demo credentials: pending
- Successful deployed smoke test: pending
- Real-provider prompt iteration: pending
- English 5–7 minute recording: pending

References: https://render.com/docs/monorepo-support, https://render.com/docs/docker, https://render.com/docs/health-checks, https://vercel.com/docs/monorepos. No hosting account or secret was available to the assistant.
