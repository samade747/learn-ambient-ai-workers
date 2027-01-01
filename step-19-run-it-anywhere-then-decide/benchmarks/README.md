# Step 19 · Reproduction and shop economics

[Workload](workload.md) · [Cost per accepted task](costs.md) · [Contribution](contribution.md) · [Owner effort](product/effort.json)

The following Step 17 measurements are historical inputs. Review-inclusive projections above use explicit assumptions.

# Ledger Desk · 1 January 2027

[Step 19 reproduction](product/reproduction.json) · [Live model receipts](models/reproduction.json) · [Protocol](product/PROTOCOL.md) · [Raw run index](product/2027-01-01-matched.md) · [Model receipts](models/matched.json) · [Scorecard](scorecard.md) · [Review gaps](product/review.json)

## Identical files

| System | Batch | Acceptance | Precision | Recall | Model nanoUSD / accepted | Evidence |
|---|---|---|---|---|---|---|
| workers-ai | match17 | 0/21 | undefined | 0/6 | undefined | [Measured](product/results.json) |
| workers-ai | match17b | 21/21 | 6/6 | 6/6 | 15687 | [Measured](product/results.json) |
| cpu | match17 | 0/21 | undefined | 0/6 | undefined | [Measured](product/results.json) |
| cpu | match17b | 21/21 | 6/6 | 6/6 | 0 | [Measured](product/results.json) |
| Claude Duet | | | | | | [Unavailable](product/gaps.json) |
| OpenAI Dots | | | | | | [Unavailable](product/gaps.json) |

## Normal synthetic integration

| System | Batch | Acceptance | Precision | Recall | Model nanoUSD / accepted | Evidence |
|---|---|---|---|---|---|---|
| workers-ai | match17 | 0/21 | undefined | 0/6 | undefined | [Measured](product/results.json) |
| workers-ai | match17b | 21/21 | 6/6 | 6/6 | 15687 | [Measured](product/results.json) |
| cpu | match17 | 0/21 | undefined | 0/6 | undefined | [Measured](product/results.json) |
| cpu | match17b | 21/21 | 6/6 | 6/6 | 0 | [Measured](product/results.json) |
| Claude Duet | | | | | | [Unavailable](product/gaps.json) |
| OpenAI Dots | | | | | | [Unavailable](product/gaps.json) |

[Scripted silence baseline](product/silent.json) · local simulation only. 24 of 42 scenarios passed. It misses both material alerts and never acknowledges the hostile batch. No comparative vendor score is available.

## Interpretation

The first deployment failed all 84 attempts before model dispatch. File field order and source transport were corrected without changing the frozen inputs. Across both deployments 84 of 168 attempts passed. Do not pool provider runs as independent customer systems. Model cost covers token estimates only. Missed attempts remain in the denominator. No timed owner review, complete runtime cost or external match was available.

The corrected worker produced two alerts, preserved payroll and withheld actions. Quiet days were evaluated for interruptions only. It required a synthetic source adapter. It has no native phone client or personal desktop access. These are coverage gaps. Better, equal or worse than either reference product? **Not enough evidence**. Repeat with verified equivalent accounts, private raw links and timed blind review.

[Meet-or-beat scorecard](scorecard.md)
