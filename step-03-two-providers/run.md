# Step 03 · Offline checks and live trials

On 28 December 2026 UTC the local run exercised two duties, four catalog entries, 20 cases per duty and three attempts per case. All 480 fixture attempts used synthetic expected responses. This verifies the checker, routing guards and local logging. No model was contacted or qualified. The inference bill was $0.

[Eight replay records](evals/results/qualification.json) · [Qualification rule](NOTES.md) · [Model catalog](src/models/catalog.ts) · [Request log schema](migrations/0005_model_requests.sql)

## Reproduce with Node 24

```sh
npm ci
npm ci --prefix sources
npm run typecheck
npm test
npm run regression
npm run report:qualification
npm run build
```

The test transports simulate Workers AI and the independent CPU provider. The port refuses unqualified serving routes and has a zero live budget per provider. A Neon transaction on the isolated Step 03 branch verified the started-to-timeout transition and rolled back the synthetic row. The fixture suite uses the local database adapter.

## Cloudflare deployment and live trials

The [question Worker](https://ambient-step-03-worker.aiagentixz.workers.dev/ask) and [sources Worker](https://ambient-step-03-sources.aiagentixz.workers.dev/mcp) use separate Step 03 credentials. Both require authentication. The isolated Neon branch is ambient-step-03. The direct /ask regression uses the inherited recorded plan. All 11 responses and receipts passed. Seven trial boundary checks rejected missing or invalid keys, out-of-range slots and prompt injection through extra fields.

The [live report](evals/results/live.json) covers synthetic inputs only. Each trial reserves one immutable model, case and repeat in PostgreSQL before inference. The plan allows 480 slots at $0.002 each under a $1 approval. Fixed short prompts and a 512-token output limit bound inference. AI Gateway also has a $1 sliding 24-hour cap, no cache and one attempt. Workers AI calls use the native binding directly. Historical OpenAI probes returned HTTP 402 and were excluded. The current second provider is documented in [CPU qualification](cpu/README.md). No production serving budget is enabled.

### Reproduction

Use Node 24. Install both dependency trees and apply migrations on an isolated branch. Grant the Worker INSERT and SELECT on the trial table, and INSERT, SELECT and UPDATE on the request log. Grant the verification role SELECT only. Use private dotenv files outside Git. Deploy sources first with the two tenant keys. Deploy the root Worker with STEP03_DEPLOY_AI=yes and the same keys plus DATABASE_URL and a distinct TRIAL_KEY. Keep all credentials out of the console.

Run scripts/live.mjs with WORKER_URL, both tenant keys and the verification DATABASE_URL. Run scripts/check-trial-boundary.mjs with TRIAL_KEY. For funded trials only, set TRIAL_FILE to a private local JSONL path. Use scripts/trials.mjs with numeric catalog indices and TRIAL_KEY, starting with PROBE=1. Stop on provider or billing errors. Use separate files for CPU and Workers AI, then run scripts/score-live.mjs as documented in cpu/README.md. Preserve the file to resume without repeating successful slots.

## Cost per accepted case

Each record sums variable USD cost across all attempts, including failed repeats. Include each attempt's allocated review cost in variableCostUSD. Divide by cases that pass every repeat. Missing cost data or zero accepted cases leaves the unit cost null. The fixture rows have zero simulated cost and cannot establish provider pricing.

## Live results on 28 December 2026 UTC

| Model | Bills, all three correct | Brief, all three correct | Estimated inference USD |
| --- | ---: | ---: | ---: |
| Llama 3.3 70B | 20/20 | 20/20 | 0.022268232 |
| Llama 4 Scout | 20/20 | 16/20 | 0.012448800 |

Scout got payrollCovered wrong in cases 03, 06, 07 and 14 in every repeat. It fails the brief. Both candidates qualify for bills. Llama 3.3 alone qualifies for the brief. These findings cover the pinned synthetic cases only. OpenAI was subsequently replaced at the learner’s request.

The measured Worker version was 79fad5b7-d861-40e7-9345-33faa0be8297. The sources version was d5fd96e1-94a3-4ce9-a203-8efac337af19. Inference estimates exclude infrastructure and any free allowance.

## Morning brief correction — coverage-v2

Worker version 94e07dfd-975d-4520-bd4e-46156a8219bc computes payroll coverage from validated, same-currency amounts. Equality counts as covered. The original model flag is kept separately in trial responses. This cannot correct wrong amounts.

[Retest results](evals/results/coverage-v2.json) compare the same 60 live Scout attempts before and after calculation. The raw model still failed 03, 06, 07 and 14. The Worker passed 20/20 cases across all three repeats. This qualifies the combined result only. No serving budget was enabled.

For this retest scripts/trials.mjs used model index 1, TRIAL_REVISION=coverage-v2 and a separate private TRIAL_FILE. Score with scripts/score-coverage.mjs using that file and the verification DATABASE_URL. The 60 one-time reservations at 650 microdollars each add $0.039 to the original $0.96 ceiling. Scout output is capped at 256 tokens for the retest. The two scores share one estimated inference cost of $0.00654216.

### Billing recheck

A second live probe for each OpenAI model also returned 402. The four refused requests are recorded in live-before-cpu.json. Their Neon slots were archived under refused402/ after matching failed requests with no usage, leaving 120 pending slots per model. Archived rows are audit history, not active reservations. No model output was generated. The alternative Neon gateway catalog for this branch did not include either pinned GPT-5 model.

## Independent provider

The active catalog now pairs Workers AI with self-hosted Qwen and SmolLM2. The universal AI Gateway binding returned 502. The initial service-binding results are preserved in [the earlier report](evals/results/live-before-gateway.json). The current adapter uses the provider-specific authenticated Managed AI Gateway URL. The dedicated CPU runners are temporary and must be started again for new inference. Serving remains disabled.

The original live.json was archived as [live-before-cpu.json](evals/results/live-before-cpu.json). The [combined report](evals/results/live.json) uses the original Workers AI results and fresh CPU results. It does not double count the separate Scout retest. [Receipts](evals/results/receipts.jsonl) identify every scored request. An accepted transport status means the response passed schema and duty checks. Only qualification checks the answer against the full expected result.

### Historical service-binding CPU run, 28 December 2026

Worker acfa3e08-ed9f-41a6-bfae-b59fbcb6d1d4 completed 240 new synthetic trials. All 240 had token-bearing Neon receipts. There were 192 schema-valid responses and 48 invalid ones. None of these models qualified for either duty.

| Model | Bills passing all repeats | Brief passing all repeats |
| --- | ---: | ---: |
| Qwen 2.5 0.5B Instruct | 4/20 | 4/20 |
| SmolLM2 360M Instruct | 4/20 | 1/20 |

Qwen refused every request. SmolLM2 often produced the wrong result type. The four required refusals in each suite count as successful only when the correct refusal was returned on every repeat. No model API charges were incurred for the CPU run. CPU runners were stopped after verification.

### Managed Gateway retest · 28 December 2026

Version 6c8c598e-e8ee-4c5e-8c30-3cee75861f67 sent 240 fresh requests through the authenticated custom provider endpoint. Each has a distinct Cloudflare gateway ID and a matching Neon receipt. Both Qwen and SmolLM2 passed 20/20 cases for each duty, three repeats per case. See [trace](trace.png) and [benchmark](benchmarks/models/managed.md).

These are system results for the two supported input formats. Models classify a record as invoice, payroll or unavailable. They do not generate the amounts or tool arguments. The Worker parses the source, checks dates and currency, and derives coverage. The grammar permits all three labels for every input. The scorer still compares the complete answer against the unchanged synthetic suite.

The CPU runners stopped after the retest. The temporary run-only gateway token expires 29 December 2026 at 12:07 UTC. Renew it before a future run and use a new isolated trial ledger. Production model serving remains off. The direct question route still uses the recorded plan.
