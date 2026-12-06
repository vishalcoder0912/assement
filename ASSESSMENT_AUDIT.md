# OptionLens — implementation and verification audit

## Requirement traceability

| PDF requirement | Implementation | Verification |
| --- | --- | --- |
| Signup and login, JWT and password hashing | Part A api/src/auth.ts | Docker smoke register/login, auth rejection |
| Upload chain, spot/lot/time, row validation | chains.ts, dto.ts, web/app/page.tsx | chains.spec.ts, invalid and valid CSV smoke |
| 1–4 legs, three presets, save | web/app/page.tsx, strategies.ts, Prisma | smoke save/reload; presets need browser review |
| Expiry 15:30 IST and ACT/365 | engine.ts | engine.spec.ts |
| Black–Scholes and numerical IV | engine.ts | IV recovery, parity, invalid premiums |
| Signed Greeks, theta/day, vega/point | engine.ts | cancellation and finite difference tests |
| Exact payoff, risk, roots and unlimited | engine.ts | condor, straddle, bull spread, long call, short put |
| Expiry/today chart and metrics | web/app/page.tsx | web build; API smoke verifies curve, manual browser review |
| Explain real and mock interface | explain.ts, explain.prompt.ts | mocked invalid response regression, mock smoke; live provider unverified |
| At most one optional feature | scenario slider | scenario.spec.ts, API smoke |
| Nest REST, DTOs, JWT guard, error filter | api/src | build/lint, smoke |
| PostgreSQL migrations, MongoDB snapshots | prisma, database.ts | Compose startup and smoke |
| Docker Compose | root and Part A compose files | compose-smoke workflow |
| Part B at least eight issues | root REVIEW.md, Part B code | three regression tests |
| Part C five answers | root ANSWERS.md | candidate review; real LLM bad output still outstanding; see PROMPT_EXPERIMENT.md |
| AI usage notes | AI_USAGE.md | actual prompts and actual compiler error documented |
| Live URL, recording | DEMO.md, deployment instructions | not supplied; cannot claim completed |

## Decisions and risk analysis

- Maintain one immutable snapshot per symbol/expiry, with premiums taken from server-owned stored rows rather than client inputs.
- Separate PostgreSQL relational records from MongoDB nested snapshots. Mongo references are validated by owner at lookup; no cross-store foreign key or distributed transaction.
- Compute risk at strike boundaries and at zero; inspect the signed call slope for the infinite upper tail. Puts cannot have infinite downside when spot is nonnegative.
- Unsolvable IV propagates missing Greeks/today values rather than fabricating values. Expiry risk remains available.
- Scenario slider changes time and IV only, preserves expiry payoff, clamps volatility to zero and converges at expiration.
- The assignment's intrinsic-value validity rule is more restrictive than the no-arbitrage European put lower bound. Documented intentionally.
- JWT HS256, bcrypt, ownership checks, Helmet and per-process throttling are present. Session storage remains a browser XSS exposure; production requires HTTPS, stricter CSP and secure-cookie design. Demo account is shared, for non-sensitive sample data only.
- Dependency audit from original CI reported 14 vulnerabilities (11 moderate, 3 high); production dependency exposure and fixes must be reviewed. No assertion that the system is vulnerability-free.
- Pricing uses floating point; ledger or brokerage-grade accounting would require exact decimal arithmetic and an explicit rounding policy.

## Observed verification

Initial run 46833885579: web build/lint passed, API 11 tests passed, Part B tests passed. API compilation failed because Mongoose's LTP field was nullable. Changed the guard to require a finite number. Run 46834716275 (ca4ca6e) subsequently passed all four jobs, 22 tests, root Compose startup and API smoke. The new revision adds independent SciPy benchmarks, browser testing and production dependency audits; inspect the latest workflow before claiming new tests passed.

## Submission gate

1. All current CI jobs pass.
2. Start Compose from a clean clone and manually demonstrate every preset and both payoff curves.
3. Run a real LLM provider with a test API key, record a genuine output/iteration; do not invent a provider run.
4. Verify deployed URLs, production credentials and public demo access; do not expose database ports or local JWT secret.
5. Candidate reviews and personalizes written answers, records the 5–7 minute English walkthrough and sends all links to HR.

This is an implementation audit, not a certification that all runtime checks have completed.

## Additional evidence

- [FACT_CHECK_REPORT.md](FACT_CHECK_REPORT.md) — independently calculated SciPy references and tolerances.
- [DEPLOYMENT.md](DEPLOYMENT.md) — hosted setup and smoke commands.
- [PROMPT_EXPERIMENT.md](PROMPT_EXPERIMENT.md) — repeatable procedure for actual LLM evidence.
- [CI results](https://github.com/Vishal-Mernstack/assement/actions) — previous pass and latest verification runs.

- [SECURITY.md](SECURITY.md) — actual audit findings and patch decisions; latest CI gate must pass.
