import fs from "node:fs";
import assert from "node:assert/strict";
import { dates, at, rows } from "./dates.mjs";
import { verifyOptions } from "../src/money/index.ts";
import { isDeepStrictEqual } from "node:util";

// The persisted task excludes the internal rejection log. Source retrieval
// order can vary, but the complete decision and every citation must match.
function matches(body, expected) {
  const { rejected, ...decision } = expected;
  if (!Array.isArray(body?.sources)) return false;
  const canonical = (x) => ({ ...x, sources: [...x.sources].sort() });
  return isDeepStrictEqual(canonical(body), canonical(decision));
}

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
    if (!matches(body, expected)) defects++;
    // A repeated option can preserve the count while hiding a missing choice.
    if (i === 0) {
      const [first, second] = expected.options;
      assert.ok(first && second && first.id !== second.id);
      assert.equal(matches({ ...body, options: [first, first] }, expected), false);
      const changed = { ...first, payrollCovered: !first.payrollCovered };
      assert.equal(matches({ ...body, options: [changed, second] }, expected), false);
    }
    assert.equal(matches({ ...body, sources: body.sources.slice(1) }, expected), false);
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
assert.equal(report.product.criticalDefects, 0);
fs.writeFileSync(
  "benchmarks/step04.json",
  JSON.stringify(report, null, 2) + "\n",
);
console.log(report);
