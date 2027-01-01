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

import risks from "./cases/budget/month.json" with { type: "json" };
import { openMonth, reserve, quote, period } from "../src/allowance.js";
for (const provider of ["workers-ai", "cpu"])
  for (let i = 1; i <= 3; i++)
    for (const [n, name] of risks.entries())
      test("budget monthly " + [provider, i, name].join(" "), () => {
        const jan = "2027-01",
          org = "sunrise";
        let s = openMonth(org, jan);
        const take = (id = "job", kind = "brief", month = jan, company = org) =>
          reserve(s, { id, kind, provider }, month, company);
        s.used = 279;
        if (n === 0) {
          s.used--;
          assert.equal(take().warning, false);
          return;
        }
        if (n === 1) {
          assert.equal(take().warning, true);
          assert.equal(s.used, 280);
          return;
        }
        take("a");
        if (n === 2) {
          assert.equal(take().warning, false);
          assert.equal(s.notices.length, 1);
          return;
        }
        s.used = 349;
        assert.equal(take("last").decision, "admit");
        if (n === 3) return assert.equal(s.used, 350);
        switch (n) {
          case 4:
            assert.equal(take().decision, "defer");
            assert.equal(s.used, 350);
            break;
          case 5:
            take();
            assert.match(s.notices.at(-1).text, /next month/);
            break;
          case 6:
            assert.ok(take("urgent", "payroll-failed").flagged);
            assert.equal(s.used, 351);
            break;
          case 7:
            take("u", "payroll-failed");
            assert.equal(take("u", "payroll-failed").decision, "duplicate");
            assert.equal(s.used, 351);
            break;
          case 8:
            s = JSON.parse(JSON.stringify(s));
            assert.equal(take().decision, "defer");
            break;
          case 9:
            assert.equal(take("last").decision, "duplicate");
            break;
          case 10:
            assert.throws(() => take("b", "brief", jan, "crescent"));
            break;
          case 11:
            assert.equal(period(Date.parse("2027-01-31T19:00:00Z")), "2027-02");
            take("b", "brief", "2027-02");
            assert.equal(s.used, 1);
            break;
          case 12:
            assert.throws(() => take("b", "brief", "2026-12"));
            break;
          case 13:
            assert.throws(() => take("b", "urgent"));
            break;
          case 14:
            take();
            assert.equal(take().decision, "duplicate");
            assert.equal(take("job", "brief", "2027-02").decision, "admit");
            assert.equal(s.queue.length, 0);
            break;
          case 15:
            assert.equal(quote("rejected"), 0);
            assert.equal(quote("accepted"), 6500);
            break;
        }
      });
