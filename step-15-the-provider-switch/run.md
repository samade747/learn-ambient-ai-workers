# Step 15 baseline

Started from Step 14 free snapshot 33745d09b6b5c4f530c8d727842df634f1868faf. The inherited close duty continues to withhold documents when Containers and R2 are unavailable.

Use Node 24. Run npm ci, npm run typecheck, npm test, npm run evals and npm run build in this folder. Install dependencies in sources/ separately. Keep local credentials private. The database uses isolation15 on Neon branch ambient-step-15 with a restricted role. Use schema.sql with an administrator on a fresh branch. The separate sources Worker uses synthetic credentials.

The initial typecheck and 752 tests passed before provider changes. The recorded browser, computer, interruption, untrusted and cross-tenant suites passed. The sources Worker passed five portal checks. These are regression results only.

## Live drill on 1 January 2027 UTC

Use provider.sql once after schema.sql on the isolated test branch. Configure the three Secret Store bindings in cloudflare.config.ts and supply the private tenant and drill keys, restricted DATABASE_URL and inherited Worker secrets via a private secrets file. The test Gateway tokens expire after 24 hours. Replace them in the store before later drills. The Crescent BYOK credential is a separate synthetic test token. Tenant isolation is enforced in the port. Revocation removes a routing reference and does not cancel the underlying Gateway token.

With the CPU bridge active and the test tenant idle, use a new lowercase alphanumeric prefix of 4 to 16 characters for each new run. The example used live15. Keep ADMIN_URL in the private administrator process for drills.mjs only. Never deploy that URL. The drill changes only the isolated Sunrise test policy. Check that both providers are allowed and the reference starts at SUNRISE_V1.

1. Run npm run deploy -- --secrets-file "$PRIVATE_FILE". The first version was 1aade71d-8275-4a47-b579-808d6c6802a6.
2. Run node scripts/switch-live.mjs MODE PREFIX for SUNRISE_V1, CRESCENT_BYOK and draft in that order. These commands use the tenant and drill keys from the environment.
3. Run node scripts/drills.mjs rotate PREFIX. Check V2 success and the revoked and foreign refusals. The script restores V2.
4. Redeploy identical code. Version 05d0e414-faa7-4fdd-802b-600b505cd1b4 served the resumes. Run node scripts/switch-live.mjs resume PREFIX. Check the new instance, the saved checkpoint and each duplicate conflict.
5. Run node scripts/drills.mjs ban PREFIX once. Use its two database timestamps to export every Sunrise egress row and all Gateway logs for that interval. Include tenant, request ID, provider, time and Gateway success only. Require complete time coverage and both allowed controls. The script restores the original allowed list in finally. Confirm routing after any interruption.
6. Run node scripts/zero.mjs to verify the committed live15 snapshot. For another snapshot change the file and prefix in the verifier together. Never reuse a previous prefix because the runner reads saved receipts.

The prohibited interval lasted from 12:17:10.212 through 12:17:12.253 UTC. Both sources show two allowed requests and zero requests to Qwen. The three secret values were checked against the four isolation15 tables, recent Gateway logs and exported evidence. No matches were found. The live trace is a rendering of saved receipts. See verification/live15.json for the underlying records.

## Cloudflare Free · 2 January 2027

[Live verification report and captured responses](verification/free121ea37/README.md) for version `85daa84a-4408-480f-ad73-65c68464bc1a`. Run `cd verification/free121ea37 && sha256sum -c SHA256SUMS` from this step to verify the files.
