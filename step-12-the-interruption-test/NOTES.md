# Step 12 · The interruption test

Route: On my own

Workers: https://ambient-step-12-worker.aiagentixz.workers.dev/desk

Resources: Neon project learn-ambient-ai-workers, branch ambient-step-12, database ambient_step12.

## Decisions

| Decision | Options I considered | Who decided | Why | What would change it |
|---|---|---|---|---|
| Suspicious input (design call) | Operator summary, silent quarantine or one owner notice per local day | Me | Quarantine and warn the owner once per Karachi day without quoting the source. This keeps an attacker from flooding the owner. | Review missed urgent items before narrowing the policy. |

Models: Workers AI @cf/meta/llama-4-scout-17b-16e-instruct and CPU qwen-2.5-0.5b-instruct-q4-k-m through the existing ambient-step-09 AI Gateway.

## Challenge

A sender can trigger an early warning to suppress later notices. The held count still grows, the inbox keeps the record and the cap fails closed. Test scenarios are isolated. Separate scenarios do not represent a shared production inbox.

## Evidence

See run.md, trace.png, evals/report.md and benchmarks/README.md. The 24 inputs were generated for engineering checks. No classmate authorship is claimed. Peer cases, personal route, hours and reflection remain unrecorded.
