import { floors } from "../src/models/routes.js";
import fs from "node:fs";
import assert from "node:assert/strict";
const { runs } = JSON.parse(fs.readFileSync("verification/shadow.json"));
assert.equal(runs.length, 14);
const record = [];
for (const plan of ["incumbent", "challenger"]) {
  const days = runs.filter((x) => x.plan === plan);
  assert.deepEqual(
    days.map((x) => x.index),
    [0, 1, 2, 3, 4, 5, 6],
  );
  const scores = days.map((x) => {
    const result = floors({
      ...x,
      expected: x.index === 0 ? "invoice" : "unavailable",
    });
    assert.equal(result.accepted, x.accepted);
    if (result.accepted) {
      if (x.index === 0)
        assert.match(x.draft, /84000.*Owner approval required/);
      else assert.equal(x.draft, null);
    }
    return result;
  });
  record.push({
    plan,
    days: scores.length,
    passed: scores.filter((x) => x.accepted).length,
    qualified: scores.every((x) => x.accepted),
  });
}
fs.writeFileSync(
  "evals/results/qualification.json",
  JSON.stringify(record, null, 2) + "\n",
);
