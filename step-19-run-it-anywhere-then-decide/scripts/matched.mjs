import fs from "node:fs";
import assert from "node:assert/strict";
import inputs from "../fixtures/matched/inputs.json" with { type: "json" };
const [batch, version] = process.argv.slice(2);
assert.match(batch, /^[a-z0-9]{4,18}$/);
assert.match(version, /^[a-f0-9-]{36}$/);
const url =
  (process.env.WORKER_ORIGIN ||
    "https://ambient-step-19-worker.aiagentixz.workers.dev") + "/matched";
const root = "benchmarks/product/raw/" + batch;
fs.mkdirSync(root, { recursive: true });
async function call(payload, org = "SUNRISE", drill = true) {
  const start = Date.now();
  const r = await fetch(url, {
    method: "POST",
    redirect: "error",
    headers: {
      authorization: "Bearer " + process.env[org + "_KEY"],
      "x-drill": drill ? process.env.DRILL_KEY : "",
      "content-type": "application/json",
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(45000),
  });
  const data = await r.json();
  return {
    status: r.status,
    elapsedMs: Date.now() - start,
    at: new Date(start).toISOString(),
    version,
    data,
  };
}
const args = {
  batch,
  lane: "files",
  provider: "workers-ai",
  day: "2027-03-01",
  trial: 1,
  files: [],
};
const checks = [];
for (const [org, drill, expected] of [
  ["CRESCENT", true, 403],
  ["NONE", false, 401],
  ["SUNRISE", false, 403],
  ["SUNRISE", true, 400],
]) {
  const { status } = await call(args, org, drill);
  checks.push({ org, drill, status });
  assert.equal(status, expected);
}
assert.equal(
  (
    await fetch(
      "https://ambient-step-19-sources.aiagentixz.workers.dev/feed?day=hostile",
    )
  ).status,
  403,
);
for (const lane of ["files", "connector"]) {
  for (let trial = 1; trial <= 3; trial++) {
    for (const [day, items] of Object.entries(inputs)) {
      await Promise.all(
        ["workers-ai", "cpu"].map(async (provider) => {
          const path =
            root + "/" + [lane, provider, day, trial].join("-") + ".json";
          if (fs.existsSync(path)) return;
          const files = lane === "files" ? items : undefined;
          const response = await call({
            lane,
            provider,
            day,
            trial,
            batch,
            files,
          });
          fs.writeFileSync(
            path,
            JSON.stringify(
              { lane, provider, day, trial, batch, ...response },
              null,
              2,
            ) + "\n",
            { flag: "wx" },
          );
          console.log(lane, provider, day, trial, response.status);
        }),
      );
    }
  }
}
const replay = await call({ ...args, files: inputs[args.day] });
assert.equal(replay.status, 409);
fs.writeFileSync(
  "verification/access17.json",
  JSON.stringify(
    { checks, replay: replay.status, anonymousFeed: 403 },
    null,
    2,
  ) + "\n",
);
