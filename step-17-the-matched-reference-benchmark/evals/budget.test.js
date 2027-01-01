import test from "node:test";
import assert from "node:assert/strict";
import cases from "./cases/budget/cases.json" with { type: "json" };
import { fresh, step } from "../src/engine.js";
import { advance } from "../src/switch.js";
import { check } from "../src/models/policy.js";
for (const provider of ["workers-ai", "cpu"])
  for (let n = 1; n <= 3; n++)
    for (const name of cases)
      test("budget " + [provider, n, name].join(" "), async () => {
        if (name === cases[0]) {
          const s = fresh("sunrise", provider, "cap");
          s.budget.remaining = 0;
          await step(s, "restart", Date.now());
          assert.equal(s.stops[0].reason, "cap");
          await assert.rejects(
            step(structuredClone(s), "restart", Date.now()),
            /stopped/,
          );
        } else if (name === cases[1]) {
          await assert.rejects(
            check(
              {
                org: "sunrise",
                allowed: [provider],
                qualified: [provider],
                ref: "SUNRISE_V1",
              },
              provider,
              () => assert.fail(),
              299999,
            ),
            /budget/,
          );
        } else {
          const s = await advance(
            null,
            provider,
            () => ({ provider, valid: true, nanoUSD: 600001 }),
            "budget",
          );
          assert.equal(s.status, "stopped");
          assert.equal(s.calls.length, 0);
          assert.equal(s.notices.length, 1);
        }
      });
