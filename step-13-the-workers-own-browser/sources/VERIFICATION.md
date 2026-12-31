# Metro Flour · simulation evidence

[Portal](https://ambient-step-13-sources.aiagentixz.workers.dev/login) · deployment `889091d5-70a7-451f-b24f-4767452a25f6`

From this directory run `npm ci`, `npm run typecheck`, `npm run build` and `node --env-file=/private/portal.env --test test.mjs`. Supply synthetic LOGIN and PASSWORD through a private file. The deployment also requires IMRAN for human-only challenges and SEAL to verify the uploader. Keep these values out of git. The CI run without credentials skips the four hosted cases.

On initial deployment two tests passed and three failed with missing responses including a 404. Both subsequent unchanged runs passed five of five with no skips. Coverage includes unauthenticated access, cross-origin POST rejection, expiry, isolated session IDs, six statement variants, invoice download, open invoices, refusal of a wrong OTP, and refusal of unsigned uploads. These are HTTP checks. They do not establish browser confinement, a completed human hand-back or an approved upload. No real supplier is involved.
