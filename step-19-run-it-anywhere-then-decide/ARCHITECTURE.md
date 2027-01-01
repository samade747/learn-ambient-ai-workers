# Step 19 · Tenant transfer

The authenticated /portable route uses the same Neon tenant transaction as /state. Version 1 only supports the synthetic Sunrise bill book after revision two. It exports the correction, invoice, remaining allowances, stop and effect summaries and void decisions. The target rebuilds the known brief and bill history from frozen fixtures. It creates a new row once, never calls a supplier and locks completed effects for reconciliation. No general ledger migration, origin revocation or signed export is claimed. Treat the file as private. See [limits](RELEASE-REVIEW.md).

# Step 18 · Monthly allowance

Ledger Desk retains the Step 17 Workers, approval policy, model policy and private source binding. The new branch ambient-step-18 uses schema isolation18 and a restricted Neon role. The accepted-close quote in src/allowance.js follows the Academy Step 37 contract. GET /allowance displays it with the authenticated shop's used count, notices and queued identifiers.

The server calculates the month in Pakistan time. A single Neon row per tenant and ledger is updated by conditional sequence number. Concurrent reservations retry stale writes. A trigger writes the usage, warning, queued event or urgent flag before dispatch. Repeated IDs cannot consume another slot. A reservation remains spent on provider failure, protecting the cap across restarts. Each new event needs a stable, unique ID. The isolated rehearsal has its own row.

The monthly unit is one admitted trigger run. The dedicated trigger passes an in-memory single-use permit bound to the tenant, event and provider. Unpaired model requests reserve independently at the port. Multi-call diagnostic flows therefore consume a unit per call. The economics model assumes one logical duty run and prices both stages within it. Historical research drills are not customer billing records.

Scheduled and email triggers reserve before starting. All model calls pass the port's allowed-provider and qualification checks. Private synthetic triggers accept a fixed event type only. Free text cannot declare urgency. A verified payroll-failure fixture creates a durable inbox notice even if the classifier is wrong or unavailable. The owner must still approve each external action separately.

The queue retains identifiers, event kind, month and provider, never model prompts. After rollover the original producer can resubmit the same event with the original context. No automatic queue drain is deployed. Cron remains disabled on the free account. Notices are inbox records, not email or push delivery. The ledger stores event IDs for replay protection and would need archival for long-running deployments.
