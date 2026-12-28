# Standing duties • Step 05

Cloudflare release 35520fd1-0685-4696-8faa-3208a7de6c8a. The separate ambient-step-05 Neon branch inherits the Step 04 schema. Migration 0008 adds current and proposed JSON records to duties, task version pins and four append-only snapshots under forced row-level security. A duplicate sequence rolls back a racing transaction. This lab retains complete snapshots and should be compacted before high-volume use.

## Synthetic session

GET https://ambient-step-05-worker.aiagentixz.workers.dev/duties with a tenant bearer key to read the current duties. The lab uses separate keys for Nadia, Bilal, Imran and the Sunrise event adapter. The chat and WhatsApp paths are authenticated HTTP simulations. They do not connect to Meta or send real messages.

POST a JSON object with a single text field to /duties/chat or /duties/whatsapp. Try “pause my bills”, read the returned scope and limits, then reply “yes TOKEN” with the displayed token. Other commands include “resume bills”, “watch only metro-lahore bills”, “move my morning brief to 08:00”, “cancel missing” and “decline TOKEN until 2027-06-01”. Only Imran can propose “deadline close 2027-03-05”. Unknown text fails closed.

POST /duties/events with the dedicated adapter key accepts bounded synthetic batches. The test harness supplies calendar ticks and source events. Discovery reads allowed events, groups PKR invoices by supplier and month and writes a private follow-up or a proposal. The ten-task cap applies per duty per batch. No external payment or delivery is enabled. The chat does not serve as a timer.

## Results

![Live run](trace.png)

Four starts and four owner replies. Timing measures automation including negative probes, with no human reading time. The live discovery test found one unanswered supplier question, ignored the answered one and excluded an unwatched source. The decline persisted across replay. A previous task retained version 1 after narrowing to version 4.

Both Qwen through AI Gateway and Llama 4 Scout through Workers AI produced bill rankings. Each produced alerts at 08:00 and 08:30 only. The 08:15 replay and duplicate repair returned no new alert. Fresh CPU inference requires the local runner and a current scoped token. Default inference uses Workers AI.

## Verification

Use Node 24 and npm ci in the step, sources and cpu folders. Run npm run typecheck, npm test, npm run evals, npm run regression and npm run build. Run npx vitest run tests/duties.test.ts for the focused suite. Step 04 benchmark and qualification files are inherited historical evidence.

For a fresh lab branch run migrations/0008_duties.sql once after Step 04. Provide WORKER_URL, the tenant keys, ACCOUNTANT_KEY, EVENT_KEY and the restricted DATABASE_URL privately. Run node scripts/duties-live.mjs setup followed by discover only on an empty Step 05 book. The synthetic discovery dates are October–December 2026. For the deployed book run verify and isolation instead. Run node scripts/bill05.mjs for bill replay and node scripts/live.mjs with the checker role for the eleven receipts.
