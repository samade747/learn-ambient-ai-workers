# Step 03 · Two providers

Route: On my own
Workers: https://ambient-step-03-worker.aiagentixz.workers.dev, https://ambient-step-03-sources.aiagentixz.workers.dev
Resources: Neon ambient-step-03, isolated Worker credentials
Models: Workers AI Llama and CPU Qwen

Started from merged Step 02 commit 89f7ee5beae96290ffd20e7e7bf96748c8e8c79c. Local Workers use ambient-step-03 names and fresh sandbox credentials. The Neon branch ambient-step-03 is a child of ambient-step-02. Inherited table names are retained for migration compatibility. Step 03 is deployed under its own service names. See run.md for live evidence and remaining provider access. Earlier benchmark records are inherited regression evidence.

## Decisions

| Decision | Options | Who decided | Reason | Revisit |
| --- | --- | --- | --- | --- |
| Qualification by duty and exact model version | One replay per case or three independent runs per case with all required checks passing | Codex on the learner's explicit delegation | A single changed digit can make payroll unsafe. Require 20 or more cases per duty at k=3, exact amounts, dates, schema, tool arguments and refusal on missing evidence. | New model, prompt, tool contract or case version |

Score bill watching and the morning brief separately. Any failed check, timeout or missing run blocks that model for the affected duty. A different duty remains eligible only with its own complete passing evidence. No fallback to an unqualified route. Recorded tests validate the checker only. No production qualification follows from fixture replays. A perfect pass^3 on these fixtures does not prove future reliability.

## Scope

Use Workers AI and a self-hosted CPU provider for these trials. The CPU provider now uses Managed AI Gateway. The Worker validates the source after the model classifies the document. Live budget defaults to zero until approved. Verify catalog claims, versions and prices before live qualification. Keep provider keys out of the repository.

## Baseline verification

Both Workers built on Node 24. The baseline passed 58 tests with nine planned scenarios pending, plus 10 scorer checks. Run npm run qualification for the additional checker tests. The 40 synthetic cases exercise exact structured answers and missing evidence. The checker tests feed expected outputs and deliberately corrupt variants directly to the scorer. They establish no model performance. See run.md for the subsequent adapter, log and replay checks.
