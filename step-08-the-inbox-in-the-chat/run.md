# Step 08 review desk

Open [the private desk](https://ambient-step-08-worker.aiagentixz.workers.dev/desk) and enter the synthetic workspace key. Select a bill to compare revisions. The brief and incoming duty events open separately. Reload to sign out. There is no payment or send operation.

## Connect ChatGPT or Claude

Use `https://ambient-step-08-worker.aiagentixz.workers.dev/mcp` with OAuth and automatic discovery. Create a separate connection from the public demo. Verify the client and callback host, enter the key only on the Worker consent page, and allow access. Ask the client to open the private work list. An owner connection allows the client to see private calendar information and use the inbox controls. Use separate connections for each role. Direct MCP clients can still send the key in the Authorization bearer header.

For a public preview use `https://ambient-step-08-worker.aiagentixz.workers.dev/demo/mcp` without authentication. It shows a static read-only example. No database connection or edit tool is available there.

## Reproduce the checks

From the Step 08 directory with Node 24 run:

```sh
npm ci
npm ci --prefix sources
npm run typecheck
npm test
npm run evals
npm run report:inbox
npm run regression
npm run build
```

Use a separate Neon branch with migrations through 0011 and unique credentials. On another deployment configure your own KV namespace, issuer, callback policy, source Worker, queues and URLs. The original synthetic deployment already has the reference day. Preserve its secrets with `STEP08_DEPLOY_AI=yes node_modules/.bin/cf deploy` after checking the target.

With the private environment exported, run `node scripts/oauth-live.mjs`, `node scripts/inbox-live.mjs mcp` and `node scripts/inbox-live.mjs`. The OAuth test registers a client and stops before following the callback. Run `node scripts/inbox-live.mjs mutate` only on the active synthetic duty with no pending changes. It writes real test events and review history. Check the restored scope and sources afterward.

For human benchmarking follow [the session protocol](NOTES.md). Divide the sum of three review times in seconds by 180 for mean minutes per decision.
