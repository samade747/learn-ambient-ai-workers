# Step 15 · Cloudflare Free verification

2 January 2027 UTC · [Deployed source](https://github.com/samade747/learn-ambient-ai-workers/commit/121ea3760f5cf09e7179869365ef72343f2bee18) · Worker `ambient-step-15-worker`

Cloudflare version `85daa84a-4408-480f-ad73-65c68464bc1a`

## Close safety checks

Both paths passed the [live close script](../../scripts/live-close.mjs) on synthetic records. The Worker returned the same held state on repeat preparation and review. The stored `at` field records when that state was created and can predate this deployment.

| Route | Response | Sandbox starts | Download |
|---|---|---:|---|
| Workers AI | [Held](workers-ai-unavailable.json) | 0 | 409 |
| CPU | [Held](cpu-unavailable.json) | 0 | 409 |

The other tenant received 403. A quiet request started no sandbox. The balance tool returned PKR 150,000. The close checks measure safe behavior when the sandbox is unavailable. They do not require model inference.

Containers and R2 were unavailable. No workbook was released. Hosted isolation, restart, idle shutdown, actual charges and seven-day deletion still need separate verification.
