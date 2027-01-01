# Provider switch

The Step 15 Worker authenticates the tenant and requires a second drill credential for POST /switch. Only Sunrise can run the synthetic day. Crescent can probe its credential. No caller can supply arbitrary prompts or approval events to this route.

1. Neon stores tenant-scoped books, routing references and outbound attempts in isolation15. The runtime role cannot change routing. A conditional write reserves each phase before inference. A concurrent replay loses the reservation. A crash inside a reserved phase leaves it running for manual inspection to prevent double dispatch.
2. src/switch.js projects the book into revision, verified options and source IDs. Resume checks this projection against stored facts. Only this projection goes into the user message. The original day, permissions, simulated approvals and receipt verification stay in the application. The selected provider is a route parameter at each checkpoint.
3. src/models/port.ts checks policy, qualification and budget in order. It resolves the tenant reference through Secrets Store or uses the Workers AI binding. A second conditional policy read records egress before transport. Both routes use the shared ambient-step-09 gateway. The Qwen bridge needs its independent CPU runner online. A missing runner stops the drill.
4. Both models classify synthetic input. Eight binary flags are required for a valid receipt. This measures transport and structured output reliability. Flag accuracy and financial decisions are outside the switch benchmark. The deterministic engine checks the repair and payroll. Owner approvals in this replay are synthetic fixtures only.
5. The inherited browser session, isolated workbook adapter and sandbox actions remain gated. Paid Containers and R2 are disabled. No production supplier, email or bank connection is used.

The frozen digest list guards the engine, authority matrix, authorization function and simulated connector against edits. CI also checks the two independent log extracts and rejects an injected outbound request in either one.
