# Part B — Review of AI-written position and P&L code

## What the code is trying to do

A fill is an executed purchase or sale. The function groups fills by contract, converts lots to units and keeps a signed open quantity, average entry cost and cumulative realised result. The second function values open quantities at the latest market price, subtracts trading charges and returns the day's result. It is meant to use average-cost accounting, not FIFO. Correct inputs, contract identity, order sequence and fee rules matter even when the numbers look believable.

## Ranked defects

Source references use the exact expressions in the PDF (pages 5–6) and line numbers from the [numbered transcription](02-Part-B-Code-Review/ORIGINAL_NUMBERED.md). The original PDF does not number its source lines. The risk ordering is my judgement; actual impact varies by turnover, price moves and broker-feed contracts.

| Rank | Source expression | Why wrong | Trader-visible impact |
|---|---|---|---|
| 1 (L26) | pos.realised += (f.price - pos.avgPrice) * closing | Closing a short earns entry minus exit, not exit minus entry. Multiply by the existing position sign. | Losses can look profitable and encourage further risk. |
| 2 (L21) | pos.avgPrice = (pos.avgPrice + f.price) / 2 | On a fresh position the average starts at zero, so the initial cost is halved. | Open position P&L is immediately false. |
| 3 (L21) | same average expression | Adding positions requires weighting by absolute units. A simple mean ignores unequal quantities. | Cost basis and realised P&L drift as trades accumulate. |
| 4 (L27) | pos.qty += signed in reducing branch | A reversal closes all old quantity and opens excess at the new fill price. Current code retains old average. | Open opposite position has a wrong cost basis. |
| 5 (L10) | const LOT_SIZE = 75 | Lot size belongs to the contract and date; NIFTY and BANKNIFTY need not have equal size. | Exposure, P&L and charges scale incorrectly. |
| 6 (L43) | const turnover = f.price * f.lots | Premium turnover is price × units, not lots. | STT is understated by the lot-size factor. |
| 7 (L45) | charges += turnover * STT_RATE | Under the assumed illustrative sell-side premium STT model, purchase fills should not be taxed identically. Other exercise/expiry rules are separate. | Incorrect fees and net P&L. |
| 8 (L15) | for (const f of fills) | Average-cost matching must follow execution order; feed ordering is not guaranteed by this code. | Reversal or closing can match the wrong entry. |
| 9 (L40) | ltp[p.symbol] - p.avgPrice | A missing/non-finite mark yields NaN, even for a closed quantity of zero. Skip closed positions; mark others unavailable. | Invalid or missing total, possibly rendered as zero. |
| 10 (L15) | fills loop without checking id | Duplicate broker fill IDs should be idempotent, or conflicting duplicates rejected. | Double-counted exposure, realised result and fees. |
| 11 (L44) | charges += BROKERAGE_PER_ORDER | A fill is not necessarily an order. Partial executions of one order may incur one brokerage charge under this model. | Overcharged brokerage. Requires order ID, absent from provided type. |
| 12 (L49) | Math.round on each result | Integer rounding discards paise; independently rounded components can disagree with total. | Reconciliation mismatch. |

Additional limitations: the function needs validated positive quantities/prices, an unambiguous contract identifier, opening inventory for carried positions and a complete explicitly dated charge schedule for actual broker reconciliation. These are requirements gaps rather than all guaranteed bugs in the simplified exercise.

## Why rank the short closing sign first?

A trader who closes a losing short can be shown a profit, defeating the purpose of risk monitoring. Isolate the sign fault: with a correct entry of 100, buy back at 50, 75 units, correct profit is (100−50)×75 = 3,750; the wrong expression yields −3,750. In the original combined code, entry average is incorrectly 50, so this particular example returns zero realised P&L. The regression test checks both a winning and losing short on the corrected implementation and would fail against the original.

## Regression test

See [positions.spec.ts](02-Part-B-Code-Review/positions.spec.ts). The test sells at 100 and buys back at 50 (then repeats with 150). Correct realised outcomes are +3,750 and −3,750 respectively, independent of fees. Also test unequal weighted entries and reversal.

## Fix strategy

See [positions.ts](02-Part-B-Code-Review/positions.ts), a standalone reference implementation using average cost, contract metadata, stable input order for timestamp ties, duplicate detection and per-order illustrative brokerage. Flat positions reset cost basis. A reversal opens the residual at the new premium. Net P&L is calculated before formatting. The example excludes expiry/exercise charges and other real-world taxes, so it is not an actual broker statement calculator.

## AI involvement

ChatGPT helped identify and draft these findings. It initially gave a sign-isolation example without the original function's combined average-cost output; the corrected example above explicitly separates the faults. I cannot claim it found every possible issue, and no live broker reconciliation was performed. Candidate should independently trace the code and run the regression tests before submission.
