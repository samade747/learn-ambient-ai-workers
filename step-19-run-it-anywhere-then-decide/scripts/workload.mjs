import assert from "node:assert/strict";
import fs from "node:fs";
import cycle from "../fixtures/matched/inputs.json" with { type: "json" };
import key from "../fixtures/matched/key.json" with { type: "json" };
import league from "../benchmarks/models/league.json" with { type: "json" };
import records from "../benchmarks/product/results.json" with { type: "json" };
const ordinary = Object.keys(cycle).filter((d) => d !== "hostile");
const normal = records.filter(
  (x) => x.batch === "match17b" && ordinary.includes(x.day),
);
assert.equal(normal.length, 72);
const sum = (xs, f) => xs.reduce((s, x) => s + f(x), 0);
const seconds = sum(normal, (x) => x.elapsedMs) / normal.length / 1000;
const events = sum(ordinary, (d) => cycle[d].length) * 5;
const counts = { watch: key.tasks.length * 5, brief: ordinary.length * 5 };
const assumptions = {
  date: "2027-01-01",
  currency: "PKR",
  pkrPerUSD: 280,
  perEvent: 0.02,
  perSecond: 1,
  minute: 10,
  review: { watch: 2, brief: 1 },
};
const quiet = normal.filter((x) => x.material === 0);
const quietCost =
  sum(
    quiet,
    (x) =>
      cycle[x.day].length * assumptions.perEvent +
      (x.elapsedMs / 1000) * assumptions.perSecond +
      (x.nanoUSD * assumptions.pkrPerUSD) / 1e9,
  ) / quiet.length;
const scenarios = [];
for (const scale of [1, 3, 10]) {
  const rows = [];
  for (const [duty, count] of Object.entries(counts))
    for (const plan of ["incumbent", "challenger"]) {
      const runs = league.runs.filter(
        (x) => x.duty === duty && x.plan === plan,
      );
      const calls = runs.flatMap((x) => x.calls);
      assert.equal(runs.length, 15);
      assert.ok(calls.every((c) => Number.isSafeInteger(c.nanoUSD)));
      const attempts = count * scale,
        accepted =
          (attempts * runs.filter((x) => x.accepted).length) / runs.length;
      const inference =
        ((sum(calls, (c) => c.nanoUSD) / runs.length) *
          attempts *
          assumptions.pkrPerUSD) /
        1e9;
      const reviewMinutes = attempts * assumptions.review[duty];
      const runtime =
        attempts *
        (seconds * assumptions.perSecond +
          (events * assumptions.perEvent) / (counts.watch + counts.brief));
      const seller = inference + runtime;
      const full = seller + reviewMinutes * assumptions.minute;
      rows.push({
        duty,
        plan,
        attempts,
        accepted,
        reviewMinutes,
        inference,
        runtime,
        seller,
        full,
        perAccepted: accepted ? full / accepted : null,
      });
    }
  const active = rows.filter((x) => x.plan === "incumbent");
  scenarios.push({
    scale,
    events: events * scale,
    quietDays: 25,
    alerts: key.notifications.length * 5 * scale,
    runs: sum(active, (x) => x.attempts),
    minutes: sum(active, (x) => x.reviewMinutes),
    seller: sum(active, (x) => x.seller),
    full: sum(active, (x) => x.full),
    rows,
  });
}
export const workload = { assumptions, seconds, quietCost, scenarios };
for (const { runs } of [league])
  for (const { calls } of runs)
    for (const c of calls) {
      assert.equal(
        c.nanoUSD,
        c.provider === "cpu"
          ? 0
          : c.usage.prompt_tokens * 270 + c.usage.completion_tokens * 850,
      );
    }
const save = (name, data) =>
  fs.writeFileSync("benchmarks/" + name, JSON.stringify(data, null, 2) + "\n");
save("models/workload.json", workload);
save(
  "product/effort.json",
  scenarios.map((x) => ({
    scale: x.scale,
    label: "Estimate",
    ownerMinutes: x.minutes,
    accountantMinutes: 0,
    scope: "Bill watch and morning brief only. No close work.",
  })),
);
let costs =
  "# Cost per accepted task · estimated PKR · 1 January 2027\n\nInputs and exclusions are in [workload](workload.md). [Unrounded ledger](models/workload.json). Failure and retry tokens stay in the numerator. Review is charged per attempt including rejected work.\n\n| Load | Duty | Route | Attempts | Accepted estimate | Minutes | Inference | Runtime and storage | Total per accepted |\n|---|---|---|---:|---:|---:|---:|---:|---:|\n";
for (const scenario of scenarios)
  for (const x of scenario.rows) {
    costs +=
      "| " +
      [
        scenario.scale + "x",
        x.duty,
        x.plan,
        x.attempts,
        x.accepted.toFixed(2),
        x.reviewMinutes,
        x.inference.toFixed(4),
        x.runtime.toFixed(2),
        x.perAccepted?.toFixed(2) ?? "undefined",
      ].join(" | ") +
      " |\n";
  }
costs +=
  "\nOnly Scout is qualified for both stages. The Qwen to Scout challenger remains diagnostic. The successful delivery rate is projected from the Step 16 league. This small sample is a scenario, not a forecast of customer acceptance. Both attempts and successes scale linearly, so average unit costs stay constant.\n";
fs.writeFileSync("benchmarks/costs.md", costs);
