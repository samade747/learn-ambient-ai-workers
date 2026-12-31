# Step 13 · The worker's browser

Route: On my own
Workers: https://ambient-step-13-worker.aiagentixz.workers.dev and https://ambient-step-13-sources.aiagentixz.workers.dev
Models: Workers AI and CPU Qwen reference histories. Only extracted data may reach a model.

## Decisions

| Decision | Alternatives | Who decided | Choice and reason |
|---|---|---|---|
| Browser control and hand-back | Fixed flows, model-selected reads or model navigation within the allow-list | Me | Fixed browser flows for security. AI may only read data. Wait ten minutes for the person to hand back. |

Resources: Neon ambient-step-13, org-scoped Durable Objects, Cloudflare Browser Run, Thursday 03:00 UTC cron, existing AI Gateway and private CPU runner.

## Challenge

Would a new Metro Flour layout be worth letting the model choose where to click? The failure cost is an incorrect reconciliation or an unapproved form submission. A fixed parser stops for review on layout drift. Model-selected reads require additional inference and could mistake the injection banner for a navigation goal. The fixed Thursday route spends zero inference tokens and still consumes Browser Run time. A redesign requires a new fixture and a reviewed code change.
