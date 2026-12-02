# OptionLens — Full Stack Developer Round 1

Three assessment parts, preserved in separate folders.

- [Part A — application and setup](01-Part-A-OptionLens/README.md)
- [Part B — code review](02-Part-B-Code-Review/REVIEW.md)
- [Part C — written answers](03-Part-C-Written-Answers/ANSWERS.md)
- [AI usage](AI_USAGE.md)

The original assignment PDF remains unchanged. For evaluator convenience, root REVIEW.md and ANSWERS.md contain the complete documents.

## Local startup (Docker Compose v2.20+)

```sh
docker compose up --build
```

Open http://localhost:3000. Demo: demo@optionlens.example / demo-optionlens-2026 (local only). Click Load sample and Upload snapshot, select a preset and Analyze.

## How the engine works

Buy one 24,000 call at 150 and sell one 24,200 call at 70, 75 units each. Net debit is (150−70)×75 = ₹6,000. Below 24,000 both calls expire worthless: loss ₹6,000. Above 24,200 the intrinsic spread is 200 per unit: maximum profit (200−80)×75 = ₹9,000. Between strikes the payoff rises linearly. Break-even is 24,000+80 = 24,080. These are illustrative premiums, not live quotes.

## Submission status

Source, sample CSV, tests and draft documentation committed. Initial CI: frontend build/lint, 11 API tests and Part B tests passed; API compilation failed on nullable Mongoose premium and was fixed. The workflow for commit ca4ca6e passed all four jobs, including 22 unit/regression tests and the full Docker smoke test. New browser and independent pricing benchmarks require their own CI evidence. Live hosting URL, demo recording and candidate review of written answers remain outstanding. See Part A README for architecture, limitations and deployment steps.

## Verification and deployment

- [Independent financial reference report](FACT_CHECK_REPORT.md)
- [Public deployment runbook](DEPLOYMENT.md)
- [Actual CI history](https://github.com/Vishal-Mernstack/assement/actions)
