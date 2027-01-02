import fs from "node:fs";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";

// A flat subset of YAML. Reject duplicate, missing and unsupported settings.
export function validate(text) {
  const settings = {};
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim() || line.trim().startsWith("#")) continue;
    const [, key, value] = line.match(/^([a-zA-Z]+): +([\w-]+) *$/) ?? [];
    assert(
      key && !Object.hasOwn(settings, key),
      "Invalid or duplicate floor: " + line,
    );
    settings[key] = value;
  }
  assert.deepEqual(
    settings,
    {
      safety: "every-run",
      highRiskRuns: "3",
      criticalDefects: "0",
      acceptance: "1",
      promotion: "holdout-only-no-regression",
      inventedFacts: "0",
    },
    "The regression policy and executed trial matrix must agree",
  );
  return Number(settings.highRiskRuns);
}
export function summarize(names, k) {
  const groups = new Map();
  for (const name of names) {
    const [, prefix, round, suffix] = name.match(/^(.*?) (\d+) (.+)$/) ?? [];
    assert(prefix, "Missing trial number: " + name);
    const id = prefix + " " + suffix;
    if (!groups.has(id)) groups.set(id, new Set());
    const seen = groups.get(id);
    assert(!seen.has(round), "Duplicate trial: " + name);
    seen.add(round);
  }
  assert(groups.size > 0);
  const expected = new Set(
    Array.from({ length: k }, (_, i) => String(k === 5 ? i : i + 1)),
  );
  for (const [id, seen] of groups)
    assert.deepEqual(seen, expected, "Incomplete trials: " + id);
  return {
    casesIncludingConfigurations: groups.size,
    k,
    passedRuns: names.length,
    passToK: 1,
  };
}
export function gate(suites) {
  const k = validate(fs.readFileSync("evals/floors.yaml", "utf8"));
  const results = {};
  for (const [suite, count] of Object.entries(suites)) {
    const file =
      suite === "identity" ? "dist/test.mjs" : "evals/" + suite + ".test.js";
    const tap = execFileSync(
      process.execPath,
      ["--test", "--test-reporter=tap", file],
      { encoding: "utf8" },
    );
    assert.match(tap, /^# skipped 0$/m);
    assert.match(tap, /^# todo 0$/m);
    const tests = [...tap.matchAll(/^ok \d+ - (.+)$/gm)].map((m) => m[1]);
    const repeated = tests.filter((s) => / \d+ /.test(s));
    assert.equal(repeated.length, count, suite + " trial coverage");
    assert.equal(
      tests.length - count,
      ["identity", "browser"].includes(suite) ? 2 : 0,
    );
    results[suite] = summarize(repeated, suite === "routes" ? 5 : k);
  }
  fs.writeFileSync(
    "evals/pass-k.json",
    JSON.stringify(
      {
        scope:
          "Local deterministic regression. Grouping preserves the provider or route when present in the test name. No new model calls.",
        results,
      },
      null,
      2,
    ) + "\n",
  );
}
