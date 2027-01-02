# Step 14 verification

[Computer](results/computer.json) covers 14 cases × 2 recorded histories × 3 runs. The first run failed on the missing control module before implementation. Altered totals and missing sources were refused. The hidden instruction is stored verbatim in the synthetic input. Independent [Docker checks](../verification/docker.txt) ran a no-network job, checked for credential variables and reproduced the same workbook after restoring the saved input. The [idle rehearsal](../verification/idle.json) used a timed Docker container, not Cloudflare auto-sleep.

[CPU](../verification/cpu-unavailable.json) and [Workers AI](../verification/workers-ai-unavailable.json) show the deployed hold. The live suite checked repeat delivery, denial to Crescent and blocked download. The reference suite tested both histories, including three rounds of classification and restart checks. The sandbox SDK, R2 lifecycle and actual paid meter still require live verification.

## Repeatability check

Run `npm run evals` to regenerate [pass^k by suite](pass-k.json). The denominator counts distinct case and configuration pairs. A pair passes only if every numbered repetition passes. The gate rejects missing, duplicate, skipped and failed tests. A score of 1 means all local repetitions passed. These checks cover recorded inputs and simulations. They do not measure new live inference or authorize promotion. With zero failures in n independent observations, the rough upper bound on failure probability is 3/n. Replaying the same fixture does not establish independence.
