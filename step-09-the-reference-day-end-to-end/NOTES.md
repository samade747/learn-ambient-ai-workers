# Step 09 — Reference day

Route: On my own

Workers: https://ambient-step-09-worker.aiagentixz.workers.dev, https://ambient-step-09-sources.aiagentixz.workers.dev
Resources: Neon ambient-step-09, separate queue, OAuth KV and CPU bridge
Models: Workers AI Llama and independent CPU Qwen through Cloudflare AI Gateway

## Decisions

| Decision | Options | Who decided | Reason | Revisit |
|---|---|---|---|---|
| Retain only a supplier-specific exclusion of early payment for 30 days (design call) | Seven days or 30 days, versus storing general preferences indefinitely | Me | Cover one billing cycle. Preview the supplier, excluded option, expiry and role before explicit confirmation. Never change amounts, recipients, payroll, payment authority or deadlines. | Shorten if terms change more frequently. |

A permanent preference could hide a newly useful option. If the exclusion leaves no safe option the owner must review the case. No supplier email can authorize a preference.
Learner confirmed the 30-day exclusion before implementation. The original proposal is in 60e87be.

See [run](run.md) and [verification](VERIFICATION.md). The learner's route, hours, independent oracle cases, defence video and reflection remain unrecorded.
