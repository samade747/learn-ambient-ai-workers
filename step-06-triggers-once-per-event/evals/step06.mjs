import assert from "node:assert/strict";
import fs from "node:fs";
const models = [],
  product = [];
for (const p of ["cpu", "workers-ai"]) {
  const load = (mode) =>
    JSON.parse(
      fs.readFileSync("evals/results/sunrise-" + p + "-" + mode + "-06.json"),
    );
  const day = load("day"),
    twice = load("double"),
    idle = load("idle"),
    outage = load("outage");
  const main = (d) => d.runs.find((x) => x.report.routine === 49).report;
  const a = main(day),
    b = main(twice);
  assert.equal(a.calls, 2);
  assert.equal(b.calls, a.calls);
  assert.equal(a.duplicates, 1);
  assert.equal(b.duplicates, 60);
  const duplicate = day.runs.find(
    (x) => x.report.claimed === 0 && x.report.received === 119,
  ).report;
  assert.equal(duplicate.calls, 0);
  const resumed = day.runs.find((x) => x.report.resume).report.resume;
  assert(resumed.resumed);
  const normalize = (d) =>
    d.drafts
      .filter((x) => x.body.status !== "resumed")
      .map(({ task, notify, body }) => ({
        task,
        notify,
        balance: body.balance,
        invoice: body.invoice,
        open: body.open,
        payroll: body.payroll,
        cash: body.cash,
        options: body.options?.slice().sort((a, b) => a.id - b.id),
        sources: body.sources?.slice().sort(),
      }));
  assert.deepEqual(normalize(day), normalize(twice));
  assert.equal(day.drafts.filter((x) => x.notify).length, 2);
  assert.equal(new Set(day.drafts.map((x) => x.task)).size, 2);
  assert.deepEqual(main(outage).runs, { bills: 1, brief: 1 });
  assert.equal(main(outage).calls, 1);
  const week = idle.runs.find((r) => r.report.claimed === 7).report;
  assert.equal(week.scheduledChecks, 5);
  assert.equal(week.calls, 0);
  assert.equal(idle.drafts.length, 0);
  models.push({
    provider: p,
    dayCalls: a.calls,
    redeliveryCalls: duplicate.calls,
    avoidedCalls: a.calls - duplicate.calls,
    idleDays: 7,
    idleModelUSDPerDay: 0,
    catchUpCalls: main(outage).calls,
  });
  product.push({
    provider: p,
    duplicateOnDay: a.duplicates,
    duplicatesWhenDoubled: b.duplicates,
    blockedOnReplay: duplicate.duplicates,
    coldResume: resumed.cold,
    notifications: 2,
  });
}
fs.writeFileSync(
  "benchmarks/step06.json",
  JSON.stringify({ models, product }, null, 2) + "\n",
);
