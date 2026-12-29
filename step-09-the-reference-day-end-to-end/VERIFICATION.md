# Step 09 verification · step-09-done

## 1 · Build and automated checks
Type checking, production build, 332 tests across 21 files, 85 focused evaluations including 19 memory tests, and 10 regressions passed locally. Counts overlap. The frozen Step 02 pending fixture is historical. The active reference-day tests exercise all five times. Restart tests abort the local Durable Objects and compare resumed and uninterrupted results using test adapters.

## 2 · Live services
Cloudflare Worker 2239317d-e2ff-48d4-acf8-1cf2c5488e26, Queues, ApprovalWait and Neon with migration 0012. Both providers passed three independent synthetic days each. [Gateway records](verification/gateway.json) match 32 calls including the corrected and recovery days. CPU hosting is excluded. OAuth discovery, PKCE, consent, MCP resources, role projections, edit, stale rejection, restore and 11 answer receipts passed. Crescent's preference did not affect Sunrise. Email injection, expiry and deletion were checked. [Corrected run](verification/workers-ai-corrected.json) removes only option 1.

## 3 · Browser
[Chromium captures](verification/browser/) show both providers at 07:30, 08:15 and 08:30. Preview, confirmation and deletion also passed on the deployed desk. [Recovery](verification/workers-ai-recovery.json) records a cold instance with the original wait pending after redeployment from 66355f4e-bcec-4594-b517-d4bef8621cfb.

## 4 · Business oracle
Compare [pre-code predictions](verification/oracle.md), [frozen key](fixtures/answer-key/reference-day@v1.yaml) and [observations](run.md). Both revisions share one task. The supplier draft omits internal figures and the approved date remains unchanged.

## What failed and what changed
The first CPU capture timed out during propagation. Browser navigation now retries. Queue processing exceeded the original polling window during redeployment. Resuming the saved request succeeded. The script now waits through a lease retry.

## Limits
Synthetic records only. No real supplier contact, payment, independent learner assessment or matched reference-product trial. New inference requires valid gateway credentials and CPU trials require an online runner. Screenshots show recorded replay phases.
