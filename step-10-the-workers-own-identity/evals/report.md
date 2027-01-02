# Step 10 audit

[Live evidence](../verification/) covers both providers on the reference day, quiet and loop scenarios, simulated queue delivery and two tenant desks. CPU hosting and earlier outstanding holds are outside the successful batch totals. Run `npm run evals` and compare the [ledger](../benchmarks/identity.json).

All 86 identity tests passed. The successful Workers AI bill task cost $0.00014182. The loop paused at $0.00018022. The live deployment uses the existing Step 09 AI Gateway and CPU bridge with separate Step 10 storage and secrets.

## Repeatability check

Run `npm run evals` to regenerate [pass^k by suite](pass-k.json). The denominator counts distinct case and configuration pairs. A pair passes only if every numbered repetition passes. The gate rejects missing, duplicate, skipped and failed tests. A score of 1 means all local repetitions passed. These checks cover recorded inputs and simulations. They do not measure new live inference or authorize promotion. With zero failures in n independent observations, the rough upper bound on failure probability is 3/n. Replaying the same fixture does not establish independence.
