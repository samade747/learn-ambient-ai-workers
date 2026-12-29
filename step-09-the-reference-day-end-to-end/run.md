# Ledger Desk · 3 March 2027 synthetic day

Open [the desk](https://ambient-step-09-worker.aiagentixz.workers.dev/desk?stream=workers-ai-day) with the private Sunrise owner key. Use the cpu-day stream for Qwen. Compare [the captured screens](verification/browser/) and [the final decision](trace.png).

| Karachi | Expected and observed |
|---|---|
|07:30|One quiet brief. PKR 210,000 available, 120,000 reserved for payroll. Fuel receipt missing.|
|08:00|One review for MF-2291. Paying 84,000 leaves 126,000. Owner can consider early payment or request the original date.|
|08:01|49 routine events. Keep AED 735 separate. No extra alert.|
|08:15|Still awaiting Nadia. The recovery replay crossed a deployment here.|
|08:30|Repair leaves 150,000. Paying now leaves 66,000. Withdraw both choices. Request Monday 8 March subject to settlement. 150,000 − 120,000 + 95,000 − 84,000 = 41,000. No send or payment.|

## Reproduce

Use Node 24. Run `npm ci`, `npm test`, `npm run evals`, then `node scripts/reconcile-day.mjs`. The latter matches stored receipts without incurring live charges. See [costs](benchmarks/day09.json) and [decision logs](verification/workers-ai-1.json).

For another live run use the configured synthetic deployment, active duties, fresh gateway credentials and a private env file with SUNRISE_KEY and REPLAY_KEY. Run `node --env-file=/private/worker.env scripts/replay.ts workers-ai fresh1` or substitute cpu with the llama.cpp bridge running. A new trial name creates a separate batch. Reuse the name to resume. For a restart, append 08:01 on the first invocation, redeploy the Worker keeping bindings intact, then repeat without the time. CAPTURE=1 uses Python Playwright and Chromium. Use a new LABEL to preserve existing screenshots. Keep credentials and raw request logs private.
