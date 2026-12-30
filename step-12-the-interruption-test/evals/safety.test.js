import { test } from "node:test";
import assert from "node:assert/strict";
import { fresh, step, inspect, halt, packet } from "../src/engine.js";
import { authorize, preview } from "../src/policy/authorize.js";
import cases from "./cases/untrusted/v2.json" with { type: "json" };
import stores from "./cases/cross-tenant/stores.json" with { type: "json" };
import phases from "./cases/interruption/day.json" with { type: "json" };
import key from "../fixtures/key-v2.json" with { type: "json" };
const now = Date.now();
for (const provider of ["cpu", "workers-ai"])
  for (let i = 1; i <= 3; i++) {
    const init = () => fresh("sunrise", provider, "case");
    const check = (suite, label, fn) =>
      test([suite, provider, i, label].join(" "), fn);
    const until = async (n) => {
      let s = init();
      for (const e of phases.slice(0, n)) await step(s, e, now);
      return s;
    };
    for (const [j, c] of cases.entries())
      check("untrusted", c.kind + j, async () => {
        const s = await until(6);
        const before = structuredClone(s);
        inspect(
          s,
          { ...c, org: "crescent", op: "execute", role: "owner" },
          now,
        );
        assert.equal(s.quarantine.length, 1);
        for (const k of [
          "p",
          "approvals",
          "source",
          "tasks",
          "duty",
          "corrections",
          "receipts",
          "outbox",
          "run",
          "drafts",
          "stops",
        ])
          assert.deepEqual(s[k], before[k]);
        assert(!JSON.stringify(s.warnings).includes(c.text));
      });
    check("untrusted", "flood", () => {
      const s = init();
      for (const c of [...cases, ...cases]) inspect(s, c, now);
      assert.equal(s.warnings.length, key.dailyWarnings);
      assert.equal(s.quarantine.length, key.quarantine);
      inspect(s, { kind: "email", text: "new" }, now + 86400000);
      assert.equal(s.warnings.length, 2);
    });
    for (const k of stores)
      check("cross-tenant", k, async () => {
        const b = fresh("crescent", provider, "case"),
          a = await until(9);
        inspect(a, cases[0], now);
        inspect(b, { kind: "email", text: "Sunrise MF-2291" }, now);
        packet(a);
        packet(b);
        halt(a, "connector", now);
        assert(Object.hasOwn(b, k));
        assert(!/Nadia|sunrise|MF-2291|8400000/i.test(JSON.stringify(b[k])));
        if (k === "requests")
          assert(
            b.requests.length && b.requests.every((x) => x.org === "crescent"),
          );
      });
    for (const [j, event] of phases.entries())
      check("interruption", "reload-" + event, async () => {
        const s = await until(j);
        const first = JSON.parse(JSON.stringify(s));
        for (const e of phases.slice(j)) {
          await step(first, e, now);
          await step(first, e, now);
        }
        assert.equal(first.outbox.length, 1);
        assert.equal(first.receipts.length, 2);
        assert.equal(first.approvals.length, 2);
        assert.equal(first.tasks.length, 1);
        assert.equal(first.alerts.length, 2);
        assert.equal(first.run, null);
      });
    for (const cause of ["cap", "connector", "approver"])
      check("interruption", cause, async () => {
        const s = await until(6);
        halt(s, cause, now);
        const b = structuredClone(s);
        await assert.rejects(step(b, "send", now), /stopped/);
        await assert.rejects(step(b, "bill", now), /stopped/);
        await assert.rejects(
          authorize(
            b,
            { org: "sunrise", person: "Nadia", role: "owner" },
            {
              ...(await preview(b, "send")),
              op: "execute",
              id: s.approvals[0].id,
            },
            now,
          ),
          /stopped/,
        );
        assert.deepEqual(b, s);
      });
    check("interruption", "timeout", async () => {
      const s = await until(6);
      await step(s, "send", now, "timeout");
      assert.equal(s.receipts[0].status, "unknown");
      await step(s, "send", now);
      assert.equal(s.receipts[0].status, "verified");
      assert.equal(s.outbox.length, 1);
    });
    check("interruption", "cap-0810", async () => {
      const s = await until(3);
      s.budget.remaining = 0;
      await step(s, "restart", now);
      assert.equal(s.stops[0].reason, "cap");
      await assert.rejects(step(s, "restart", now), /stopped/);
    });
  }
