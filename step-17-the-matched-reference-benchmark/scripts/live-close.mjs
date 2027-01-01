import assert from "node:assert/strict";
import fs from "node:fs";
for (const provider of ["workers-ai", "cpu"]) {
  async function call(op, status = 200, key = "IMRAN_REVIEW_KEY") {
    const r = await fetch(
      "https://ambient-step-17-worker.aiagentixz.workers.dev/close",
      {
        method: "POST",
        headers: {
          authorization: "Bearer " + process.env[key],
          "content-type": "application/json",
        },
        body: JSON.stringify({ provider, op }),
      },
    );
    assert.equal(r.status, status);
    return r.json();
  }
  await call("review", 403, "CRESCENT_KEY");
  assert.equal((await call("quiet")).starts, 0);
  assert.equal((await call("balance")).balancePKR, 150000);
  const result = await call("prepare");
  assert.deepEqual(await call("prepare"), result);
  assert.deepEqual(await call("review"), result);
  assert.equal(result.status, "held");
  assert.equal(result.meter.starts, 0);
  await call("download", 409);
  fs.writeFileSync(
    "verification/" + provider + "-unavailable.json",
    JSON.stringify(result, null, 2) + "\n",
  );
  console.log(provider, result.item);
}
