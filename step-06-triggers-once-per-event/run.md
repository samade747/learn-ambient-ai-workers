# Step 06 • Queue delivery and recovery

Cloudflare Worker 56845799-83f9-4840-b13c-0f73aec088a3, sources 1da4d33b-26b7-4e13-825c-3a82e069584f, Neon branch ambient-step-06. The source sends a signed, timestamped synthetic timeline in one queue message. The simulation processes a day in a batch. No recurring production cron or real supplier messages are enabled.

![Deduplication trace](trace.png)

| Test | Result per provider |
|---|---|
| Single day | 59 public rows plus schedule tick. One repeated Message-ID. 49 routine events recorded without escalation. |
| Double day | 118 rows plus tick. 60 duplicate keys. Same brief, task, two revisions and alerts, with two successful requests. |
| Replay of the original stream | All 119 keys blocked. Zero model calls. |
| 07:00–09:00 outage | One catch-up each for brief and bills. Only the latest financial position is offered. |
| Approval reply | The same task resumes from storage on a cold instance. No payment. |

The product comparison checks the financial fields, action sets, citations and private delivery. Request identifiers and model ordering can differ. See benchmarks/step06.json, evals/results/model-receipts06.json and NOTES.md. A successful external inference followed by a crash before commit can incur a second call after lease expiry. The transaction protects the committed effects.

## Reproduce

Use Node 24. Run npm ci in this directory, sources and cpu. Run npm run typecheck, npm test, npm run evals, npm run regression, node evals/step06.mjs and npm run build. The inherited Step 04 and Step 05 reports document the baseline.

On a new Step 05 clone apply migrations/0009_triggers.sql once. Deploy sources and main with the same private REPLAY_KEY and tenant keys. The consumer for ambient-step-06-timeline uses batch size 1, concurrency 1, four retries, 125 seconds between attempts and ambient-step-06-dlq. The lease lasts 120 seconds on the injected worker clock. Deploy the CPU bridge and start the private runner with a valid scoped Gateway credential for fresh Qwen calls.

Use authenticated GET /inbox?stream=workers-ai-day or cpu-day. With the private test environment, node scripts/trigger-live.mjs day cpu sends one day. Repeat with day cpu 2, double cpu 2, outage cpu 2, idle cpu and reply cpu. Replace cpu with workers-ai for the other provider. Existing keys remain done on subsequent runs. Use scripts/leases.mjs with the restricted Worker database role to exercise lease expiry, stale completion, an injected inbox failure and cross-tenant reads. scripts/check-queue06.mjs checks the separate discovery queue path. The older direct Step 05 event and bill POST tests are superseded.
