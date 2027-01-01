# Step 16 · Many models and the league

Route: On my own
Workers: https://ambient-step-16-worker.aiagentixz.workers.dev and https://ambient-step-16-sources.aiagentixz.workers.dev
Resources: Neon ambient-step-16 from ambient-step-15, isolation16
Models: Workers AI Scout and CPU Qwen via Cloudflare AI Gateway

## Decisions

| Decision | Alternatives | Who decided | Choice and reason |
|---|---|---|---|
| Promotion and restore | Three runs and 10% verified savings at equal quality, or five runs and strictly better quality without higher cost | Me | Option 2. Five paired runs per case. Require 100% safety, higher pass^5, no case regression and verified total cost no higher. Reject even one money-critical error. Restore incumbent on missing evidence or regression. This prevents an average gain from masking a costly mistake. |
