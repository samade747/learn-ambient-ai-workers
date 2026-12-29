import fs from "node:fs";
import assert from "node:assert/strict";
const provider = process.argv[2];
const cases = JSON.parse(
  fs.readFileSync("fixtures/answer-key/alerts@v2.json"),
).cases;
const jobs = [];
for (const tenant of ["sunrise", "crescent"]) {
  const rows = cases.map((c) => c.event).filter((e) => e.tenant === tenant);
  for (let run = 1; run <= 3; run++)
    for (let i = 0; i < rows.length; i += 8)
      jobs.push({ tenant, run, batch: i / 8, events: rows.slice(i, i + 8) });
}
const receipts = [];
async function processJobs() {
  while (jobs.length) {
    const { tenant, run, batch, events } = jobs.shift();
    const headers = {
      authorization:
        "Bearer " +
        (tenant === "sunrise"
          ? process.env.SUNRISE_KEY
          : process.env.CRESCENT_KEY),
      "x-replay": process.env.REPLAY_KEY,
      "content-type": "application/json",
    };
    const start = performance.now();
    for (let n = 0; n < 4; n++) {
      const response = await fetch(
        "https://ambient-step-08-worker.aiagentixz.workers.dev/alerts?probe=" +
          crypto.randomUUID(),
        {
          method: "POST",
          headers,
          redirect: "error",
          body: JSON.stringify({ provider, run, batch, events }),
        },
      );
      if (!response.ok) {
        console.log(
          "retry",
          response.status,
          (await response.text()).slice(0, 65),
        );
        if (n === 3) throw Error("No accepted proposal");
        await new Promise((r) => setTimeout(r, 2500));
        continue;
      }
      const data = await response.json();
      assert.deepEqual(
        data.ids,
        events.map((e) => e.id),
      );
      receipts.push({
        tenant,
        run,
        batch,
        ...data,
        roundTripMs: Math.ceil(performance.now() - start),
      });
      console.log(provider, tenant, run, batch, receipts.length);
      break;
    }
  }
}
await Promise.all(
  Array.from({ length: provider === "cpu" ? 1 : 3 }, processJobs),
);
fs.writeFileSync(
  "evals/results/" + provider + "-07.json",
  JSON.stringify(
    receipts.sort(
      (a, b) =>
        a.run - b.run || a.tenant.localeCompare(b.tenant) || a.batch - b.batch,
    ),
    null,
    2,
  ) + "\n",
);
