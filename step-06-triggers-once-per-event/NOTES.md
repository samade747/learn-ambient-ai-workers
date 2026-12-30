# Step 06

Route: On my own
Workers: https://ambient-step-06-worker.aiagentixz.workers.dev, https://ambient-step-06-sources.aiagentixz.workers.dev
Resources: Neon ambient-step-06, isolated Worker credentials
Models: Workers AI Llama and CPU Qwen

## Decisions

| Author | Alternatives | Decision |
|---|---|---|
| Codex, provisional | Poll all duties or mix local schedules and events. Deduplicate on amount or on source identity. | Schedule the weekday brief. Bills and missing evidence react to changes. Close uses reminders and replies. Key mail by Message-ID, bank by row, document by supplier, invoice and revision, calendar by occurrence. Tenant and scenario partition every key. Key actions independently so forwarded invoices do not create another draft. |

Challenge for review — A sender can reuse a Message-ID for a correction. That requires a new upstream revision. Two forwarding addresses can give one invoice two message IDs. The action key must still converge. Distinct bank rows of equal value must survive.

Learner reflection pending.

## Idle measurement

One Sunrise tenant, 1–7 March 2027, repeated independently with Qwen and Workers AI. Each live queue envelope held seven simulated ticks. The consumer recorded seven claims, five weekday checks, no draft, no model request and no alert. Measured inference cost per tenant-day was USD 0 on each path. One batched replay used one enqueue, one consumer delivery and one acknowledgement over seven days. This excludes observation requests. The batch does not estimate production daily traffic. Cloudflare compute and Neon storage and compute were not separately metered by tenant, so a total dollar cost cannot be inferred.

Both live reply receipts record cold=true and resumed=true. The alarm-backed object persisted its original instance ID and compared it on reply. A separate Pi test advanced a pending approval by 24 simulated hours, then answered it. The harness passes onWake through instrument. No stays-in-memory warning appeared in the test logs. The live cold-start check took minutes, not a real 24-hour wait.
