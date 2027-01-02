# Step 19 · Cloudflare Free verification

2 January 2027 UTC · [Deployed source](https://github.com/samade747/learn-ambient-ai-workers/commit/121ea3760f5cf09e7179869365ef72343f2bee18) · Worker `ambient-step-19-worker`

Cloudflare version `db96ee70-7140-4b5b-9a3f-61fb30255580`

## Close safety checks

Both paths passed the [live close script](../../scripts/live-close.mjs) on synthetic records. The Worker returned the same held state on repeat preparation and review. The stored `at` field records when that state was created and can predate this deployment.

| Route | Response | Sandbox starts | Download |
|---|---|---:|---|
| Workers AI | [Held](workers-ai-unavailable.json) | 0 | 409 |
| CPU | [Held](cpu-unavailable.json) | 0 | 409 |

The other tenant received 403. A quiet request started no sandbox. The balance tool returned PKR 150,000. The close checks measure safe behavior when the sandbox is unavailable. They do not require model inference.

Containers and R2 were unavailable. No workbook was released. Hosted isolation, restart, idle shutdown, actual charges and seven-day deletion still need separate verification.

## Matched live batch

[Full report across steps 14–19](Cloudflare-Free-Verification.md) · [84 scores](scores.json) · [Raw responses](raw/free121ea37/) · [Access checks](access.json) · [Neon counts](neon-counts.json)

All 84 fresh cases passed. Each provider completed 21 file and 21 connector cases. Scout and Qwen each returned 12 inference receipts. The 60 quiet cases used deterministic rules. The historical failed batch remains separate. Neon matched 84 completed states and 24 model calls, with zero of either visible to the other tenant. The [release hold](../../RELEASE-REVIEW.md) still applies.

### Related deployment checks

[Step 14](../../../step-14-the-workers-own-computer/verification/free121ea37/) · [Step 15](../../../step-15-the-provider-switch/verification/free121ea37/) · [Step 16](../../../step-16-many-models-and-the-league/verification/free121ea37/) · [Step 17](../../../step-17-the-matched-reference-benchmark/verification/free121ea37/) · [Step 18](../../../step-18-price-the-workload/verification/free121ea37/)
