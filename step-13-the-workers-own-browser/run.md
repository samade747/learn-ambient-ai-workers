# Reproduce the simulation

Run Node 24. Install dependencies with `npm ci` here and in sources/. Run `npm test`, `npm run typecheck`, `npm run evals`, `node scripts/kill.mjs` and `npm run build`. The browser suite uses the frozen CPU and Workers AI records. All portal results are simulation evidence.

Provision a new empty Neon database and a restricted login ambient_worker13, then apply schema.sql as administrator. For a schema-only branch inherited from Step 12, keep isolation.books and its policy and use only the new grants and browser_runs objects. Deploy the sources Worker first. Store synthetic LOGIN, PASSWORD, SEAL and IMRAN in Cloudflare secrets. The worker also needs a scoped DATABASE_URL, SUNRISE_KEY, CRESCENT_KEY, DRILL_KEY, AI_ACCOUNT, SUNRISE_CPU_TOKEN and CRESCENT_CPU_TOKEN. Never include a real portal password or personal inbox. Run `npm run deploy -- --secrets-file /private/worker.env` with the correct file in each directory. The CPU runner must be available before a fresh model trial. The scoped gateway tokens expire after one day.

## Checks

- From sources/, run `node --env-file=/private/portal.env --test test.mjs`. The four hosted tests are skipped without local test credentials.
- Run `node --env-file=/private/worker.env scripts/reference.mjs before`, then repeat with models. Run `node --env-file=/private/worker.env scripts/browser-live.mjs audit13 before` only with a new simulation prefix and authorization for synthetic approvals. The upload deliberately leaves status uploading. Redeploy, rerun reference.mjs with after and browser-live.mjs with the same prefix and after. Both retry the same logical operation.
- For reads, use browser-live.mjs with the prefix and reads. Space sessions according to Browser Run quotas. PROVIDERS and MODES accept comma-separated subsets. Review verification/ before refreshing benchmark files with `node scripts/ledger.mjs`.
- [Owner inbox](https://ambient-step-13-worker.aiagentixz.workers.dev/inbox) accepts a run ID such as audit13-workers-ai-match. Review the amount, revision and file digest before approving. [Reviewer page](https://ambient-step-13-worker.aiagentixz.workers.dev/takeover) accepts the same ID under Imran's own key. Browser links are temporary secrets. Never copy them into a report.
- To rehearse takeover, start a fresh run via POST /duty with Nadia's bearer token and JSON containing op start, mode otp and a new batch identifier. Within ten minutes Imran opens the reviewer page, requests the portal link, enters the simulation code manually, confirms and presses Hand back. If the session has disappeared, hand back to request a replacement and repeat within the same deadline. The timed stop must leave no upload.

Cloudflare Worker version `62a2f016-f2c9-42c2-8a25-1122e1c08e76` includes the final guardrail assertion. Run `node --env-file=/private/worker.env scripts/challenge.mjs fresh-run-id` to start the human drill. Use a different ID every time. A successful start only proves the waiting state.
Final deployment 830b5dbb-a7f7-4e1d-94cb-dbe61bf6a678 uses the compatibility date defaults. The redundant node compatibility flag was removed after review.
