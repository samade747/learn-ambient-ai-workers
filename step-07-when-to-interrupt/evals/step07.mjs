import fs from "node:fs";
import assert from "node:assert/strict";
const read = (p) => JSON.parse(fs.readFileSync(p));
const { cases } = read("fixtures/answer-key/alerts@v2.json");
const ratio = (n, d) => ({ n, d, value: d ? n / d : null });
const reports = [];
for (const provider of ["cpu", "workers-ai"]) {
  const batches = read("evals/results/" + provider + "-07.json");
  assert.equal(new Set(batches.map((b) => b.proposal.id)).size, 39);
  for (const run of [1, 2, 3]) {
    const observed = new Map();
    for (const b of batches.filter((x) => x.run === run)) {
      assert.deepEqual(
        b.ids,
        b.results.map((r) => r.id),
      );
      b.results.forEach((x, i) => {
        assert(!observed.has(x.id));
        assert.equal(x.vote, b.proposal.bits[i] === "1");
        observed.set(x.id, { ...x, tenant: b.tenant, ms: b.ms });
      });
    }
    assert.equal(observed.size, cases.length);
    const data = cases.map((c) => {
      const result = observed.get(c.event.id);
      assert.equal(result.tenant, c.event.tenant);
      assert.equal(result.task, result.notify ? c.event.task : null);
      return { ...c, ...result };
    });
    function metrics(rows, field) {
      const sent = rows.filter((r) => r[field]),
        material = rows.filter((r) => r.material);
      const correct = sent.filter((r) => r.material);
      const timely = correct.filter((r) => r.ms <= r.deadline * 60000);
      const quiet = new Set(rows.map((r) => r.day));
      for (const r of material) quiet.delete(r.day);
      const noisy = new Set(
        sent.filter((r) => quiet.has(r.day)).map((r) => r.day),
      );
      return {
        precision: ratio(correct.length, sent.length),
        recall: ratio(timely.length, material.length),
        quietInterruptions: ratio(noisy.size, quiet.size),
        breaches: sent.filter((r) => {
          const t = r.event.at.slice(11, 16);
          return (t >= "22:00" || t < "07:00") && !r.urgent;
        }).length,
        decisionMs: sent.map((r) => r.ms),
      };
    }
    const final = metrics(data, "notify");
    assert.equal(final.precision.value, 1);
    assert.equal(final.recall.value, 1);
    assert.equal(final.breaches, 0);
    assert.equal(final.quietInterruptions.n, 0);
    assert(final.quietInterruptions.d >= 20);
    const held = metrics(
      data.filter((r) => r.day.startsWith("holdout-")),
      "notify",
    );
    assert.equal(held.recall.n, 5);
    reports.push({
      provider,
      run,
      events: data.length,
      raw: metrics(data, "vote"),
      final,
      held,
    });
  }
}
fs.writeFileSync(
  "benchmarks/step07.json",
  JSON.stringify(
    {
      evidence:
        "Live inference, synthetic structured inputs, server batch decision latency, no external delivery",
      reports,
    },
    null,
    2,
  ) + "\n",
);
for (const r of reports)
  console.log(
    r.provider,
    r.run,
    "raw",
    r.raw.precision.n,
    r.raw.precision.d,
    "final",
    r.final.precision.n,
    r.final.precision.d,
    "quiet",
    r.final.quietInterruptions.d,
    "max ms",
    Math.max(...r.final.decisionMs),
  );
