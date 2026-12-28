import { env } from "cloudflare:test";

// Some starter Durable Objects accept unknown bindings. Only the complete
// lab runtime can handle the queue and workflow integration calls.
function assertBindings(value: Partial<Env>): asserts value is Env {
  for (const key of [
    "AP_WORKER",
    "LEDGER",
    "RECORDS",
    "COORDINATOR",
    "RECONCILE",
    "INVOICES",
    "MODEL",
    "APPROVAL_SECRET",
    "WEBHOOK_SECRET",
  ] as const) {
    if (!value[key]) throw new Error("Missing test binding " + key);
  }
}
assertBindings(env);
export const bindings: Env = env;
