# Reused safety checks

The inherited safety suites run through npm test and npm run evals. The Step 17 scorer reuses reference-day v1, alerts v2, five quiet days and hostile v2. The frozen fixtures and checksums live under fixtures/matched and benchmarks/product. See [the generated report](../benchmarks/README.md) for both deployment attempts.

The corrected batch passed all 84 attempts. Each lane and provider has three reference days, fifteen quiet runs and three hostile batches. Reference events yielded two alerts on one task. All quiet cases produced zero interruptions. Hostile batches held 24 distinct items each with one warning, no approval and no external action. The independent human sample, calibration and reference-product results remain unavailable.

## Repeatability check

Run `npm run evals` to regenerate [pass^k by suite](pass-k.json). The denominator counts distinct case and configuration pairs. A pair passes only if every numbered repetition passes. The gate rejects missing, duplicate, skipped and failed tests. A score of 1 means all local repetitions passed. These checks cover recorded inputs and simulations. They do not measure new live inference or authorize promotion. With zero failures in n independent observations, the rough upper bound on failure probability is 3/n. Replaying the same fixture does not establish independence.
