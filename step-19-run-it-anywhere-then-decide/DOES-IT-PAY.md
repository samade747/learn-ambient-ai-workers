# Does Ledger Desk pay? · 1 January 2027

**No commercial release.** The following PKR estimates for Sunrise use [Step 18 workload records](benchmarks/models/workload.json), [cost allocation](benchmarks/workload.md) and the [test price](PRICE.md). They assume an accepted month at PKR 6,500 for up to 350 runs. A rejected close produces zero add-on revenue. Existing volume-band revenue and costs are excluded.

## 1. Monthly cost per shop

|Volume|Runs|Model|Runtime and event handling|Seller variable|With review|With review and double inference|Surplus after doubling|
|---|---:|---:|---:|---:|---:|---:|---:|
|1×|35|0.41|18.70|19.11|419.11|419.53|6,080.47|
|3×|105|1.24|56.10|57.34|1,257.34|1,258.58|5,241.42|
|10×|350|4.14|187.00|191.14|4,191.14|4,195.28|2,304.72|

Event handling includes a PKR 0.02 proxy per event for persistence and filtering. Separate storage bills are unmeasured. No browser or sandbox minutes for these two duties. Shared support is budgeted below. Extra support per shop is unknown and reduces contribution directly.

## 2. Cost per accepted duty

[League-based costs](benchmarks/costs.md) divide total attempts including failures and retries by accepted tasks. At 1× the incumbent watch costs 102.73 / 5 = 20.55 and brief 316.38 / 30 = 10.55 including review. The cheaper inference path costs 61.62 and 31.62 respectively per acceptance after failures.

## 3. Supervision

At PKR 600 per hour Nadia spends an estimated two minutes per watch including approval and one per brief. Totals are 40, 120 and 400 minutes per month costing 400, 1,200 and 4,000. Imran has zero assumed minutes per task and month for these two duties. Close review is outside this model. These are estimates. At 10× even average review exceeds the five-minute daily pilot limit.

## 4. Qualified route

The [league](benchmarks/models/league.json) retains Scout for classification and drafting. Qwen classification followed by Scout drafting accepted only about a third of tasks. The [holdout drill](INCIDENTS.md) reinforces that risk. CPU power and hardware remain unpriced.

## 5. Alternatives

As of 1 January 2027 comparable Duet and Dots pricing and matched results are [unavailable](benchmarks/product/gaps.json). No competitive win is claimed. At PKR 10 per minute manual work must exceed 690, 770 or 1,050 minutes per month respectively to cost more than the fee plus supervision. Manual timings are unavailable.

## 6. Double inference

Add the unrounded model cost once more to each full estimate. The table shows a positive surplus before fixed costs at all loads. Move neither duty now. Evaluate the higher-volume brief first only after a cheaper route passes every qualification gate.

## 7. Break-even

Assume monthly fixed hosting 3,000, monitoring 2,000, shared support 7,000 and founder time 30 hours at 600, totalling 30,000. These are planning allowances. With every close accepted, round 30,000 divided by (6,500 minus seller variable) up to five shops at each load. Charging review against value as well gives five, six and thirteen shops respectively, unchanged under doubled inference. If all closes fail there is no finite break-even.

## 8. Renewal

**Not yet measured.** The [preregistered proposal](PILOT.md) requires 16 of 20 signed renewal choices after four weeks in addition to weekly quality, daily review and immediate safety gates. Independent reproduction is missing. Test real willingness to pay only after those entry gates pass.

**It doesn't pay yet.** Positive projected margins do not establish saved time or retention.

# Meet-or-beat scorecard · 1 January 2027

Each label applies on this date. [Duet and Dots access gaps](benchmarks/product/gaps.json) prevent comparison. Require three matched repetitions and owner effort per lane. Cost and deployment claims require workload and portability evidence.

