# Step 02 recovery

This is a partial reconstruction. The inaccessible workspace contained the original Lab 34 Durable Object worker, the original Sources bundle and a larger suite. This branch implements the direct question route with service-bound MCP reads and Neon computation receipts. It does not restore the Lab 34 durable workflows, the shared coordinator, revocation, complete synthetic day or pending automation scenarios. The recovery Worker has a separate name and no public route. Do not deploy it over the previous Worker.

## Evidence and limits

The archived [replay](benchmarks/raw/latest.json) used the reconstructed answer module in V8 with a URLSearchParams adapter. The ten texts and citation IDs matched, and citation lookups were checked for Sunrise and Crescent. Timings use a millisecond clock. The V8 check did not execute Zod, the Node handler tests or network requests. The reconstructed prompt wording and timestamps may differ from the original. Preserve any live failures as evidence.

The original deployment is ambient-step-02-worker.aiagentixz.workers.dev. The existing Sources binding targets ambient-step-02-sources. The Neon project stockroom-inventory has an isolated ambient-step-02 branch and ambient_step02 database. Its tables exist. No migration is needed. A live SQL probe wrote ten synthetic Sunrise records and one Crescent record, tested duplicate and invalid tenant rejection, and rolled the probe back. That probe did not exercise a Worker.

## Reproduce

Use Node 24 in this directory. Run npm install --ignore-scripts, npm test, npm run evals and npm run gate. Results replace the latest replay and regenerate the dated reports. The CI workflow uploads benchmark evidence. Keep the learner's threshold decision open. The provisional local policy is exact acceptance with no critical or safety defects, one direct replay and at least three high-risk repetitions. There is no promotion path.

## Hosted checks before merge

Enable Actions in this fork. Use protected environment step-02-live restricted to the recovery branch. Existing Workers must share the same two distinct tenant credentials. The Worker must have a scoped runtime DATABASE_URL for the Step 02 endpoint with SELECT on workers and releases and INSERT on ambient_step02_answers. Keep database owner credentials out of Workers and GitHub.

Supply matching SUNRISE_KEY and CRESCENT_KEY plus a read-only DATABASE_URL for receipt checks through the protected environment. This workflow does not change Worker secrets or deployments. Set repository variable STEP02_LIVE to true to opt in before a recovery push. The script checks the deployed URL, authentication, disabled debug routes, spoofing, ten Sunrise questions, one Crescent question, citations and Neon receipts. A skipped live job is never evidence of a pass. Do not merge without a successful live job and a review of the missing original functionality.
