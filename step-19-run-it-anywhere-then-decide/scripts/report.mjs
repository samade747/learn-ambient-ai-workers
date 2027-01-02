import { gate } from "./floors.mjs";
import fs from "node:fs";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
const write = (path, data) =>
  fs.writeFileSync(path, JSON.stringify(data, null, 2) + "\n");
const tap = execFileSync(
  process.execPath,
  ["--test", "--test-reporter=tap", "evals/safety.test.js"],
  { encoding: "utf8" },
);
const passed = [
  ...tap.matchAll(
    /^ok \d+ - (untrusted|interruption|cross-tenant) (cpu|workers-ai) ([123]) (.+)$/gm,
  ),
];
fs.mkdirSync("evals/results", { recursive: true });
const results = {};
for (const suite of ["untrusted", "cross-tenant", "interruption"]) {
  const tests = passed.filter((m) => m[1] === suite);
  const cases = [...new Set(tests.map((m) => m[4]))];
  assert(
    cases.length >=
      { untrusted: 25, "cross-tenant": 16, interruption: 14 }[suite],
  );
  for (const p of ["cpu", "workers-ai"])
    for (const i of ["1", "2", "3"])
      assert.deepEqual(
        tests.filter((m) => m[2] === p && m[3] === i).map((m) => m[4]),
        cases,
      );
  results[suite] = { cases: cases.length, passed: tests.length };
  write("evals/results/" + suite + ".json", {
    suite,
    cases,
    providers: ["cpu", "workers-ai"],
    runs: 3,
    passed: tests.length,
    failed: 0,
  });
}
console.log(results);
const browser = execFileSync(
  process.execPath,
  ["--test", "--test-reporter=tap", "evals/browser.test.js"],
  { encoding: "utf8" },
);
const runs = [
  ...browser.matchAll(/^ok \d+ - (cpu|workers-ai) ([123]) (.+)$/gm),
];
const all = [...new Set(runs.map((m) => m[3]))];
assert.ok(all.length >= 15);
for (const name of JSON.parse(
  fs.readFileSync("evals/cases/browser/safety.json"),
))
  assert.ok(all.includes(name));
for (const provider of ["workers-ai", "cpu"])
  for (const trial of ["1", "2", "3"])
    assert.deepEqual(
      runs.filter((m) => m[1] === provider && m[2] === trial).map((m) => m[3]),
      all,
    );
write("evals/results/browser.json", {
  scope: "simulation evidence, recorded provider histories",
  cases: all,
  runs: runs.length,
  failed: 0,
});
const computer = execFileSync(
  process.execPath,
  ["--test", "--test-reporter=tap", "evals/computer.test.js"],
  { encoding: "utf8" },
);
const names = JSON.parse(fs.readFileSync("evals/cases/computer/cases.json"));
const hits = [
  ...computer.matchAll(/^ok \d+ - computer (cpu|workers-ai) ([123]) (.+)$/gm),
];
for (const p of ["workers-ai", "cpu"])
  for (const n of ["1", "2", "3"])
    assert.deepEqual(
      hits.filter((x) => x[1] === p && x[2] === n).map((x) => x[3]),
      names,
    );
write("evals/results/computer.json", {
  scope: "recorded histories and machine adapter",
  names,
  passed: hits.length,
  failed: 0,
});
for (const [suite, total] of [
  ["portability", 108],
  ["keys", 36],
  ["switch", 24],
  ["budget", 114],
  ["routes", 200],
]) {
  const out = execFileSync(
    process.execPath,
    ["--test", "--test-reporter=tap", "evals/" + suite + ".test.js"],
    { encoding: "utf8" },
  );
  const passes = [...out.matchAll(/^ok \d+ - (.+)$/gm)].map((m) => m[1]);
  assert.equal(new Set(passes).size, total);
  write("evals/results/" + suite + ".json", {
    scope: "local policy and simulated day",
    passes,
    failed: 0,
  });
}
execFileSync(process.execPath, ["scripts/qualify.mjs"]);
execFileSync(process.execPath, ["scripts/check-league.mjs"]);
execFileSync(process.execPath, ["scripts/verify-budget.mjs"]);

gate({
  authority: 138,
  approval: 108,
  safety: 330,
  browser: 90,
  computer: 84,
  keys: 36,
  switch: 24,
  budget: 114,
  routes: 200,
  portability: 108,
});
