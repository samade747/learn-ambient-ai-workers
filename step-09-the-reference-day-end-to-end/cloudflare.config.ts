// The lab's Cloudflare settings, in TypeScript. The Cloudflare CLI (cf 1.0) reads this file, and so
// do the tests: vitest.config.ts passes config: true to Cloudflare's Vitest plugin.
import { bindings, defineConfig, exports } from "cf/config";

// Durable Object and Workflow bindings name the Worker that exports the class: this one.
const worker = "ambient-step-09-worker";

export default defineConfig({
  worker: {
    name: worker,
    entrypoint: "src/worker.ts",
    compatibilityDate: "2026-12-29",
    env: {
      OAUTH_KV:bindings.kv({id:"1d2b5b8e84ce4f199e0b2b99e52e0da3"}),
      TIMELINE:bindings.queue({name:"ambient-step-09-timeline"}),
      APPROVAL_WAIT:bindings.durableObject({worker,exportName:"ApprovalWait"}),
      ...(process.env.STEP09_DEPLOY_AI === "yes" ? { AI: bindings.ai({}) } : {}),
      SOURCES: bindings.worker({ worker: "ambient-step-09-sources" }),
      INVOICES: bindings.queue({ name: "ambient-step-09-invoices" }),
      COORDINATOR: bindings.durableObject({
        worker,
        exportName: "Coordinator",
      }),
      RECONCILE: bindings.workflow({
        name: "ambient-step-09-reconcile",
        worker,
        exportName: "Reconcile",
      }),
      // MODEL picks the recorded answers: "haiku" or "economy". Secrets (APPROVAL_SECRET, DATABASE_URL)
      // are set with `npx cf workers secrets update <NAME>`, never written here.
      MODEL: bindings.text("haiku"),
      AP_WORKER: bindings.durableObject({ worker, exportName: "ApWorker" }),
      LEDGER: bindings.durableObject({ worker, exportName: "Ledger" }), // the test ledger (src/ledger.ts)
      RECORDS: bindings.durableObject({ worker, exportName: "Records" }), // the local stand-in for Postgres (src/db.ts)
    },
    // Each Durable Object class the Worker exports, with SQLite storage, and each Workflow class.
    // This replaces Wrangler's "migrations" list: cf works out the migration when it deploys.
    exports: {
      ApprovalWait:exports.durableObject({storage:"sqlite"}),
      Reconcile: exports.workflow({ name: "ambient-step-09-reconcile" }),
      Coordinator: exports.durableObject({ storage: "sqlite" }),
      ApWorker: exports.durableObject({ storage: "sqlite" }),
      Ledger: exports.durableObject({ storage: "sqlite" }),
      Records: exports.durableObject({ storage: "sqlite" }),
    },
  },
});
