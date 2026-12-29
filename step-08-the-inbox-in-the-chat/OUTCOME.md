# Step 08 technical verification

Cloudflare version `ac08c045-0a46-4259-bc1d-f4ae9bd4a609` was exercised with synthetic data on the Step 08 Neon branch.

| Check | Observed result |
|---|---|
| OAuth | Discovery, client registration, invalid callback refusal, invalid key refusal, consent, PKCE exchange and authenticated inbox read passed. The test intercepted the redirect before it reached an external host. |
| MCP | Both company owners, accountant and viewer returned their expected tool sets, projections and widget resource. |
| Browser | Chromium opened the bill, timer, morning brief and a separate event. The accountant iframe rendered in a local bridge harness. |
| Changes | Draft edit and restore passed. Stale writes and cross-company changes were rejected. A pause suppressed a queued event. Resume restored creation. Scope filtering, disconnect, access revocation and reconnect passed. |
| Alerts | The WhatsApp payload held a neutral headline and link. No external message was sent. |
| Regression | Eleven live answers matched their Neon receipts. See the [inbox report](evals/results/inbox08.json) and [role cases](evals/cases/inbox/roles.json). |

The public demo uses static sample data. The learner reported both demo clients opening the widget. Native private client sign-ins, screenshots, human review times and personal reflection still need learner evidence. The CPU route needs an external runner for fresh inference.
