# Step 17 verification

The starting snapshot was step-16-done at f1ec237. The isolated baseline passed typecheck, 1,030 tests and evals. Design commit 84e327c preceded protocol c86c7d0. No input file or answer key was changed between the two live batches.

## Reproduce offline

Use Node 24. From the step directory run npm ci, npm run typecheck, npm test, npm run evals, node scripts/score.ts and npm run build. Run npm ci and npm test separately under sources. The scorer runs without Cloudflare credentials. CI checks the regenerated tables and reports against Git. The inherited live15 and league files are historical regression fixtures only.

## Repeat online

Use a fresh Neon test branch from ambient-step-16 and a separate restricted role. Apply schema.sql and provider.sql once. Provision private Worker and portal files with matching synthetic login and seal values, separate tenant and drill keys, restricted database URL, account binding and three Step 17 Secrets Store references. Renew the temporary 24-hour Gateway credentials before later runs. Start the CPU bridge. Keep paid containers and cron off. No billing changes are needed.

Deploy sources before the main Worker with npm run deploy -- --secrets-file "$PRIVATE_FILE" in each directory. Portal version 6cefaa0f-59f6-4608-92e2-a1b63710c720 passed five live checks. Run node --env-file="$PRIVATE_FILE" scripts/matched.mjs NEWBATCH VERSION with a fresh lowercase alphanumeric batch ID and the actual deployed version. Never overwrite a recorded batch. Register new evidence explicitly in the scorer.

## Attempts

- match17 on 9893b6b9-90fc-4fe2-b2dc-5c23f5d0bf7f produced 42 HTTP 400 file refusals and 42 HTTP 422 connector refusals. No Neon reservations or model calls occurred. The schema reordered envelope fields. The direct Worker URL failed before reservation. The failed batch could not exercise duplicate refusal.
- match17b on 2d5efa6f-a985-432a-b0e0-9742d7621862 preserved field order and used a Worker service binding. All 84 responses matched their source hashes. Neon had 84 completed Sunrise rows and 12 egress entries per provider. Duplicate replay returned 409. See verification/access17.json.

The reference clock is simulated. Observed latency is request wall time. Quiet scenarios check interruption behaviour. The reference brief and amounts are checked separately. Untrusted inputs are held by code regardless of the classifier's risk flags. This benchmark does not rate individual flag accuracy. Human timing and subjective judgement are unavailable.

## Cloudflare Free · 2 January 2027

[Live verification report and captured responses](verification/free121ea37/README.md) for version `a3957634-ca91-44df-9607-7a6a7bad30a2`. Run `cd verification/free121ea37 && sha256sum -c SHA256SUMS` from this step to verify the files.
