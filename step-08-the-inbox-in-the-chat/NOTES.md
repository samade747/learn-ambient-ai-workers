# Step 08 notes — The Inbox in the Chat

Route: On my own

Workers: https://ambient-step-08-worker.aiagentixz.workers.dev, https://ambient-step-08-sources.aiagentixz.workers.dev
Resources: Step 08 Neon branch, Cloudflare Queues, Durable Objects, Workflows, OAuth KV
Models: Workers AI Llama 3.3 70B Instruct FP8 Fast and CPU Qwen 2.5 0.5B Instruct Q4_K_M. Inbox reads and edits require no model calls.

## What changed

The private inbox opens a work list. Select an item for the decision, figures, draft and evidence. Only an owner can change drafts and duty settings. See [run instructions](run.md).

## Decisions

| Decision | Options considered | Who decided | Reason | When to revisit |
|---|---|---|---|---|
| Decision first (design call) | Start with the question or lead with the ledger | Me | Cash and payroll explain why earlier options were withdrawn. The owner can leave the item pending or decline without sending. | Reviewers miss the payroll constraint or cannot explain the options within a minute. |
| Role views | Full detail for all or limit by role | Me | Accountants can check figures and draft text. Viewers get status. Only owners see personal notes and controls. | A role needs more evidence to complete its work. |

Codex proposed this design in 8112f45 before implementation. The learner confirmed the decision order and permissions during the audit. This confirmation came after the original build.

## Evidence

[Checks](OUTCOME.md) · [Web view](trace.png) · [Widget harness](mcp-widget.png) · [Inbox results](evals/results/inbox08.json)

## Review sessions

Use three different items with a classmate playing Nadia. Start by opening an item, identify the decision and evidence, then choose the next safe step. Use **Finish timed review**. Record the elapsed seconds and any corrections before leaving the screen. Target 60 seconds. Browser automation is excluded.

| Session | Item | Seconds | Corrections |
|---|---|---|---|
| 1 | | | |
| 2 | | | |
| 3 | | | |

## Reflection

- What I learned:
- What was hard, and how I got past it:
- What I will learn next on my own:
