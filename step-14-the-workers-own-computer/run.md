# February close rehearsal

Use Node 24. Run npm ci, npm run typecheck, npm test, npm run evals and npm run build. Run bash scripts/drill.sh and bash scripts/idle.sh with Docker. The review workbook is fixtures/computer/close.xml. Open it as Excel XML. The Sources sheet lists versioned inputs. The synthetic February close has unresolved items. March numbers are review context, not February postings.

Deploy sources and worker independently with npm run deploy -- --secrets-file /private/worker.env using separate files. Use fresh portal login credentials, SEAL and IMRAN, plus Worker-only DATABASE_URL, AI_ACCOUNT, SUNRISE_KEY, CRESCENT_KEY, DRILL_KEY, IMRAN_REVIEW_KEY and gateway tokens. Apply schema.sql on a fresh branch with the restricted login. Never put keys into the container.

POST /close with Imran's bearer key and JSON containing op review, prepare, balance, quiet, analysis or download. A read-only query uses the ledger table with label, pkr and source. The synthetic duty runs on 5 March 2027 at 09:00 Pakistan time. Run node --env-file=/private/worker.env scripts/live-close.mjs to verify the unavailable path. A duplicate returns the same task.

The active deployment uses the account without Containers or R2. Before setting STEP14_CONTAINERS=enabled, provision a private ambient-step-14-folders bucket with a seven-day lifecycle and confirm the spending limit. Test enabled mode on a fresh simulation period or branch so the persisted unavailable result is preserved. The internal meter uses an estimated five nanoUSD per millisecond. Verify actual plan rates and resource caps before paid use.

The hosted hold was verified on version 88bb166d-52e7-4b06-8deb-2715dc760150. GET /close serves the review inbox. The local Docker daemon ran out of layer storage while unpacking the full SDK base image. GitHub Actions builds and exercises that image independently. The local rehearsal uses Node 24 Alpine.

## Cloudflare Free · 2 January 2027

[Live verification report and captured responses](verification/free121ea37/README.md) for version `1836b545-a57e-4dd7-9a6a-ad6eccacb405`. Run `cd verification/free121ea37 && sha256sum -c SHA256SUMS` from this step to verify the files.
