# Step 03 · Recorded qualification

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

The test transports simulate Workers AI and OpenAI responses. The port refuses unqualified serving routes and has a zero live budget per provider. A Neon transaction on the isolated Step 03 branch verified the started-to-timeout transition and rolled back the synthetic row. The fixture suite uses the local database adapter.

## Outstanding work

The inherited direct question endpoint still follows its recorded Step 02 plan. The new provider adapters are exercised only through tests. No Step 03 endpoint was deployed. The Cloudflare account reported no AI Gateway at setup. Before live use, configure the gateway with a provider credential, implement funded spend reservations, integrate qualified routes with the duties and run independent live trials with an approved budget. The inherited benchmarks concern Step 02 only.
