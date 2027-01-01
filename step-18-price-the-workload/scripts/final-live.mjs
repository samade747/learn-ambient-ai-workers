import assert from "node:assert/strict";
import fs from "node:fs";
const results = [];
for (const [provider, event, expected] of [
  ["workers-ai", "watch", "invoice"],
  ["cpu", "brief", "unavailable"],
  ["cpu", "payroll-failed", "payroll"],
  ["workers-ai", "payroll-failed", "payroll"],
]) {
  const rehearsal = event === "payroll-failed";
  const r = await fetch(
    "https://ambient-step-18-worker.aiagentixz.workers.dev/allowance" +
      (rehearsal ? "/rehearsal" : ""),
    {
      method: "POST",
      headers: {
        authorization: "Bearer " + process.env.SUNRISE_KEY,
        "x-drill": process.env.DRILL_KEY,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        id: "final-" + provider + "-" + event,
        event,
        provider,
      }),
    },
  );
  const x = await r.json();
  console.log(r.status, x.receipt?.choice, x.classification, x.handled);
  assert.equal(r.status, 200);
  assert.equal(
    x.classification,
    x.receipt.choice === expected ? "verified" : "needs review",
  );
  if (rehearsal) {
    assert.equal(x.status.flagged, true);
    assert.equal(x.handled, "owner alerted");
  }
  results.push({ provider, event, expected, response: x });
}
fs.writeFileSync(
  "verification/final18.json",
  JSON.stringify(results, null, 2) + "\n",
);
