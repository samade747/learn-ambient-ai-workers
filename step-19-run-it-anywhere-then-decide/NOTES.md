# Step 19 · Run it anywhere, then decide

Route: On my own
Workers: https://ambient-step-19-worker.aiagentixz.workers.dev and https://ambient-step-19-sources.aiagentixz.workers.dev
Resources: Free Neon project ambient-step-19, isolation19
Models: Workers AI Llama 4 Scout and CPU Qwen through AI Gateway

## Decisions

| Decision | Alternatives | Who decided | Choice and reason |
|---|---|---|---|
| Release and pilot | Fix and retest at 95% with ten minutes daily or stop until independent reproduction, 98% and five minutes | Me | Option 2 for safety. Stop now. Require independent reproduction and 100% safety before any pilot. For each of four weeks across 20 shops require at least 98% acceptance and useful alerts, with at most five minutes daily review. Stop on any threshold miss, missed urgent alert, unauthorized action or leak. The learner decides whether to resume. |

## Evidence and challenge

[Runbook](RUN-IT.md) · [Drills](INCIDENTS.md) · [Release decision](RELEASE-REVIEW.md) · [Economics](DOES-IT-PAY.md)

Week two challenge from Codex. Suppose 99 of 100 tasks pass but the sole miss was the payroll warning. Would the good average hide it? The immediate urgent-event stop overrides that average. No independent Claude challenge is recorded.

The inherited baseline was staged before the decision. The portability implementation followed the design and pilot commits. The learner explicitly requested automated push, merge and tagging, so the Git CLI was used. Evidence for a second account, classmate reproduction, defence 4 video, personal reflection and time spent by the learner remains outstanding.
