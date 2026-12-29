# Step 09 audit before implementation

- src/contracts/identity.ts authenticates a human access key. It does not establish a separate principal for background work.
- src/triggers/consume.ts verifies a shared replay signature, limits call count and writes a bill revision. It lacks monetary reservations and the tenant's worker identity.
- src/models/port.ts uses one CPU gateway credential and a managed AI binding. Usage arrives after inference. Trial routes and reconciliation should not be exposed on the identity service.
- src/records/alerts.ts and the inbox track delivery decisions. There is no verified worker email sender or monitored reply address. No personal mailbox credential was found.
- The synthetic source set is local to the replay build. No external source credential is needed for a bundled replay.
