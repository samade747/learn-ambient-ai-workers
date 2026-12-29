# Step 07 • When to interrupt

Cloudflare Worker d8e3f453-a4b3-41b8-88b2-c291f4c7947c, Neon branch ambient-step-07. The inherited queue has its own timeline and dead-letter queue. GET /alerts requires the tenant bearer key. The default stream is workers-ai-day. The two notifications refer to the same task at revisions 1 and 2.

![Synthetic quiet day](trace.png)

## Results

The frozen v2 key covers 72 timeline arrivals, 20 additional quiet days and five generated material variants. The classifier saw event descriptions. The authenticated test adapter supplied structured facts separately to the policy. This measures decision quality given those facts. It does not establish that a model can infer those facts from arbitrary email. The signed reference queue derives the terms conflict and reserve breach from source rows and verified figures.

| Provider | Raw correct proposals / all positive proposals by round | Final precision per round | Timely recall per round | Interrupted quiet days per round |
|---|---|---|---|---|
| Qwen | 4/47, 4/47, 4/47 | 7/7 | 7/7 | 0/24 |
| Llama 4 Scout | 2/36, 3/37, 2/36 | 7/7 | 7/7 | 0/24 |

All 5/5 withheld variants passed per round. The three repetitions reuse the same synthetic cases. The longest measured batch classification time for a material decision was 4,834 ms. This excludes queue delay and external delivery. Quiet time is 22:00–07:00 Pakistan time. A verified failed payroll transfer is the sole overnight exception. No external notifications were sent.

78 accepted inference requests covered 582 event decisions in tenant-specific batches of up to eight. The queue ran separately. Two alerts survived redelivery with no extra model requests. Six transaction failures were injected on Neon. Each rolled back completely, then concurrent retries yielded one alert per revision. A citation fetch failed on the initial deployment check. All eleven answer and citation checks passed on rerun. The original cause was not established.

## Replay

Use Node 24. Run npm ci here, in sources and in cpu. Run npm run typecheck, npm test, npm run evals, npm run regression, sha256sum -c alerts.sha256 and node evals/step07.mjs. See benchmarks/step07.json for per-round counts and latency, and OUTCOME.md for maturity.

For a fresh deployment apply migration 0010 to a Step 06 clone. Set the private Worker, source, tenant and Gateway bindings. Run scripts/alerts-live.mjs with cpu and workers-ai separately using Node and the private replay environment. Matching tenant, run and batch slots are cached. A fresh CPU trial requires an active local runner and scoped Gateway token. Run scripts/trigger-live.mjs day with each provider and repeat with copies 2. Run scripts/crash07.mjs with the scoped Worker database role. Prior step receipts are retained as baseline evidence.
