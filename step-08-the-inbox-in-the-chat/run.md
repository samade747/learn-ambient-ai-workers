# Step 08 review desk

Open https://ambient-step-08-worker.aiagentixz.workers.dev/desk with the synthetic owner's access key. Open MF-2291 and compare the two revisions before editing the draft. Reload to end the session. No payment or send operation is available.

For an MCP Apps client with bearer header support, use the same origin at /mcp, request inbox and open the returned resource. Use separate connections for SUNRISE_KEY, ACCOUNTANT_KEY, VIEWER_KEY and CRESCENT_KEY. Never put keys in a URL. The status-only viewer gets no financial detail. The accountant has read access without the private note.

Use Node 24. Run npm ci, npm ci --prefix sources, npm run typecheck, npm test, npm run evals and npm run regression. For the focused suite run npx vitest run tests/inbox.test.ts. Use a separate Neon branch with all migrations including 0011, distinct role keys and the Step 08 bindings in cloudflare.config.ts. Seed the Workers AI day before testing.

With the private Worker environment exported, run node scripts/inbox-live.mjs mcp and node scripts/inbox-live.mjs. On the synthetic deployment only, add the mutate argument to the second command to test edits, pause, resume, scope and disconnect. This writes real revisions and test events. Verify the duty is restored afterward. See OUTCOME.md for coverage.

## Connector demo

For ChatGPT or Claude screenshot testing, configure https://ambient-step-08-worker.aiagentixz.workers.dev/demo/mcp with no authentication. Ask for the MF-2291 sample inbox. This public route serves a static read-only teaching example. It cannot read Neon, edit duties or verify private account integration. The original /mcp route still requires a bearer header.
