# Step 15 · The provider switch

Route: On my own
Workers: https://ambient-step-15-worker.aiagentixz.workers.dev and https://ambient-step-15-sources.aiagentixz.workers.dev
Resources: Neon ambient-step-15, isolation15 schema, Cloudflare AI Gateway
Models: Workers AI Llama 4 Scout and independent CPU Qwen 2.5 0.5B

## Decisions

|Decision|Alternatives|Who decided|Choice and reason|
|---|---|---|---|
|Checkpoint and failure policy|Transfer the prior draft and offer a reduced summary or transfer verified facts only and stop|Me|Option 1 for safety. Carry revision, verified options and source IDs. Rebuild the draft. When no allowed provider qualifies, stop and alert Nadia once.|
