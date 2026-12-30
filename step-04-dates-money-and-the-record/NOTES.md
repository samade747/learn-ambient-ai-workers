# Step 04

Route: On my own
Workers: https://ambient-step-04-worker.aiagentixz.workers.dev, https://ambient-step-04-sources.aiagentixz.workers.dev
Resources: Neon ambient-step-04, isolated Worker credentials
Models: Workers AI Llama and CPU Qwen

## Decisions

| Author | Decision | Alternatives and reasoning |
|---|---|---|
| Codex, provisional | Withhold options for a stale or missing bank feed. Withhold deferred options without forecast. Ask Nadia to reconcile mismatched amounts before proceeding. | A warning on an unchecked option risks approval against yesterday's cash. Blocking a fully funded payment solely for a missing forecast needlessly hides a safe choice. |

Challenge for review: a recent timestamp on an old balance could still disguise a missing debit. Require a balance snapshot with its own as-of time. Never treat forecast money as received.

Learner defence video and personal reflection pending.

## Defence guide

Demonstrate the 08:00 draft, the saved revision after 08:15, and the two rejected choices at 08:30. Explain why a supplier's request does not change the approved payment date. Show the transaction-local tenant scope and a rejected cross-tenant write.

The reference run names the invoice but gives no separate amount. Match its invoice token and due date and reject a conflicting amount if present. The balance snapshot may be at most 60 minutes old for a new decision. A restart restores the pending draft without recomputing it. This exercise uses Pakistan time and weekend adjustment, without a holiday calendar.
