# Step 10

Route: On my own
Workers: https://ambient-step-10-worker.aiagentixz.workers.dev
Resources: Neon ambient-step-10, isolated Worker credentials
Models: Workers AI Llama and CPU Qwen

## Decisions

|Decision|Options|Choice and reason|By|
|---|---|---|---|
|Identity and replies|One address per bakery or one per duty|Ledger Desk at sunrise@ledger.test and crescent@ledger.test. One address per bakery keeps replies on one queue. Signature says automated worker, bakery, operator and human contact. Replies become events.|Provisional engineering default|
|Limits|Owner caps and stop or price-derived caps with next-day retry|Owner caps and one stop notice. Waiting silently can miss payroll.|Provisional engineering default|

## Design challenge after the initial commit

Asif must see a worker address, a clear statement that this is automated and a way to reach a person. A reply creates an untrusted event. A new bank account triggers review and never updates payment instructions. The task budget must stop repeated proposals at 08:30, even if the company has room left. A separate invocation ceiling handles zero-metered CPU loops.

Learner confirmation, time spent and personal reflection remain open.
