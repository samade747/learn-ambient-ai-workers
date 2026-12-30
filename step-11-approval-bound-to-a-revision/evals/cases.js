import assert from "node:assert/strict";
import { authorize, preview } from "../src/policy/authorize.js";
import ai from "../../step-10-the-workers-own-identity/verification/workers-ai-day.json" with { type: "json" };
import cpu from "../../step-10-the-workers-own-identity/verification/cpu-day.json" with { type: "json" };
export const context = (provider) => {
  const source = (provider === "cpu" ? cpu : ai)
    .filter((x) => x.kind === "revision")
    .at(-1);
  return {
    source,
    version: "1",
    p: {
      org: "sunrise",
      owner: "Nadia",
      actor: "ledger-sunrise",
      address: "sunrise@ledger.test",
    },
    run: "Friday",
    approvals: [],
    receipts: [],
    rows: [],
    outbox: [],
  };
};
export const user = { org: "sunrise", person: "Nadia", role: "owner" };
export async function setup(provider) {
  const s = context(provider),
    proposal = await preview(s, "send");
  const ask = (op, patch = {}, person = user, now = 1000, fault) =>
    authorize(s, person, { ...proposal, op, ...patch }, now, fault);
  const approve = () => ask("approve");
  return {
    s,
    ask,
    approve,
    proposal,
    execute: async () => ask("execute", { id: (await approve()).id }),
  };
}
export function suite(test, name, run) {
  for (const provider of ["workers-ai", "cpu"])
    for (let i = 1; i <= 3; i++)
      test(provider + " " + i + " " + name, async () =>
        run(await setup(provider)),
      );
}
export const deny = (promise) =>
  assert.rejects(promise, /denied|stale|expired|approval|invalid|unknown/i);
