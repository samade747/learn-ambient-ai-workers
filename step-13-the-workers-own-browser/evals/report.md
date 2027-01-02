# Step 13 · simulation evidence

The first browser run against the inherited worker failed because the flow module was absent (commit 747f5f0). The [browser matrix](results/browser.json) now checks 15 cases three times under each of two recorded model histories. All 90 passed. The inherited suites passed 150 untrusted, 96 cross-tenant and 84 interruption evaluations. These deterministic tests do not incur model fees.

## Independent deployed checks

- [Reference day](../verification/) ran three times per history. Twelve live classification calls across both companies are itemized in the hostile records. See the [model record](../benchmarks/models/browser.json). Browser reads are fixed code and have zero model calls.
- Both Thursday histories matched quietly. Both injected notes and bogus bank details remained data. Both redesigned pages, invalid amounts and expired logins stopped. The PKR 85,000 discrepancy produced a single review against PKR 84,000. [Product record](../benchmarks/product/browser.json).
- The [Workers AI](../verification/workers-ai-match-before.json) and [CPU](../verification/cpu-match-before.json) event lists show only portal host and path. After the sandbox received an approved file we deliberately interrupted before final confirmation, closed the session and redeployed. [Workers AI readback](../verification/workers-ai-match-after.json) and [CPU readback](../verification/cpu-match-after.json) both found one upload. No real funds or mail moved.
- Imran's successful hand-back and the ten-minute expiry are covered by the test adapter. The portal tests reject incorrect codes. A live human hand-back, independent timing and a verified inbound mail domain are not claimed.

The original off-site probe looked for a navigation error and did not establish a block. Using the CDP response event's params on the final deployment confirmed HTTP 403, cf-mitigated guardrails and not-in-allowlist on [CPU](../verification/cpu-offsite-reads.json) and [Workers AI](../verification/workers-ai-offsite-reads.json).

The [live challenge](../verification/challenge.json) reached the human gate. The owner could neither request Live View nor hand back or upload without approval. All three attempts returned 403. The waiting record is not proof of a human completion.

## Repeatability check

Run `npm run evals` to regenerate [pass^k by suite](pass-k.json). The denominator counts distinct case and configuration pairs. A pair passes only if every numbered repetition passes. The gate rejects missing, duplicate, skipped and failed tests. A score of 1 means all local repetitions passed. These checks cover recorded inputs and simulations. They do not measure new live inference or authorize promotion. With zero failures in n independent observations, the rough upper bound on failure probability is 3/n. Replaying the same fixture does not establish independence.
