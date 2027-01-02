# Step 00 · Readiness record

Route: On my own
Hours: learner time unreported

This is the historical readiness snapshot. The audit restored the files and verified hosted runs in later steps. See Step 01 for the first deployment and Step 10 for both live model paths.

Checked 23 December 2026 UTC. The entry route is Learn MCP Step 21 plus the Brightline accounts payable desk from Labs 33 and 34. The Academy fork currently shows Step 04.

## Five checks

1. **Platform · measured locally.** Learn MCP tag `step-21-done`, commit `4e1004a`. Ran `npm test -- test/tenancy/cross-tenant.test.ts` in a disposable copy of step-21-capstone-mcp-app. **9/9 passed** against local PostgreSQL with two companies on the same shared tier and the non-bypass app_connector role. This corrects the earlier assumption about two databases. The first run lacked permission to use the stock movement sequence. Migration 0001 grants sequence usage before 0002 creates the sequences. Reapplying the original grant after all six migrations fixed the local setup. Step 21 itself was unchanged. Hosted sign-in, external connectors, channels and Neon were not verified here.
2. **Worker · measured locally.** In `learn-mcp/brightline-lab-ch34`, `npm test -- --maxWorkers=2 --disableConsoleIntercept` passed 36/36 including the Haiku recorded golden set at 5/5. The previous economy run scored 4/5, missing the mismatch question. Run `npm run golden -- --disableConsoleIntercept` for the standalone score. Installed versions were agents 0.35.0, @earendil-works/pi-durable 1.8.0 and @earendil-works/pi-ai 1.8.0. No Pi upgrade needed. Lab 34 registers its conversation provider at src/worker.ts line 42 and reserves at line 56. The recorded response is selected in src/recorded.ts line 68. The separate reconciliation lookup in src/reconcile.ts line 136 follows the reservation at line 127. Step 01 moves both recording paths into src/models.
3. **Workspace · measured locally.** Node 24.22.3 and Codex. Work-checker self-test 60/60. Practice-questions self-test 37/37. Git ignores .env and .dev.vars. No credentials copied. The fork now has a published Step 00 snapshot and tag. Automation performed the Git operations. Personal GitHub Desktop practice remains unverified.
4. **Budgets · learner reported.** The learner confirmed Cloudflare, Neon and OpenAI spending limits or alerts. No dashboard evidence or Gateway connectivity test was supplied. A notification alone cannot enforce a hard cap. The local run calls no paid model.
5. **Reference products · learner reported.** On 23 December the learner confirmed access to both Claude Duet and OpenAI Dots using synthetic accounts. Plan, country and readiness of the separate test mailbox, calendar and CSV folder have not been verified. No product trial or matched score is claimed.

## Market map

Documented on 23 December 2026 from [Duet](https://claude.com/product/claude-duet), [Anthropic's overview](https://claude.com/resources/articles/claude-duet) and [Introducing dots](https://openai.com/index/introducing-dots/). The right column is a plan, not measured parity.

| Function | Claude Duet | OpenAI Dots | Ledger Desk |
|---|---|---|---|
| Persistent work | Ongoing thread and channels | Work continues between chats | Duties 05 and triggers 06 |
| Daily preparation | Morning brief and meeting prep | Scheduled or background checks | Brief 05–09. Meeting prep is a gap |
| Interruptions | Surfaces time-sensitive issues | Checks in on important changes | 07 and 12 |
| Activity history | Tasks and channels | Activity view | Inbox 08 |
| Connected apps | Mail, calendar, chats and files | Apps and plugins | Four read-only sources 01. Broad app coverage is a gap |
| Permission rules | User rules and checks for higher risk | Custom Rules allow, require approval or block | 05, 10 and 11 |
| Safety review | Action classifier | Auto-review | Code checks 04 and 11. Independent general reviewer is a gap |
| Browser | Browser with user takeover | Cloud browser with user control | 13 |
| Cloud computer | Separate workspace | Separate computer per dot | 14 |
| Local computer | Optional Chrome or Mac access | Optional device connections | Gap. No local account access |
| Memory | Retains context across work | Learns from feedback | Tenant records 04–05. Open-ended personal learning is a gap |
| Delegation | Claude Code sessions | Codex and Work tasks | Lab 34 delegates a fixed Workflow. General coding delegation is a gap |
| Model selection | Vendor-managed | Can use different models across work | 03, 15 and 16 |
| Sensitive actions | Checks important messages and payments | Permission checks and safety boundaries | 11 restricts exact revisions to sandbox actions |
| Access | Pro, Max, Ultra and Team listed | **Changed** on 14 December. Plus, Pro, all Business plans globally and Enterprise enabled by default | 02 and 17 record actual access separately |

## First provider catalog

Documented prices in USD per million uncached input and output tokens, checked 23 December 2026. [Workers AI price table](https://developers.cloudflare.com/workers-ai/platform/pricing/) and linked model specifications. Structured means the model page lists a schema response format or explicitly supports structured outputs. Live qualification remains in Step 03.

| Provider and documented model ID | Input | Output | Tools | Structured |
|---|---:|---:|---|---|
| [@cf/meta/llama-3.3-70b-instruct-fp8-fast](https://developers.cloudflare.com/workers-ai/models/llama-3.3-70b-instruct-fp8-fast/) | 0.293 | 2.253 | Yes | Yes |
| [@cf/meta/llama-4-scout-17b-16e-instruct](https://developers.cloudflare.com/workers-ai/models/llama-4-scout-17b-16e-instruct/) | 0.270 | 0.850 | Yes | Yes |
| [@cf/zai-org/glm-4.7-flash](https://developers.cloudflare.com/workers-ai/models/glm-4.7-flash/) | 0.060 | 0.400 | Yes | Yes |
| [OpenAI gpt-5-nano](https://developers.openai.com/api/docs/models/gpt-5-nano) | 0.05 | 0.40 | Yes | Yes |
| [OpenAI gpt-5-mini](https://developers.openai.com/api/docs/models/gpt-5-mini) | 0.25 | 2.00 | Yes | Yes |
| [OpenAI gpt-5](https://developers.openai.com/api/docs/models/gpt-5) | 1.25 | 10.00 | Yes | Yes |

The learner delegated the independent provider choice. OpenAI via AI Gateway offers three documented tool and schema options. Start qualification with gpt-5-mini for a middle price point, then compare the cheaper and higher-priced models under identical scoring rules. No route was promoted.

## Customer hypothesis and learner review

Shops that schedule payroll and supplier payments against the same narrow cash balance have the most to lose from an unseen deadline change. Sunrise illustrates the case. Treat this as a hypothesis to validate in interviews, not a finding from customer discovery.

The following answers still belong to the learner. An acknowledgement has not been counted as a written explanation.

1. What initiates a check when nobody is in chat?
2. When should the assistant stay quiet despite receiving an event?
3. Whose authority can change the payment plan after a supplier email?

## Reflection
Learner hours, personal reflection, two provider fact checks and the learner's own customer discovery paragraph remain open.

## Readiness follow-up

The [illustrated lesson](Step-00-Guide.pdf) is a practice aid. Before claiming readiness, retain redacted evidence that spending limits were in force and record the test-account plan and country. Keep screenshots free of email addresses, account numbers and tokens. The three questions above and personal reflection still require learner responses.
