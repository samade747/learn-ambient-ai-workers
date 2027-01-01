import assert from "node:assert/strict";
import drill from "../verification/allowance.json" with { type: "json" };
import { watching } from "../src/allowance.js";
assert.equal(drill.before.plan.price, watching.price);
assert.equal(drill.before.plan.limit, watching.limit);
assert.equal(drill.before.plan.rejectedClosePKR, 0);
assert.equal(drill.before.status.used, 279);
const pair = [drill.watch, drill.brief];
assert.deepEqual(pair.map((x) => x.status.used).sort(), [280, 281]);
assert.equal(pair.filter((x) => x.status.warning).length, 1);
assert.equal(drill.last.status.used, 350);
assert.notEqual(drill.last.instance, drill.restart.instance);
assert.equal(drill.restart.status.used, 350);
for (const x of [drill.blocked, drill.deferred]) {
  assert.equal(x.code, 202);
  assert.equal(x.status.decision, "defer");
  assert.equal(x.status.used, 350);
  assert.ok(!x.receipt);
}
assert.equal(drill.urgent.status.flagged, true);
assert.equal(drill.urgent.status.used, 351);
assert.equal(
  drill.urgent.status.notices.filter((x) => x.text.includes("80%")).length,
  1,
);
assert.match(drill.urgent.status.notices.at(-1).text, /payroll failure/);
assert.equal(drill.urgentReplay.code, 409);
assert.equal(drill.duplicate.code, 409);
assert.equal(drill.forged.code, 400);
assert.equal(drill.anonymous.code, 401);
assert.equal(drill.other.status.used, 1);
assert.equal(drill.other.status.queue.length, 0);
assert.deepEqual(
  drill.egress.map((x) => x.id.split("-").at(-1)),
  ["brief", "last", "urgent", "watch"],
);
import finalRuns from "../verification/final18.json" with { type: "json" };
assert.equal(finalRuns.length, 4);
for (const { provider, event, expected, response: x } of finalRuns) {
  assert.equal(x.receipt.provider, provider);
  assert.equal(
    x.classification,
    x.receipt.choice === expected ? "verified" : "needs review",
  );
  if (event === "payroll-failed") {
    assert.equal(x.handled, "owner alerted");
    assert.ok(x.status.flagged);
    assert.equal(x.status.notices.at(-1).id, x.receipt.id);
  }
}
