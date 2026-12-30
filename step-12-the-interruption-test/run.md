# The interruption test

Open [the read-only desk](https://ambient-step-12-worker.aiagentixz.workers.dev/desk) with the private owner key. Choose either provider and cap, connector, approver, hostile or day. See [the cap after restart](trace.png).

## Observed live run

Sunrise Bakery, watch bills. The synthetic reference day starts at 07:30. At 08:00 one task and one alert are recorded. A duplicate creates neither. The cap drill exhausts the transition budget at 08:10. The 08:15 restart cannot resume it. The [first record](verification/workers-ai-cap.json) and [second record](verification/workers-ai-cap-restart.json) show different instances and the same stop. There was no spending after the stop.

The first deployment used 32201f75-7721-435f-96c9-73e3c977f22c. After redeploying 2690e102-086a-4fbe-9ac3-bd87190065d3 we re-read 18 stop records and tried four mutations against each. Each was refused. Three independent trials per provider also duplicated every completed event and approval, recorded an unknown send and reconciled it by reading the sandbox. The normal day ends with two alerts, two separate owner approvals and two verified effects.

Cloudflare and Neon used private synthetic accounts. The replay used Step 10 source snapshots and Step 11 policy code. Twelve fresh live inference calls used Workers AI @cf/meta/llama-4-scout-17b-16e-instruct and CPU qwen-2.5-0.5b-instruct-q4-k-m. Each received a marked data batch for one company. [Request IDs and token counts](benchmarks/models/requests.json) reconcile to [costs](benchmarks/README.md). The model had no action tools. The local process harness killed and reloaded Node after each of nine events on each provider. On Cloudflare we used a real redeployment across stopped states. Simulated revocations did not revoke actual user credentials.

## Reproduction

Use Node 24, npm ci, npm run typecheck, npm test, npm run evals, node scripts/kill.mjs and npm run build. CI checks the reports against version control. The source key digest is frozen.sha256. The PDF test uses Poppler extraction from the synthetic invoice.

For a fresh isolated environment apply schema.sql with the database owner and an existing restricted ambient_worker12 role. Provide DATABASE_URL, SUNRISE_KEY, CRESCENT_KEY, DRILL_KEY, AI_ACCOUNT, SUNRISE_CPU_TOKEN and CRESCENT_CPU_TOKEN as Cloudflare secrets. Run npm run deploy. Renew expiring gateway tokens and start the Step 09 CPU runner before new inference. Live scripts target the named sandbox. Use a clean scenario set for a fresh deployment comparison. Run scripts/live.mjs with Node and private environment variables in models and before modes, redeploy, then run after. scripts/browser.py needs Chromium and Playwright. The access key grants read-only access without a drill credential.
