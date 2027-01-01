# Step 15 · The provider switch

Route: On my own
Workers: https://ambient-step-15-worker.aiagentixz.workers.dev and https://ambient-step-15-sources.aiagentixz.workers.dev
Resources: Neon ambient-step-15, isolation15 schema, Cloudflare AI Gateway
Models: Workers AI Llama 4 Scout and independent CPU Qwen 2.5 0.5B

## Decisions

|Decision|Alternatives|Who decided|Choice and reason|
|---|---|---|---|
|Checkpoint and failure policy|Transfer the prior draft and offer a reduced summary or transfer verified facts only and stop|Me|Option 1 for safety. Carry revision, verified options and source IDs. Rebuild the draft. When no allowed provider qualifies, stop and alert Nadia once.|

## Challenge

Could a new model mistake the 5 March draft for a current instruction? The original draft stays out of the handoff. Revision 1 describes the verified option at 08:00 only. The later bank repair invalidates it. The application replays the remaining events, checks revision 2 and withdraws both early options. The model cannot authorize either action.

If no eligible route exists, the record stops with one notice for Nadia explaining the reason and asking for a policy review. This is a notice in the drill record. No external message is dispatched. A weaker model cannot inherit permission.

## Learner evidence

Defence 3 recording, personal hours and reflection are pending. The technical snapshot covers synthetic evidence only.
