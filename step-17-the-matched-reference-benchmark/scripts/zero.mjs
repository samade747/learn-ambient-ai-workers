import assert from "node:assert/strict";
import outbound from "../verification/outbound.json" with { type: "json" };
import gateway from "../verification/gateway.json" with { type: "json" };
import live from "../verification/live15.json" with { type: "json" };
export function verify(log) {
  assert.equal(log.start, outbound.start);
  assert.equal(log.end, outbound.end);
  assert.ok(Date.parse(log.start) < Date.parse(log.end));
  const ids = [];
  for (const { org, id, at, provider, success } of log.rows) {
    assert.ok(
      Date.parse(at) >= Date.parse(log.start) &&
        Date.parse(at) <= Date.parse(log.end),
    );
    assert.ok(org && id);
    if (org === "sunrise") {
      assert.equal(provider, "workers-ai");
      if (log === gateway) assert.equal(success, true);
      ids.push(id);
    }
  }
  assert.deepEqual(ids, ["live15-control", "live15-end"]);
}
for (const log of [outbound, gateway]) {
  verify(log);
  assert.throws(() =>
    verify({
      ...log,
      rows: [
        ...log.rows,
        { ...log.rows[0], provider: "cpu", id: "unexpected" },
      ],
    }),
  );
}
for (let i = 1; i <= 3; i++) {
  const x = live["ban-" + i + "-resume-200"];
  assert.equal(x.reason, "prohibited");
  assert.equal(x.notices.length, 1);
  assert.equal(x.calls.length, 1);
  for (let j = 0; j < 4; j++) {
    const key = "pair" + j + "-" + i;
    const a = live[key + "-draft-200"],
      b = live[key + "-resume-200"];
    assert.notEqual(a.instance, b.instance);
    assert.deepEqual(a.checkpoint, b.checkpoint);
    assert.equal(b.status, "complete");
    assert.equal(b.calls.length, 2);
    assert.ok(b.calls.every((x) => x.valid));
    assert.equal(b.summary.balance, 41000);
    assert.equal(live[key + "-resume-409"].error, "conflict");
  }
}
