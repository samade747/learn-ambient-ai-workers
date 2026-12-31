# Step 14 · The worker's computer

Route: On my own
Workers: https://ambient-step-14-worker.aiagentixz.workers.dev and https://ambient-step-14-sources.aiagentixz.workers.dev
Resources: Neon ambient-step-14. Cloudflare Containers and R2 pending account enablement.
Models: Workers AI Llama 4 Scout and CPU Qwen 2.5 0.5B via AI Gateway

## Decisions

|Decision|Alternatives|Who decided|Choice and reason|
|---|---|---|---|
|Execution and retention|Fixed jobs only or read-only custom analysis with fixed final figures|Me|Flexible analysis ke liye free-form reads, final figures ke liye fixed scripts, R2 mein 7 din, 2 minute idle limit. If unavailable, alert Imran once and withhold the workbook.|

## Challenge

Can a hidden PDF instruction turn a flexible read into a change to the books? Analysis accepts only a bounded read-only SQL expression over copied rows in memory. Its response is never a source of workbook totals. Imran can reproduce the final workbook from a versioned export and the checked-in job. A machine forgotten for a 30-day month could consume 43,200 idle minutes. The two-minute guard is a backstop to immediate teardown.
