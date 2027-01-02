# Step 16 live verification

The starting commit is 9736e0b277bfbf6cad00729ce27b361092c59a62. The copied project passed typecheck, 830 tests and evals before route changes. Neon branch ambient-step-16 has its own isolation16 schema and restricted ambient_worker16 role. Apply schema.sql and provider.sql once on a fresh test branch. Keep the admin URL outside the Worker.

Use Node 24. Install with npm ci in this directory and sources. Run npm run typecheck, npm test, npm run evals and npm run build. Run the sources checks separately. Deploy sources and the main Worker with npm run deploy -- --secrets-file "$PRIVATE_FILE" from their respective directories. Use separate private files for the portal and Worker. Keep STEP16_CRON unset on the full free account. Portal version 30b0b979-3b52-4f21-b411-3968056d896e passed all five checks after propagation. Worker version 0ec1078f-caa3-4d97-ad64-ab24f7422efb served the league.

The Step 16 Secrets Store entries are synthetic 24-hour Gateway tokens. Renew them before later runs and start the independent CPU bridge. The shared Gateway is ambient-step-09. A credential failure must stop the trial. No credentials are stored in the repository.

For a new independent league, provision fresh private LEAGUE_CASES outside Git before tuning. It is a base64 JSON array of six synthetic records with id, duty, source, amount, expected and five random seeds. Base64 is transport encoding only. Keep the secret private. The held-out job requires a push on step-16/league with a changed step file and a commit subject starting with “Run sealed league”. It fetches its own OIDC token. Download the sanitized league artifact into benchmarks/models. Never use the trial cases to tune or reselect a candidate.

With private Sunrise and drill credentials run node scripts/league.mjs shadow followed by node scripts/qualify.mjs. This simulates a repair-day invoice and six quiet days on both routes. Review verification/shadow.json. No supplier receives the output. The inherited verification/live15.json and two switch log extracts are Step 15 regression fixtures only.

## Cloudflare Free · 2 January 2027

[Live verification report and captured responses](verification/free121ea37/README.md) for version `c15cf408-84e6-4bbd-873f-ba58074157f6`. Run `cd verification/free121ea37 && sha256sum -c SHA256SUMS` from this step to verify the files.
