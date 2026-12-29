# Step 09 — Private inbox architecture

The web desk and MCP Apps resource share a renderer. The public demo reads a fixed fixture. The private route uses OAuth or a bearer credential. The OAuth provider keeps consent and grants in a dedicated KV namespace. Tokens carry the authorized organization and role. The access key stays out of grant properties.

The database scopes each transaction to one tenant. The work list groups all bill revisions by task, includes the private morning brief for its owner, and lists discovered duty events. Viewer projections omit identifiers and details. Personal calendar reads also check the person and connection state.

Draft changes require the selected task, latest revision and duty sequence. A stale edit fails before commit. The next version contains separate reviews keyed by task. Scope and pause changes require confirmation. Source disconnection blocks subsequent reads and ingestion. The local reconciliation endpoint remains separate from private desk actions.

## Inherited runtime and model boundaries

A caller presents a sandbox bearer credential. The Worker maps it to one bakery and calls that bakery's Lab 34 ApWorker Durable Object. Missing, ambiguous and unknown credentials fail. No tool accepts a tenant argument. The object records a run and reserves the run cap with a per-tenant coordinator. Only a recorded plan is used for level 0. The worker executes its read requests through a private service binding and renders monetary decisions in code.

The separate sources Worker authenticates the caller again and creates a fresh stateless MCP server for each request. Its four read-only tools are mail_search, bank_transactions, calendar_list and documents_read. They filter by tenant, arrival and requested IDs. Private appointments are withheld. Citation URLs recheck the same credentials and simulated time. The clock is a synthetic replay input. Only the sources build includes the Sunrise and Crescent timelines.

The inherited Pi Durable harness, coordinator, SQLite storage, queue and reconciliation Workflow remain regression-tested. The question endpoint uses the existing Durable Object with a deterministic recorded tool plan. It does not make an inference call or enqueue payments. Legacy Lab 34 HTTP controls require the test binding. Production schedules and queue consumers are disabled for Step 03.

The fixtures command validates inputs and builds sources/data.json. npm run architecture checks static imports, side-effect imports, dynamic imports, require calls, provider endpoints and direct AI binding calls. Eight negative probes exercise quote and import variations. The boundary is a static check, not a runtime network firewall.

Run npm ci, npm test, npm run typecheck, npm run build and npm run evals from this folder. The harness creates random local credentials for two Workers. A hosted installation would require distinct matching SUNRISE_KEY and CRESCENT_KEY secrets in both Workers, a verified production identity integration, a new Neon branch and explicit deployment. Never publish the reference-day credentials or use real accounts.

Only src/money/ computes amounts and dates for bill options. Only src/duties/ writes duty definitions, proposals and their audit history. Only src/records/ writes tasks, task_revisions, event_keys and drafts.

## Step 06

The sources Worker sends the signed timeline to ambient-step-09-timeline. The consumer validates the envelope before database access. The trigger store and the tenant-scoped inbox reader access intake.event_keys. The separate Step 04 public tables keep their historical records. Trigger runs, drafts and private inbox entries share a fenced transaction. The provider and replay scenario isolate synthetic experiments. Normal deliveries and their retries share the same stream. The event adapter for discovery submits to the queue, with no direct duty execution from HTTP.

PiHarness.instrument supplies onWake. Use the fake clock only in tests. ApprovalWait persists its wait and a Durable Object alarm. The queue consumer has no in-memory polling loop.

## Step 07

The signed queue uses duty-level interruption settings after model proposals. Only verified sources may establish material risk. The lab replay adapter requires a separate secret and cannot dispatch notifications. Labels and scoring remain outside the deployed bundle. Each alert revision commits with its task link and notification in Neon. The older inbox projection is a separate idempotent write.

## Reference day
Signed source packets enter the timeline queue. Neon scopes event claims by organisation and stream. A two-minute lease lets retries pick up interrupted work. ApprovalWait stores the original instance marker across restarts. Model receipts support independent gateway reconciliation. An owner-confirmed supplier exclusion expires after 30 days and can only narrow the payroll-safe option set.
