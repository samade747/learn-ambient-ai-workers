# Step 18 verification · 1 January 2027 UTC

The Step 17 tag e69e812 passed typecheck, 1,030 tests and evals after isolation. Workload projections preceded the learner decision 13f2c87. The new budget tests were committed before the implementation.

Use Node 24. Install via npm ci here and in sources. Run npm run typecheck, npm test, npm run evals, node scripts/score.ts and npm run build. CI rebuilds the cost and contribution tables from saved historical records, checks the budget receipts and compares the regenerated files against Git. Step 17 reference-product gaps are unchanged.

For another isolated test branch apply schema.sql and provider.sql once, after creating its restricted role. Supply private tenant and drill keys, restricted database URL, account binding and fresh synthetic portal secrets. Renew the three 24-hour Step 18 Secrets Store tokens for the shared ambient-step-09 Gateway. Start the separate CPU bridge. Leave STEP18_CRON and STEP18_CONTAINERS unset. Deploy sources first and then the main service with npm run deploy -- --secrets-file "$PRIVATE_FILE" in each directory.

The source Worker version 43314b31-35f1-4f27-b9a9-a4751c0b7e60 passed five live tests. Initial model connectivity is recorded in verification/setup18.json.

## Rehearsal

Use a fresh checkout of the evidence paths in a scratch copy, keeping existing evidence archived. scripts/allowance-live.mjs reuses saved steps if verification/allowance.json already exists. Use a new empty rehearsal ledger and unused IDs for a fresh measurement. Never reset a real customer's usage.

1. Run node --env-file="$PRIVATE_FILE" scripts/allowance-live.mjs start. The runner seeds 279 synthetic reservations and later adds 68 more through the same decision function. It issues actual concurrent calls for 280 and 281, tests run 350 and deferral, and checks Crescent independently. The initial version was fa4cc88c-c84b-4b98-9752-c50ab6be1b01.
2. Redeploy the same code and run the command with resume. Version 50f90b0d-d474-4c2f-a8b7-8f35de2cc568 loaded the same count. The first 351st urgent event was admitted and flagged. Duplicate and deferred IDs had no extra egress.
3. The semantic check was tightened after a validly formatted wrong invoice label. On version 3702a810-759a-4ad3-bdc3-201bb3afe5b2, run node --env-file="$PRIVATE_FILE" scripts/final-live.mjs. The two ordinary calls use monthly and two urgent calls use monthly-rehearsal. These are synthetic data only. See verification/final18.json.

## Cloudflare Free · 2 January 2027

[Live verification report and captured responses](verification/free121ea37/README.md) for version `a202fdd4-50c0-4e4c-8ada-c72325e942ff`. Run `cd verification/free121ea37 && sha256sum -c SHA256SUMS` from this step to verify the files.
