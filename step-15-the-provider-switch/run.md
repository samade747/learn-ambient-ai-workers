# Step 15 baseline

Started from Step 14 free snapshot 33745d09b6b5c4f530c8d727842df634f1868faf. The inherited close duty continues to withhold documents when Containers and R2 are unavailable.

Use Node 24. Run npm ci, npm run typecheck, npm test, npm run evals and npm run build in this folder. Install dependencies in sources/ separately. Keep local credentials private. The database uses isolation15 on Neon branch ambient-step-15 with a restricted role. Use schema.sql with an administrator on a fresh branch. The separate sources Worker uses synthetic credentials.

The initial typecheck and 752 tests passed before provider changes. The recorded browser, computer, interruption, untrusted and cross-tenant suites passed. The sources Worker passed five portal checks. These are regression results only.
