# Financial fact-check report

## Scope and independent reference

On 2026-12-02, an independent Python SciPy calculation was executed using scipy.stats.norm.cdf/pdf and scipy.optimize.brentq, not the TypeScript engine or its CDF approximation. Inputs: synthetic sample NIFTY spot 24,000; snapshot 2026-12-01 10:00 IST; expiry 2026-12-29 15:30 IST; ACT/365 T = 0.07734018264840183; rate 0.065, no dividends; long 24,000 CE premium 320, short 24,100 CE premium 255; 75 units each.

| Metric | Independent reference | Allowed absolute difference |
|---|---:|---:|
| Long call IV (decimal) | 0.09613329158607832 | 0.000002 |
| Short call IV (decimal) | 0.09184126928137014 | 0.000002 |
| Net delta | 4.5859264453 | 0.001 |
| Net gamma | -0.003062084846 | 0.00001 |
| Net theta/day | -27.442005889 | 0.02 |
| Net vega/point | -37.909747229 | 0.02 |

The reference values are recorded in api/src/benchmark.spec.ts with explicit tolerances for CDF approximation and floating point error. The test checks the actual TypeScript outputs; see the current CI results before asserting a match.

Independent hand check: buy 24000 CE at 150; sell 24200 CE at 70; 75 units. Debit 6000; max profit 9000; max loss 6000; break-even 24080. For the uploaded sample spread, debit 4875, max profit 2625 and break-even 24065. Both are tested.

## Reproduce reference

```python
from scipy.stats import norm
from scipy.optimize import brentq
from math import log, sqrt, exp
from datetime import datetime
s, r = 24000, .065
t = (datetime.fromisoformat('2026-12-29T15:30:00+05:30') - datetime.fromisoformat('2026-12-01T10:00:00+05:30')).total_seconds() / 31536000
for k, premium in [(24000, 320), (24100, 255)]:
    def bs(v):
        a = (log(s/k)+(r+v*v/2)*t)/(v*sqrt(t))
        b = a-v*sqrt(t)
        return s*norm.cdf(a)-k*exp(-r*t)*norm.cdf(b)
    v = brentq(lambda v: bs(v)-premium, 1e-6, 3)
    a = (log(s/k)+(r+v*v/2)*t)/(v*sqrt(t))
    b = a-v*sqrt(t)
    print(k, v, norm.cdf(a), norm.pdf(a)/(s*v*sqrt(t)),
          (-s*norm.pdf(a)*v/(2*sqrt(t))-r*k*exp(-r*t)*norm.cdf(b))/365,
          s*norm.pdf(a)*sqrt(t)/100)
```

## Sources and limitations

- [NSE option chain](https://www.nseindia.com/option-chain): reference for real market snapshots, not the source of this synthetic CSV.
- [OIC technical information](https://www.optionseducation.org/referencelibrary/faq/technical-information): reference for option pricing and Greek conventions.
- [SciPy brentq](https://docs.scipy.org/doc/scipy/reference/generated/scipy.optimize.brentq.html) and [normal distribution](https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.norm.html): independent numerical implementation.

No live exchange data or broker reconciliation was performed or required by the brief. Values are not market forecasts. Contract sizes and premiums are provided by the user; the application validates format and mathematical bounds, not exchange provenance. Model assumptions include fixed strike IV, no dividends, no fees and European exercise. The assignment specifically requires an undiscounted intrinsic-value floor, which is stricter than the European put lower bound at positive rates.
