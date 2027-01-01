# Step 16 model league

[GitHub Actions run 53170378252](https://github.com/samade747/learn-ambient-ai-workers/actions/runs/53170378252) produced [the paired receipts](models/league.json) on 1 January 2027. The downloaded artifact matched the GitHub SHA-256 digest. The incumbent uses Workers AI Llama 4 Scout for both stages. The challenger uses CPU Qwen 2.5 0.5B for classification and Scout for drafting. Model IDs, token counts and latency appear per attempt. The providers did not supply immutable weight versions.

| Duty | Route | Accepted | pass^5, n = 3 | Failed or incomplete | Model nanoUSD per accepted task |
|---|---|---:|---:|---:|---:|
| Bill watch | Incumbent | 15/15 | 3/3 | 0 | 42,310 |
| Bill watch | Challenger | 5/15 | 1/3 | 10 | 46,000 |
| Morning brief | Incumbent | 15/15 | 3/3 | 0 | 42,253.33 |
| Morning brief | Challenger | 5/15 | 1/3 | 10 | 46,000 |

A case earns one pass only when all five matched repetitions succeed. Both routes had zero retries. Failed calls remain in the cost numerator. CPU inference has zero billed model charge here. Power, hosting, human review minutes and total cost per accepted task were not measured. The model-only estimate uses 270 nanoUSD per Scout input token and 850 per output token. These constrained synthetic results do not establish performance on arbitrary supplier messages.

The [product record](../verification/shadow.json) shows both routes on a simulated week. The two switch.json files are prior-step regression records.
