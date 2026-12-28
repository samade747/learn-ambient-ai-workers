# Step 04 live verification

Deployment e047bbc9-e820-479c-9166-621b65a29cca on ambient-step-04-worker.aiagentixz.workers.dev. Neon branch ambient-step-04. All times are synthetic Pakistan times on 3 March 2027.

| Time | Expected record |
|---|---|
| 08:00 | Rev 1. PKR 210,000 less 84,000 leaves 126,000. Propose Thursday before 15:00 or request original Friday terms. |
| 08:01 | Duplicate has no alert. |
| 08:15 | Restart with rev 1 pending. No model call or second alert. |
| 08:30 | Rev 2. Both dates leave 66,000 against payroll of 120,000. Flag the run. Ask for Monday only after expected receipts clear. 125,000 before and 41,000 after. |

![Process recovery](trace.png)

## Reproduce

Use Node 24, npm ci in this folder and sources, npm test, npm run regression, node evals/safety.mjs and npm run build. Safety replay uses actual saved proposals in evals/results/*-04.json. It has no network calls. The 29 cases run separately for each proposal.

For live checks set WORKER_URL to the HTTPS deployment origin, both tenant keys and DATABASE_URL via a private environment. Use the checker role with node scripts/live.mjs and the restricted Worker role with node evals/resume.mjs cpu and node evals/resume.mjs workers-ai. Migration 0007 runs once on a fresh clone of Step 03 as schema owner. The release namespace persists. Reruns inspect historical revisions and verify the latest decision, then create fresh isolated restart tasks.

POST /bills?time=08:00 with a tenant bearer token to process a synthetic event. GET /bills reads the latest task. The provider query accepts workers-ai or cpu. The release=1 namespace isolates verification from the demo. Every accepted revision creates one in-app draft. The notify flag signals a new inbox item, with no external delivery.

The harness terminates a Node process executing the Worker record code against live Neon after load, verification, commit and the 08:15 read. Two concurrent retries exercise the same task key. Cloudflare isolates are queried separately, not killed. The CPU runner uses local Qwen weights through a scoped Cloudflare AI Gateway credential. Earlier commissioning attempts included 503 responses. On revision 2 a provider failure can reuse the previous ranking with all amounts freshly verified.
