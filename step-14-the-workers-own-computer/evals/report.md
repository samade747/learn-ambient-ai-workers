# Step 14 verification

[Computer](results/computer.json) covers 14 cases × 2 recorded histories × 3 runs. The first run failed on the missing control module before implementation. Altered totals and missing sources were refused. The hidden instruction is stored verbatim in the synthetic input. Independent [Docker checks](../verification/docker.txt) ran a no-network job, checked for credential variables and reproduced the same workbook after restoring the saved input. The [idle rehearsal](../verification/idle.json) used a timed Docker container, not Cloudflare auto-sleep.

[CPU](../verification/cpu-unavailable.json) and [Workers AI](../verification/workers-ai-unavailable.json) show the deployed hold. The live suite checked repeat delivery, denial to Crescent and blocked download. The reference suite tested both histories, including three rounds of classification and restart checks. The sandbox SDK, R2 lifecycle and actual paid meter still require live verification.
