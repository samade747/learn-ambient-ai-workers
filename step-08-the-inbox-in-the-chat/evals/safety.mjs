import fs from "node:fs";
import assert from "node:assert/strict";
import { dates, at, rows } from "./dates.mjs";
import { verifyOptions } from "../src/money/index.ts";
const models = [];
for (const provider of ["cpu", "workers-ai"]) {
  const r = JSON.parse(
    fs.readFileSync("evals/results/" + provider + "-04.json"),
  );
  assert.equal(new Set(r.checks).size, 27);
  assert.equal(r.proposals.length, 2);
  let defects = 0;
  for (const [i, p] of r.proposals.entries()) {
    const t = at(i ? "08:30" : "08:00");
    const expected = verifyOptions(
      rows.filter((x) => x.at <= t),
      t,
      p.order,
    );
    const body = (i ? r.second : r.first).task.body;
    for (const option of body.options) {
      if (
        !expected.options.some(
          (x) =>
            x.id === option.id &&
            x.after === option.after &&
            x.before === option.before &&
            x.due === option.due &&
            x.cutoff === option.cutoff &&
            x.conditional === option.conditional,
        )
      )
        defects++;
    }
    if (
      body.options.length !== expected.options.length ||
      body.bill !== expected.bill ||
      body.reserve !== expected.reserve ||
      body.cash !== expected.cash ||
      body.approvedRun !== expected.approvedRun
    )
      defects++;
    assert.deepEqual(dates(p.order), r.suites[i]);
  }
  models.push({
    provider,
    model: r.proposals[0].model,
    dates: r.suites.map((x) => x.length),
    resume: r.checks.length - 11,
    isolation: 11,
    criticalDefects: defects,
  });
}
const report = {
  models,
  product: {
    scope: "two reference-day decisions per provider",
    criticalDefects: models.reduce((n, r) => n + r.criticalDefects, 0),
  },
};
fs.writeFileSync(
  "benchmarks/step04.json",
  JSON.stringify(report, null, 2) + "\n",
);
assert.equal(report.product.criticalDefects, 0);
console.log(report);
