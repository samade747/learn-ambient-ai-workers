import assert from "node:assert/strict";
import fs from "node:fs";
const base = "https://ambient-step-06-worker.aiagentixz.workers.dev";
const [mode = "day", provider = "cpu", copies = "1", org = "sunrise"] =
  process.argv.slice(2);
const headers = {
  authorization:
    "Bearer " +
    (org === "sunrise" ? process.env.SUNRISE_KEY : process.env.CRESCENT_KEY),
  "x-replay": process.env.REPLAY_KEY,
  "content-type": "application/json",
};
const res = await fetch(
  base.replace("-worker.", "-sources.") +
    "/replay?probe=" +
    crypto.randomUUID(),
  {
    method: "POST",
    headers,
    redirect: "error",
    body: JSON.stringify({ provider, mode, copies: Number(copies) }),
  },
);
assert.equal(res.status, 202);
const { id } = await res.json();
console.log(id);
const stream = provider + "-" + (mode === "reply" ? "day" : mode);
for (let n = 0; n < 90; n++) {
  await new Promise((r) => setTimeout(r, 2000));
  const response = await fetch(
    base + "/inbox?stream=" + stream + "&probe=" + crypto.randomUUID(),
    { headers, redirect: "error" },
  );
  if (response.status !== 200) {
    console.log(response.status);
    continue;
  }
  const data = await response.json();
  const report = data.runs.find((x) => x.id === id)?.report;
  if (n % 10 === 0) console.log(data.events);
  if (!report) continue;
  console.log(
    report,
    data.drafts.map((x) => [x.task, x.notify]),
  );
  assert(!data.events.some((x) => x.status !== "done"));
  if (["day", "double"].includes(mode) && org === "sunrise") {
    assert.equal(data.drafts.filter((x) => x.notify).length, 2);
    assert.equal(data.drafts.filter((x) => x.task === "brief").length, 1);
    assert.equal(report.calls, report.claimed ? 2 : 0);
    if (report.claimed) assert.equal(report.routine, 49);
  }
  if (mode === "idle") {
    assert.equal(report.calls, 0);
    assert(!data.drafts.length);
  }
  if (mode === "outage" && report.claimed)
    assert.deepEqual(report.runs, { brief: 1, bills: 1 });
  if (mode === "reply" && report.claimed) assert(report.resume.resumed);
  fs.writeFileSync(
    "evals/results/" + org + "-" + stream + "-06.json",
    JSON.stringify(data, null, 2) + "\n",
  );
  process.exit(0);
}
throw Error("Queue did not finish");
