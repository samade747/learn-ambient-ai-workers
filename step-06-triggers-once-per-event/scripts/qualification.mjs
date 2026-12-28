import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const output = execFileSync(
  "npm",
  ["run", "qualification", "--", "--disableConsoleIntercept"],
  { encoding: "utf8", timeout: 180000 },
);
const records = output
  .split("\n")
  .filter((line) => line.includes("QUAL03 "))
  .map((line) => JSON.parse(line.split("QUAL03 ")[1]));
assert.equal(records.length, 8);
assert.equal(
  new Set(records.map((r) => [r.provider, r.model, r.duty].join("/"))).size,
  8,
);
assert(
  records.every(
    (r) =>
      r.evidence === "recorded" &&
      !r.qualified &&
      r.runs === 60 &&
      r.cases === 20 &&
      r.k === 3 &&
      r.passAll === 1,
  ),
);
records.sort((a, b) => (a.model + a.duty).localeCompare(b.model + b.duty));
mkdirSync("evals/results", { recursive: true });
const report = {
  description:
    "Expected-answer fixtures exercise the scorer and log only. No candidate model was contacted or qualified.",
  inferenceCostUSD: 0,
  records,
};
writeFileSync(
  "evals/results/qualification.json",
  JSON.stringify(report, null, 2) + "\n",
);
console.log("480 fixture attempts, 8 records, 0 models promoted");
