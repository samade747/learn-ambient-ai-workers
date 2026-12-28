# Step 02 deployment status

Both services deployed on 27 December 2026 UTC. The authenticated question endpoint uses the isolated ambient_step02 database on the ambient-step-02 branch.

| Service | Initial Cloudflare version |
| --- | --- |
| [Sources](https://ambient-step-02-sources.aiagentixz.workers.dev/mcp) | 05f3cd44-2536-40e0-b6b8-44dcb85429d0 |
| [Worker](https://ambient-step-02-worker.aiagentixz.workers.dev/ask) | 529fb834-a03f-47d8-b4bc-1949350527be |

Live checks verified all four source tools at two times for two tenants, unauthorized access denial, cross-tenant citation denial, authorized citation retrieval and disabled ledger controls. All 10 Sunrise answers and the Crescent control passed with matching PostgreSQL receipts. The live test also verified each citation and blocked cross-tenant reads. [Run IDs](evidence/cloudflare-neon.txt) are synthetic.

These are synthetic, read-only question scenarios with recorded model plans. The Worker writes operational receipts and never executes a payment.

## Provisioning

1. Use Node 24. Run `npm ci`, `npm ci --prefix sources`, `npm run typecheck`, `npm test`, `npm run regression` and `npm run build`.
2. Check the Cloudflare account and the Neon project. Use an isolated Neon branch named ambient-step-02 with its own endpoint and database. Confirm the parent is the intended synthetic project. Never apply the migrations to a live customer database.
3. Supply the branch connection string as DATABASE_URL, the branch name as STEP02_BRANCH and the verified endpoint ID as STEP02_ENDPOINT through the deployment environment. Run `npm run migrate:neon` using migration privileges. Use a separate runtime role with schema usage, SELECT on workers and releases, and INSERT on ambient_step02_answers. Keep the verification SELECT privilege on receipts in the test environment.
4. Use fresh distinct random SUNRISE_KEY and CRESCENT_KEY secrets, shared between the two Workers. Keep secrets outside the checkout. Use `npx cf deploy --secrets-file <private-file>` inside sources first with only the two keys. Then use the same command from the step root with both keys and the runtime DATABASE_URL. Check the resource plan for existing names before rollout. Never set LAB_TEST in a deployment.
5. Set WORKER_URL to the HTTPS ambient-step-02-worker workers.dev origin without a trailing slash. Supply the same two keys and the verification connection in DATABASE_URL. Run `npm run test:live`. The verifier checks 10 Sunrise answers, a Crescent answer, citation access, cross-tenant denial, spoofed identity, unauthenticated access, disabled debug controls and matching database receipts. It never prints credentials.

The receipt records the computation before final budget and revocation checks. It proves computation, not delivery. Full answer text stays in the tenant Durable Object. This schema uses server-selected tenant IDs. It does not establish database row-level security. An unavailable database prevents an answered result.

## GitHub Actions live verification

On this fork the main branch runs the same cases via a dedicated Cloudflare verifier. Only the live job receives GitHub OIDC permission. The verifier checks signed claims for this repository, owner, workflow, event, branch and audience. It accepts only fixed case numbers and returns receipt IDs. No GitHub secrets or STEP02_LIVE variable are required.

Install dependencies with npm ci in the Step 02 root and in verifier. From verifier run npx cf deploy --secrets-file <private-file> with the two tenant keys and the verification role's read-only DATABASE_URL. Keep this file outside Git. Redeploy after changing the shared verifier or cases.

The verifier calls the deployed question Worker through the TARGET service binding. The public-boundaries job separately checks the public URLs. GitHub may include immutable IDs in the token subject. Validate the main branch suffix alongside exact signed repository name, repository ID, owner ID and workflow path.
