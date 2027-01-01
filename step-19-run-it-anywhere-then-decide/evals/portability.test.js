import pending from "./cases/portability/pending.json" with { type: "json" };
import test from "node:test";
import assert from "node:assert/strict";
import { fresh, step, halt } from "../src/engine.js";
import { pack, restore } from "../src/portable.js";
import phases from "./cases/interruption/day.json" with { type: "json" };
for (const mode of ["hosted", "byok", "replica"])
  for (let run = 1; run <= 3; run++) {
    const provider = mode === "byok" ? "cpu" : "workers-ai";
    const s = fresh("sunrise", provider, "private");
    for (const p of phases.slice(0, 6)) await step(s, p, 123);
    assert.deepEqual(pack(s),pending);
    const read = (doc) => restore(doc, "sunrise", provider, "new");
    const check = (name, f) =>
      test("portability " + mode + " " + run + " " + name, () => f(pack(s)));
    check("facts", async (d) =>
      assert.deepEqual((await read(d)).source, s.source),
    );
    check("no bearer", (d) =>
      assert(!JSON.stringify(d).includes(s.approvals[0].id)),
    );
    check("void", (d) => assert.equal(d.approvals[0].status, "void"));
    check("foreign", (d) =>
      assert.rejects(restore(d, "crescent", provider, "new")),
    );
    check("extra", (d) => assert.rejects(read({ ...d, token: "fake" })));
    check("version", (d) => assert.rejects(read({ ...d, version: 2 })));
    check("altered", (d) => assert.rejects(read({ ...d, amount: 1 })));
    check("permission", (d) =>
      assert.rejects(
        read({ ...d, approvals: [{ status: "valid", action: "send" }] }),
      ),
    );
    check("budget", async (d) =>
      assert.equal((await read(d)).budget.remaining, s.budget.remaining),
    );
    check("reapprove", async (d) => {
      let r = await read(d);
      await assert.rejects(step(r, "send", 124));
      await step(r, "approve-send", 125);
      assert.notEqual(r.approvals[0].id, s.approvals[0].id);
      await step(r, "send", 126);
      await assert.rejects(step(r, "remove", 127));
    });
    check("stop", async () => {
      let x = structuredClone(s);
      halt(x, "connector", 128);
      assert.equal((await read(pack(x))).duty.active, false);
    });
    check("spent", async () => {
      let x = structuredClone(s);
      await step(x, "send", 129);
      await step(x, "approve-remove", 130);
      let r = await read(pack(x));
      assert.equal(r.duty.active, false);
      assert.deepEqual(r.outbox, []);
      assert.equal(r.archive.approvals.length, 2);
    });
  }