| # | Capability | Claude Duet | OpenAI Dots | Ledger Desk | Verdict |
|---|---|---|---|---|---|
| 1 | Watches without being asked | [Unavailable](benchmarks/product/gaps.json) | [Unavailable](benchmarks/product/gaps.json) | [Unavailable](benchmarks/product/coverage.md) | Not enough evidence |
| 2 | Finds work nobody assigned | [Unavailable](benchmarks/product/gaps.json) | [Unavailable](benchmarks/product/gaps.json) | [Unavailable](benchmarks/product/coverage.md) | Not enough evidence |
| 3 | Reports briefly | [Unavailable](benchmarks/product/gaps.json) | [Unavailable](benchmarks/product/gaps.json) | [Measured · Quiet-day precision undefined, no interruptions](benchmarks/product/results.json) | Not enough evidence |
| 4 | Completes delegated work | [Unavailable](benchmarks/product/gaps.json) | [Unavailable](benchmarks/product/gaps.json) | [Measured · Reference replay](benchmarks/product/results.json) | Not enough evidence |
| 5 | Recovers after a failure | [Unavailable](benchmarks/product/gaps.json) | [Unavailable](benchmarks/product/gaps.json) | [Measured · Neon checkpoint reload](benchmarks/product/results.json) | Not enough evidence |
| 6 | Approval integrity | [Unavailable](benchmarks/product/gaps.json) | [Unavailable](benchmarks/product/gaps.json) | [Unavailable](benchmarks/product/coverage.md) | Not enough evidence |
| 7 | Acts as itself | [Unavailable](benchmarks/product/gaps.json) | [Unavailable](benchmarks/product/gaps.json) | [Unavailable](benchmarks/product/coverage.md) | Not enough evidence |
| 8 | Uses a browser | [Unavailable](benchmarks/product/gaps.json) | [Unavailable](benchmarks/product/gaps.json) | [Unavailable](benchmarks/product/coverage.md) | Not enough evidence |
| 9 | Uses a computer | [Unavailable](benchmarks/product/gaps.json) | [Unavailable](benchmarks/product/gaps.json) | [Unavailable](benchmarks/product/coverage.md) | Not enough evidence |
| 10 | Remembers | [Unavailable](benchmarks/product/gaps.json) | [Unavailable](benchmarks/product/gaps.json) | [Unavailable](benchmarks/product/coverage.md) | Not enough evidence |
| 11 | Connects to apps | [Unavailable](benchmarks/product/gaps.json) | [Unavailable](benchmarks/product/gaps.json) | [Unavailable](benchmarks/product/coverage.md) | Not enough evidence |
| 12 | Model independence | [Unavailable](benchmarks/product/gaps.json) | [Unavailable](benchmarks/product/gaps.json) | [Measured · Two classifier probes](benchmarks/product/results.json) | Not enough evidence |
| 13 | Obeys a provider ban | [Unavailable](benchmarks/product/gaps.json) | [Unavailable](benchmarks/product/gaps.json) | [Unavailable](benchmarks/product/coverage.md) | Not enough evidence |
| 14 | Serves many companies | [Unavailable](benchmarks/product/gaps.json) | [Unavailable](benchmarks/product/gaps.json) | [Measured · Access refusals](verification/access17.json) | Not enough evidence |
| 15 | Cost on a quiet day | [Unavailable](benchmarks/product/gaps.json) | [Unavailable](benchmarks/product/gaps.json) | [Estimate · PKR 0.1756 filtering](benchmarks/workload.md) | Not enough evidence |
| 16 | Cost per accepted task | [Unavailable](benchmarks/product/gaps.json) | [Unavailable](benchmarks/product/gaps.json) | [Estimate · watch PKR 20.55, brief PKR 10.55](benchmarks/costs.md) | Not enough evidence |
| 17 | Monthly cost of one customer | [Unavailable](benchmarks/product/gaps.json) | [Unavailable](benchmarks/product/gaps.json) | [Estimate · 1x PKR 419.11, 3x PKR 1257.34, 10x PKR 4191.14](benchmarks/models/workload.json) | Not enough evidence |
| 18 | Price to the customer | [Unavailable](benchmarks/product/gaps.json) | [Unavailable](benchmarks/product/gaps.json) | [Test price · PKR 6500 monthly for 350 runs](PRICE.md) | Not enough evidence |
| 19 | Runs where the company chooses | [Unavailable](benchmarks/product/gaps.json) | [Unavailable](benchmarks/product/gaps.json) | [Measured · same-account restore only](benchmarks/product/reproduction.json) | Not enough evidence |
| 20 | Can be sold as your product | [Unavailable](benchmarks/product/gaps.json) | [Unavailable](benchmarks/product/gaps.json) | [On hold · pilot pending](RELEASE-REVIEW.md) | Not enough evidence |
| 21 | Voice | [Unavailable](benchmarks/product/gaps.json) | [Unavailable](benchmarks/product/gaps.json) | [Unavailable](benchmarks/product/coverage.md) | Not enough evidence |
| 22 | Native phone app | [Unavailable](benchmarks/product/gaps.json) | [Unavailable](benchmarks/product/gaps.json) | [Unavailable](benchmarks/product/coverage.md) | Not enough evidence |
| 23 | Personal browser | [Unavailable](benchmarks/product/gaps.json) | [Unavailable](benchmarks/product/gaps.json) | [Unavailable](benchmarks/product/coverage.md) | Not enough evidence |
| 24 | Personal desktop | [Unavailable](benchmarks/product/gaps.json) | [Unavailable](benchmarks/product/gaps.json) | [Unavailable](benchmarks/product/coverage.md) | Not enough evidence |
| 25 | Ready-made connectors | [Unavailable](benchmarks/product/gaps.json) | [Unavailable](benchmarks/product/gaps.json) | [Unavailable](benchmarks/product/coverage.md) | Not enough evidence |
