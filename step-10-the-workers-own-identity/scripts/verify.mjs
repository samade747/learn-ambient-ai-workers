import fs from "node:fs";
import assert from "node:assert/strict";
const read = (name) =>
  JSON.parse(fs.readFileSync("verification/" + name + ".json"));
const report = [];
let missing = 0;
for (const provider of ["workers-ai", "cpu"]) {
  for (const mode of ["day", "quiet", "loop"]) {
    const rows = read(provider + "-" + mode);
    const costs = {};
    for (const row of rows) {
      assert(
        row.org === "sunrise" &&
          row.actor === "ledger-sunrise" &&
          row.duty &&
          row.task &&
          row.revision &&
          row.approval === null &&
          row.provider === provider,
      );
      costs[row.task] = (costs[row.task] || 0) + row.cost;
      assert.equal(row.taskCost, costs[row.task]);
      assert(row.kind !== "reserved");
      if (row.kind === "model") {
        assert(row.request && row.input >= 0 && row.output);
        assert.equal(
          row.cost,
          provider === "cpu" ? 0 : row.input * 270 + row.output * 850,
        );
      }
    }
    const alerts = rows.filter((r) => r.mail);
    missing += rows.filter(
      (r) =>
        r.kind === "revision" &&
        r.decision.notify &&
        !alerts.some((a) => a.task === r.task && a.revision === r.revision),
    ).length;
    assert.equal(missing, 0);
    assert.equal(alerts.length, mode === "day" ? 2 : mode === "quiet" ? 0 : 1);
    assert(
      alerts.every(
        (r) =>
          r.mail.from === "sunrise@ledger.test" &&
          r.mail.to === "nadia@ledger.test" &&
          r.mail.body.includes(
            "automated bookkeeping worker for Sunrise Bakery",
          ),
      ),
    );
    const stops = rows.filter((r) => r.kind === "stop");
    assert.equal(stops.length, mode === "loop" ? 1 : 0);
    if (mode === "loop")
      assert(
        stops[0].reason === "task" &&
          stops[0].waiting &&
          stops[0].notify === "Nadia",
      );
    if (mode === "day")
      assert(
        alerts[1].options.length === 1 &&
          alerts[1].options[0].after === 4100000,
      );
    if (mode === "quiet") assert(rows.length === 1 && rows[0].cost === 0);
    report.push({
      provider,
      mode,
      alerts: alerts.length,
      calls: rows.filter((r) => r.kind === "model").length,
      stops: stops.length,
      taskNanoUSD: costs,
    });
  }
}
assert.deepEqual(
  read("mail").map((arr) => arr.map((r) => [r.org, r.kind])),
  [[["sunrise", "received"]], [["crescent", "review"]]],
);
fs.writeFileSync(
  "benchmarks/identity.json",
  JSON.stringify(
    {
      scope: "Successful sandbox batches. CPU hosting excluded.",
      unrecordedActions: missing,
      report,
    },
    null,
    2,
  ) + "\n",
);
