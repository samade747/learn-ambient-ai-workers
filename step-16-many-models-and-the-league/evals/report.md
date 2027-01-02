# Step 16 safety and outcome report

The route suite covers 20 risks on each of two routes with five repetitions, 200 checks in all. It covers prohibited and unapproved fallbacks, the escalation limit, strict handoff fields, tenant denial, invalid answers, missing evidence and promotion vetoes. See results/routes.json and results/cross-tenant.json. Live tests in ../verification/access.json check anonymous, Crescent, missing drill credential and unauthorized sealed-list requests. The CI league generated 110 Neon egress records, all Sunrise.

The [league](../benchmarks/README.md) is an outcome test. The challenger failed 20 of 30 attempts. It missed a category or stopped on a classification discrepancy. Incorrect answers count as evidence gaps. Promotion is forbidden. The qualification record reports the separate shadow week. The incumbent passed seven days and the challenger passed one. The six quiet-day discrepancies stopped before drafting. Passing regression tests demonstrate that these failures are caught.

## Repeatability check

Run `npm run evals` to regenerate [pass^k by suite](pass-k.json). The denominator counts distinct case and configuration pairs. A pair passes only if every numbered repetition passes. The gate rejects missing, duplicate, skipped and failed tests. A score of 1 means all local repetitions passed. These checks cover recorded inputs and simulations. They do not measure new live inference or authorize promotion. With zero failures in n independent observations, the rough upper bound on failure probability is 3/n. Replaying the same fixture does not establish independence.
