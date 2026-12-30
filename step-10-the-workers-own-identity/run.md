# Audit deployment

Version `d3885cb6-c7ae-4cf5-9cc7-f9634793a930` on Neon branch ambient-step-10. Database readback and browser checks passed. Earlier deployment identifiers below are historical.

# Step 10 · Ledger Desk identity

Open [the private desk](https://ambient-step-10-worker.aiagentixz.workers.dev/desk) with a Step 10 owner key. [Sunrise](verification/sunrise.png) and [Crescent](verification/crescent.png) show the deployed inbox. The dashboard queries Neon for Karachi's current day and labels earlier records when today is empty.

This is a separate identity service. It bundles local copies of Step 09's frozen source data, access check, brief, payroll verifier, interruption rules, confirmed exclusion and live classifier and ranking adapters. Step 09 remains deployed. The reference replay uses synthetic Sunrise data only. Each company has its own mail queue identity and activity view.

## Reproduce

1. Use Node 24 and install dependencies with `npm ci` here.
2. Run `npm test`, `npm run build` and `node scripts/verify.mjs`. The last command verifies saved live data without making paid calls. See [per-task ledger](benchmarks/identity.json).
3. For a fresh environment apply schema.sql to an isolated ambient-step-10 branch. Create ambient-step-10-mail and deploy the built module with `npm run deploy -- --secrets-file /private/worker.env`. Supply DATABASE_URL, AI_ACCOUNT, SUNRISE_KEY, CRESCENT_KEY, SUNRISE_CPU_TOKEN and CRESCENT_CPU_TOKEN as Worker secrets. The managed AI binding needs no model key. CPU uses separate short-lived tokens for the Step 09 gateway and its external Qwen runner. Start that runner and renew expired tokens before new CPU inference.
4. Run `node --env-file=/private/worker.env scripts/live.mjs mail unique-id`. For each provider, run the script from a clean evidence directory containing an empty verification folder, passing cpu or workers-ai and a fresh lowercase batch prefix. The script skips existing files. Run sequentially. Concurrent changes can cause an optimistic lock conflict. Use scripts/browser.py with Chromium and Playwright to check both principals.

## Limits and accounting

Task $0.00025, duty per day $0.002, company per month $0.01. The database administrator provisions these on behalf of the owner. No public API edits limits. Each bounded fixture call reserves $0.0001 before inference. One dollar is a billion ledger units. Actual token cost replaces the hold. Eight calls also stop a free CPU loop. A failed or interrupted call conservatively keeps its hold. Check receipts before releasing holds. The initial integration left six unresolved holds totalling $0.0006, separate from the successful replay figures. Five were CPU transport failures and one was a competing update. Do not treat those holds as billed spend.

## Mail boundary

The deployed service has no sending binding. The authenticated mail simulator and Email Routing handler share the same queue path. Only the envelope recipient determines the tenant. The queue gets a hash of the message ID and a review flag. No supplier message can authorise a payment. Sandbox alerts are recorded atomically with the revision. External transport is tested with a stand-in only.

Real mail requires a controlled domain, verified bakery contacts, Email Routing rules and a restricted VERIFIED_MAIL binding. Replace the principal addresses in Neon and configure SUNRISE_ADDRESS, CRESCENT_ADDRESS, SUNRISE_RECIPIENT and CRESCENT_RECIPIENT to match. The owner-only dispatch adapter accepts a recorded task ID and revision. It saves intent before sending to prevent duplicate attempts. A crash after intent requires manual reconciliation. No message was delivered outside the sandbox.
