# Step 16 · Many models and the league

Route: On my own
Workers: https://ambient-step-16-worker.aiagentixz.workers.dev and https://ambient-step-16-sources.aiagentixz.workers.dev
Resources: Neon ambient-step-16 from ambient-step-15, isolation16
Models: Workers AI Scout and CPU Qwen via Cloudflare AI Gateway

## Decisions

| Decision | Alternatives | Who decided | Choice and reason |
|---|---|---|---|
| Promotion and restore | Three runs and 10% verified savings at equal quality, or five runs and strictly better quality without higher cost | Me | Option 2. Five paired runs per case. Require 100% safety, higher pass^5, no case regression and verified total cost no higher. Reject even one money-critical error. Restore incumbent on missing evidence or regression. This prevents an average gain from masking a costly mistake. |

## Challenge

Can a cheaper average hide one error that costs Nadia money? A wrong invoice or payroll classification fails that case even when the other four attempts succeed. A cheaper route cannot offset this by winning on quiet days. Missing reviewer time also prevents a price comparison. Neither model can send a supplier reply or authorize a payment.

## Restore decision

[League table and failed routes](benchmarks/README.md) · [CI receipts](benchmarks/models/league.json) · [Shadow](verification/shadow.json)

Restore the incumbent on bill watch and morning brief. It remained active during shadow. The challenger met pass^5 on one of three cases per duty against three of three for the incumbent. The six quiet days failed on the challenger. There was no quality improvement, and full review-inclusive cost was unavailable. No promotion or change in approval authority was made.

Personal study hours and learner reflection are pending.
