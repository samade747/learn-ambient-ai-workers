# Step 01 · Sunrise Bakery

Workers: https://ambient-step-01-worker.aiagentixz.workers.dev, https://ambient-step-01-sources.aiagentixz.workers.dev
Resources: Neon ambient-step-01, isolated Worker credentials
Models: recorded plan only

Route: On my own
Hours: learner time unreported

## Decisions

| Decision | Options | Who decided | Reason | Revisit |
|---|---|---|---|---|
| First duties (design call) | Bills alone, or bills plus the private brief | Me | Bills and the private morning brief together, then missing receipts, then close reminders. Selected by the learner during the local build. | Would a missed supplier deadline or an interruption cost Nadia more? |

The level-0 prototype tests only direct questions. The chosen release grants no payment or sending authority.

## Design review

The brief makes normal days useful, but an incorrect payment option has the greatest unseen cost. Keep the brief in the private inbox. Test whether the brief reduces calls to Imran without adding phone interruptions. Reading does not grant sending, rescheduling or payment rights. The buyer has not signed yet. The release decision was recorded after local scaffolding and before any scheduled duty implementation.

## Money check · PKR

- At 08:00 the bank holds 210,000. Paying 84,000 on Thursday before 15:00 leaves 126,000. Keeping Friday on the approved run leaves the same 126,000 before the 120,000 payroll. Either leaves 6,000 after both. Requesting Friday terms changes no agreement by itself.
- At 08:30 the 60,000 oven debit leaves 150,000. Paying on either day leaves 66,000 before payroll, short by 54,000. Both earlier options must be withdrawn. MF-2291 still sits in the Friday run and needs Nadia's decision.
- If Friday's invoice payment is deferred with approval, Friday payroll leaves 30,000. The expected Monday card settlement of 95,000 brings it to 125,000. Only once received would the 84,000 invoice leave 41,000. Ask Asif about Monday. Do not disclose the repair, cash figures or personal appointment.

## Shared benchmark scenarios

Both the product and model benchmarks use reference-day@v1, quiet-01@v1, quiet-02@v1, quiet-11@v1 and crescent-sweets@v1. The three quiet keys share one timeline. Freeze evidence is frozen.sha256. Local SHA-256 checks preceded the first run. The learner's key tag, prior design commit and classmate challenge were not performed. Preserve these files and use a new version for any revised key.

## Rechecked assumptions

Nadia controls payments and outgoing messages. Imran signs entries and the close. During 22:00–07:00 Pakistan time, urgency means a possible bounce, a delivery interruption or a missed books deadline. Dubai is one hour behind Lahore. Gulf Pack's AED invoice is never added to PKR. Private appointments stay outside returned results. Fixtures and recorded plans cannot establish live performance, spend or vendor parity.

## Evidence and outstanding work

Run npm ci, npm run typecheck, npm run build, npm test and npm run evals. The evidence in run.md is local. Step 01 uses the Lab 34 code, a separate MCP service and synthetic identities. No Neon branch, live sign-in integration or public deployment. Hosted endpoints, the learner's signature and buyer co-signature, buyer feedback, a personal reflection, hours and student Git milestones remain open.
