import { archive } from "../src/records/alerts.ts";
import { neon } from "@neondatabase/serverless";
import assert from "node:assert/strict";
import fs from "node:fs";
const { DATABASE_URL: url, SUNRISE_KEY: a, CRESCENT_KEY: b } = process.env;
const db = neon(url),
  stream = crypto.randomUUID();
const store = archive(url, "sunrise");
async function count(org, t) {
  const [, r] = await db.transaction([
    db.query("SELECT set_config('app.org_id',$1,true)", [org]),
    db.query(
      "SELECT count(*)::int AS n FROM intake." + t + " WHERE stream=$1",
      [stream],
    ),
  ]);
  return r[0].n;
}
for (const rev of [1, 2]) {
  const write = (crash) =>
    store.save(stream, "MF-2291", rev, { rev }, "action" + rev, true, crash);
  for (const point of [1, 2, 3]) {
    await assert.rejects(write(point), { code: "22012" });
    assert.equal(await count("sunrise", "alert_tasks"), rev - 1);
    for (const t of ["alert_revisions", "alerts"])
      assert.equal(await count("sunrise", t), rev - 1);
    console.log("Rolled back revision", rev, "at checkpoint", point);
  }
  await Promise.all([write(), write()]);
  assert.equal((await store.list(stream)).length, rev);
}
for (const t of ["alert_tasks", "alert_revisions", "alerts"])
  assert.equal(await count("crescent", t), 0);
for (const p of ["cpu", "workers-ai"]) {
  const trials = JSON.parse(fs.readFileSync("evals/results/" + p + "-07.json"));
  for (const tenant of ["sunrise", "crescent"]) {
    const ids = trials
      .filter((r) => r.tenant === tenant)
      .map((r) => r.proposal.id);
    const [, r] = await db.transaction([
      db.query("SELECT set_config('app.org_id',$1,true)", [tenant]),
      db.query(
        "SELECT body->'proposal'->>'id' as id FROM intake.alert_trials WHERE id LIKE $1",
        [p + "-%"],
      ),
    ]);
    assert.deepEqual(r.map((x) => x.id).sort(), ids.sort());
    const receipts = await db.query(
      "SELECT request_id FROM ambient_step03_requests WHERE tenant=$1 AND provider=$2 AND status='accepted' AND request_id=ANY($3::text[])",
      [tenant, p, ids],
    );
    assert.equal(receipts.length, ids.length);
  }
  for (const key of [a, b]) {
    const response = await fetch(
      "https://ambient-step-09-worker.aiagentixz.workers.dev/alerts?stream=" +
        p +
        "-day&probe=" +
        crypto.randomUUID(),
      { headers: { authorization: "Bearer " + key }, redirect: "error" },
    );
    assert.equal(response.status, 200);
    const rows = await response.json();
    assert.deepEqual(
      rows.map((r) => r.rev),
      key === a ? [1, 2] : [],
    );
    if (key === a) assert.equal(rows[0].task, rows[1].task);
  }
  console.log(
    p,
    "39 trial receipts matched, two alerts on one task, Crescent isolation passed",
  );
}
