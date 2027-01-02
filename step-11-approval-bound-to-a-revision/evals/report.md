# Step 11 audit

[Live evidence](../verification/) covers six synthetic approval drills and browser readback for both provider histories. No fresh inference or real payment was required. Run `npm run evals` and compare the [ledger](../benchmarks/approval.json).

All six hosted approval drills passed. Fresh owner approval remains mandatory for every supplier send and every payment-run change.

## Repeatability check

Run `npm run evals` to regenerate [pass^k by suite](pass-k.json). The denominator counts distinct case and configuration pairs. A pair passes only if every numbered repetition passes. The gate rejects missing, duplicate, skipped and failed tests. A score of 1 means all local repetitions passed. These checks cover recorded inputs and simulations. They do not measure new live inference or authorize promotion. With zero failures in n independent observations, the rough upper bound on failure probability is 3/n. Replaying the same fixture does not establish independence.
