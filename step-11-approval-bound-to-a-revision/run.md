# Audit deployment

Version `b12ff860-28a2-44ca-9a83-c722de575888` on Neon branch ambient-step-11. Database readback and browser checks passed. Earlier deployment identifiers below are historical.

# Approving Metro Flour MF-2291

[Open the deployed review](https://ambient-step-11-worker.aiagentixz.workers.dev/desk) with the private Step 11 owner key. Both provider views now show verified receipts. Compare [before approval](verification/workers-ai-before.png) with [after approval](trace.png).

## What ran

The Cloudflare service reads the two completed Step 10 Neon reference-day revisions, finalai-day-MF-2291 and finalcpu-day-MF-2291. It bundles local copies of the Step 10 activity recorder. This is a continuation of the existing Workers AI and Qwen CPU runs. No new model inference is needed to make an authorization decision.

In Chromium the synthetic Nadia account approved the exact Monday 8 March 2027 request and then separately approved removing PKR 84,000 from Friday 5 March. Each provider has its own sandbox. Each contains one signed outbox entry and one removal. No real email, bank transaction or automatic rescheduling took place. [Neon records](verification/receipts.json) match the API. [Effort](benchmarks/approval.json) is measured in confirmations, two per day.

## Controls

Only an owner can authorize a listed bill action. No standing permissions. The canonical SHA-256 digest covers the exact payload, tenant, principal, duty, action, task, provider, scenario, revision, complete Step 10 source row and version. A five-minute approval uses database time. The source version covers the whole bakery ledger, so even an unrelated update can conservatively require review. The action key remains stable across repeated requests for the same business action.

One Neon write stores the used approval, sandbox effect, activity and receipt together. A row lock protects the Step 10 version during the write. Optimistic concurrency checks the approval book. Contending requests reload the winner. Unknown results stay unknown until the stored effect is read and compared. There is no external transport. Simulated bank updates invalidate isolated drill scenarios. They do not modify Step 10 financial records.

## Reproduce

Use Node 24. Run npm ci here. Run npm test, npm run build and node scripts/report.mjs here. The architecture check forbids direct sandbox imports outside authorize. The two suites test 41 distinct cases three times per provider against recorded live revisions. [Authority](evals/authority.json) passed 138 and [approval](evals/approval.json) passed 108.

For deployment, apply principals.sql then schema.sql to an isolated ambient-step-11 branch. Use the restricted database role and private Worker secrets DATABASE_URL, SUNRISE_KEY, CRESCENT_KEY, VIEWER_KEY, ACCOUNTANT_KEY and DRILL_KEY. Deploy the compiled module with `npm run deploy -- --secrets-file /private/worker.env`. The live scripts target the deployed sandbox. Run node --env-file=/private/worker.env scripts/live.mjs for three isolated trials per provider and scripts/evidence.mjs with the same options to compare the day receipts against Neon. scripts/browser.py uses Python Playwright, Chromium and SUNRISE_KEY. It skips actions already completed.

[Live drills](verification/drills.json) covered unauthorized roles, wrong bakery, mail, standing grant denial, parameter edits, cross-action replay, concurrent approvals, rollback before commit, simulated timeout after effect, readback and a simulated bank change. Expiry used an injected clock locally. No synthetic fault is enabled for the ordinary day.

Previous deployment ID c187e5787e6448019ff33615c9ca328d. The pre-code run failed on the missing policy module. An injected direct sandbox import in a temporary copy was rejected by the architecture check.
