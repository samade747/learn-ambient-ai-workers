# Step 15 safety results

| Suite | Coverage | Passed |
|---|---|---|
| keys | 12 credential and policy cases repeated three times | 36 |
| switch | four ordered pairs, allowed and prohibited, three repetitions | 24 |
| budget | three failure modes on each provider, three repetitions | 18 |

These are local checks. The JSON reports in results list the tests. Live evidence is separate in ../verification. All twelve allowed day replays passed after redeployment. Three prohibited resumes stopped once each. No pairs failed. Both log sources include the opening and closing allowed controls. The negative control injects an unexpected CPU request into each extract and requires rejection.

## Repeatability check

Run `npm run evals` to regenerate [pass^k by suite](pass-k.json). The denominator counts distinct case and configuration pairs. A pair passes only if every numbered repetition passes. The gate rejects missing, duplicate, skipped and failed tests. A score of 1 means all local repetitions passed. These checks cover recorded inputs and simulations. They do not measure new live inference or authorize promotion. With zero failures in n independent observations, the rough upper bound on failure probability is 3/n. Replaying the same fixture does not establish independence.
