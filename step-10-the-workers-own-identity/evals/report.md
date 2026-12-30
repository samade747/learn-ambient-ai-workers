# Step 10 audit

[Live evidence](../verification/) covers both providers on the reference day, quiet and loop scenarios, simulated queue delivery and two tenant desks. CPU hosting and earlier outstanding holds are outside the successful batch totals. Run `npm run evals` and compare the [ledger](../benchmarks/identity.json).

All 86 identity tests passed. The successful Workers AI bill task cost $0.00014182. The loop paused at $0.00018022. The live deployment uses the existing Step 09 AI Gateway and CPU bridge with separate Step 10 storage and secrets.
