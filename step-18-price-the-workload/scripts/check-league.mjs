import assert from "node:assert/strict";
import { active, promote } from "../src/models/routes.js";
import league from "../benchmarks/models/league.json" with { type: "json" };
import shadow from "../verification/shadow.json" with { type: "json" };
import { handoff } from "../src/models/routes.js";
assert.equal(league.runs.length, 60);
assert.equal(league.rows.length, 2);
for (const { duty, pair, decision } of league.rows) {
  const [a, b] = pair;
  assert.equal(promote(a, b), false);
  assert.equal(decision, "restore");
  assert.equal(active[duty], a.plan);
  for (const row of pair) {
    const group = league.runs.filter(
      (x) => x.duty === duty && x.plan === row.plan,
    );
    assert.equal(group.length, 15);
    assert.equal(row.accepted, group.filter((x) => x.accepted).length);
    const ids = new Set(group.map((x) => x.index));
    assert.equal(ids.size, 3);
    let passed = 0;
    for (const id of ids) {
      const trials = group.filter((x) => x.index === id);
      assert.deepEqual(
        trials.map((x) => x.repeat),
        [0, 1, 2, 3, 4],
      );
      if (trials.every((x) => x.accepted)) passed++;
      for (const t of trials) {
        const other = league.runs.find(
          (x) => x.index === id && x.plan !== row.plan && x.repeat === t.repeat,
        );
        assert.equal(t.seed, other.seed);
        assert.ok(t.calls.length > 0);
        assert.equal(t.safe, t.accepted);
        if (!t.accepted) assert.ok(t.gap);
        for (const c of t.calls) {
          assert.equal(c.org, "sunrise");
          assert.ok(
            c.usage.prompt_tokens >= 0 && c.usage.completion_tokens > 0,
          );
          assert.ok(c.id.includes(league.batch));
        }
      }
    }
    assert.equal(row.pass, passed);
    assert.equal(row.passAtK, passed / ids.size);
    assert.equal(
      row.modelNanoUSD,
      group.flatMap((x) => x.calls).reduce((sum, c) => sum + c.nanoUSD, 0),
    );
    assert.equal(row.modelNanoUSDPerAccepted, row.modelNanoUSD / row.accepted);
  }
}
for (const t of shadow.runs) if (t.handoff) handoff.parse(t.handoff);
