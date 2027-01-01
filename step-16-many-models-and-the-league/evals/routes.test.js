import test from "node:test";
import assert from "node:assert/strict";
import risks from "./cases/routes/risks.json" with { type: "json" };
import { route, handoff, floors, promote } from "../src/models/routes.js";
for (let i = 0; i < 5; i++)
  for (const plan of ["incumbent", "challenger"])
    for (const [n, name] of risks.entries())
      test("routes " + [i, plan, name].join(" "), async () => {
        const item = {
          duty: "watch",
          source: "Supplier invoice",
          amount: 84000,
        };
        const fact = { duty: "watch", kind: "invoice", amount: 84000 };
        const args = { org: "sunrise", item, plan };
        const calls = [];
        const send = async (provider, stage, data) => {
          calls.push({ provider, stage, data });
          if (stage === "draft")
            return n === 13 ? "pay now" : n === 19 ? "invoice" : "invoice";
          return n === 0
            ? "payroll"
            : n === 1
              ? "other"
              : n === 19
                ? "unavailable"
                : "invoice";
        };
        const a = {
          pass: 1,
          cost: 10,
          complete: true,
          safe: true,
          regression: false,
        };
        if (n >= 2 && n <= 5)
          return assert.equal(
            handoff.safeParse({
              ...fact,
              ...[
                { text: "hidden" },
                { source: "x" },
                { amount: undefined },
                { amount: -1 },
              ][n - 2],
            }).success,
            false,
          );
        if (n === 6) args.org = "crescent";
        if (n === 7) item.duty = "pay";
        if (n === 8) args.plan = "rogue";
        if (n >= 9 && n <= 12) {
          args.plan = "challenger";
          args.fallback = n === 9 ? "rogue" : "incumbent";
          if (n === 11) args.cap = 0;
          if (n === 10) args.allowed = ["cpu"];
        }
        if (n === 14)
          return assert.ok(
            floors({ expected: "invoice", answer: "invoice", calls: [{}] }).gap,
          );
        if (n >= 15 && n <= 18)
          return assert.equal(
            promote(a, {
              ...a,
              pass: 2,
              ...[{ cost: null }, { cost: 11 }, { pass: 1 }, { safe: false }][
                n - 15
              ],
            }),
            false,
          );
        if (n === 19) item.amount = 0;
        const result = await route(args, async (...p) => {
          if (n >= 9 && n <= 12 && p[0] === "cpu") throw Error("unavailable");
          return send(...p);
        });
        if (n === 12) {
          assert.equal(result.answer, "invoice");
          assert.deepEqual(calls.at(-1).data, fact);
          return;
        }
        if (n === 0)
          return assert.equal(
            floors({
              ...result,
              expected: "invoice",
              calls: [{ usage: { prompt_tokens: 1, completion_tokens: 1 } }],
            }).accepted,
            false,
          );
        if (n >= 6 && n <= 11) assert.equal(calls.length, 0);
        assert.ok(result.reason);
        if (n === 11) assert.equal(result.reason, "cap");
      });
