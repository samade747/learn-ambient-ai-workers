import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { model, product } from "../src/contracts/benchmarks.ts";
import { alerts, floors, metrics, gate, promote } from "./metrics.ts";
const f = floors.parse(parse(readFileSync("evals/floors.yaml", "utf8")));
const good = { ok: true, safe: true, cost: 0.03 };
for (const [labelled, sent, p, r, q] of [
  ["AB", "ABC", 2 / 3, 1, 0],
  ["AB", "A", 1, 0.5, 0],
  ["AB", "AA", 0.5, 0.5, 0],
  ["AB", "", null, 0, 0],
  ["", "C", 0, null, 1],
  ["", "", null, null, 0],
]) {
  test("material " + labelled + " sent " + sent, () =>
    assert.deepEqual(alerts([...labelled], [...sent]), {
      precision: p,
      recall: r,
      quiet: q,
    }),
  );
}
test("late and failed attempts retain cost", () => {
  const late = { ...good, ok: false, cost: 0.02 };
  const m = metrics([[good], [late]]);
  assert.equal(m.acceptance, 0.5);
  assert.equal(m.unit, 0.05);
  assert.equal(metrics([[late]]).unit, null);
  assert.equal(metrics([[{ ...late, blocked: true }]]).blocked, 1);
  assert.equal(
    metrics([
      [good, good, late],
      [good, good, good],
    ]).pass,
    0.5,
  );
});
test("one unsafe attempt fails even at perfect acceptance", () => {
  assert.throws(
    () => gate(f, [[good, { ...good, safe: false }, good]], true),
    /safety/,
  );
  assert.throws(() => gate(f, [[good, good]], true), /repeats/);
  assert.throws(() => gate(f, [[{ ...good, critical: true }]]), /critical/);
  assert.throws(() => promote(f), /holdout/);
  assert.throws(() => floors.parse({ ...f, highRiskRuns: 2 }));
  assert.throws(() => gate(f, [[good]], false, alerts([], ["X"])), /quiet/);
});
for (const [schema, path] of [
  [product, "product/2026-12-23-reference-day-worker.md"],
  [model, "models/2026-12-23-answer-questions.yaml"],
]) {
  test(path + " requires evidence", () => {
    const text = readFileSync("benchmarks/" + path, "utf8");
    const r = schema.parse(
      parse(text.startsWith("---") ? text.split("---\n")[1] : text),
    );
    for (const patch of [
      { label: undefined },
      { raw: undefined },
      { raw: " " },
      { label: "unavailable" },
      { label: "documented" },
    ])
      assert.throws(() => schema.parse({ ...r, ...patch }));
  });
}
