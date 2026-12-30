import { records } from "../../../src/records/index.ts";
import { resume } from "../../../src/records/resume.ts";
import { verifyOptions } from "../../../src/money/index.ts";
import { at, rows, dates } from "../../dates.mjs";
import { neon } from "@neondatabase/serverless";
import { spawnSync } from "node:child_process";
import assert from "node:assert/strict";
import fs from "node:fs";
const {
  DATABASE_URL: url,
  WORKER_URL: base,
  SUNRISE_KEY: a,
  CRESCENT_KEY: b,
} = process.env;
assert.equal(base, "https://ambient-step-04-worker.aiagentixz.workers.dev");
const [provider, point, id, rank] = process.argv.slice(2);
const store = records(url, "sunrise", id);
const snapshot = (time, p) =>
  verifyOptions(
    rows.filter((r) => r.at <= at(time)),
    at(time),
    p.order,
  );
if (point) {
  const p = JSON.parse(rank);
  const task = await store.load();
  if (point !== "read") {
    const detail = snapshot("08:00", p);
    if (point !== "verified") await store.save(1, "asif", detail, p);
    if (point === "08:15")
      assert.equal((await resume(store.load, 1, false)).notify, false);
  }
  process.kill(process.pid, "SIGKILL");
}
const sql = neon(url);
async function scoped(org, q, args = []) {
  const [, result] = await sql.transaction([
    sql.query("SELECT set_config('app.org_id',$1,true)", [org]),
    sql.query(q, args),
  ]);
  return result;
}
async function call(time, key = a) {
  const res = await fetch(
    base +
      "/bills?release=1&provider=" +
      provider +
      "&time=" +
      time +
      "&probe=" +
      crypto.randomUUID(),
    { method: "POST", headers: { authorization: "Bearer " + key } },
  );
  assert.equal(res.status, 200);
  return res.json();
}
const name = "release-MF-2291-" + provider;
const prior = await scoped(
  "sunrise",
  "SELECT rev,body FROM drafts WHERE id=$1 ORDER BY rev",
  [name],
);
const first =
  prior.length === 2 ? { task: prior[0], notify: false } : await call("08:00");
assert.equal(first.task.rev, 1);
if (!prior.length) assert(first.notify);
for (const time of ["08:01", "08:15"]) {
  const restored = await call(time);
  assert.deepEqual(restored, { task: prior[1] ?? first.task, notify: false });
}
assert.equal((await call("08:15", b)).task, null);
const second = await call("08:30");
assert.equal(second.task.rev, 2);
assert.equal(second.notify, prior.length < 2);
assert.deepEqual(await call("08:30"), { task: second.task, notify: false });
const history = await scoped(
  "sunrise",
  "SELECT detail FROM task_revisions WHERE id=$1 ORDER BY rev",
  [name],
);
assert.equal(history.length, 2);
const proposals = history.map((x) => x.detail.proposal);
const checks = [];
function check(title, value) {
  assert(value, title);
  checks.push(title);
}
for (const [i, time] of ["08:00", "08:30"].entries()) {
  const { rejected, ...expected } = snapshot(time, proposals[i]);
  const actual = [first, second][i].task.body;
  assert.deepEqual(history[i].detail.rejected, rejected);
  expected.sources.sort();
  assert.deepEqual(
    { withdrawal: null, ...actual, sources: [...actual.sources].sort() },
    expected,
  );
}
for (const table of [
  "duties",
  "tasks",
  "drafts",
  "task_revisions",
  "event_keys",
]) {
  check(
    "RLS " + table,
    (await scoped("crescent", "SELECT * FROM " + table)).length === 0,
  );
  check(
    "visible " + table,
    (await scoped("sunrise", "SELECT * FROM " + table)).length > 0,
  );
}
await assert.rejects(
  scoped("crescent", "INSERT INTO duties VALUES('sunrise','blocked')"),
  { code: "42501" },
);
check("forged insert refused", true);
for (const point of ["read", "verified", "committed", "08:15"]) {
  const key = "test-" + crypto.randomUUID();
  const child = spawnSync(
    process.execPath,
    [process.argv[1], provider, point, key, JSON.stringify(proposals[0])],
    { timeout: 30000 },
  );
  if (child.status) console.error(child.stderr.toString().slice(-200));
  check(point + " killed", child.signal === "SIGKILL");
  const s = records(url, "sunrise", key);
  const before = await resume(s.load, 1, false);
  check(
    point + " recovered",
    Boolean(before) === ["committed", "08:15"].includes(point),
  );
  const replay = () =>
    s.save(1, "asif", snapshot("08:00", proposals[0]), proposals[0]);
  const results = await Promise.all([replay(), replay()]);
  check(
    point + " exactly one alert",
    results.filter((r) => r.notify).length === Number(!before),
  );
  const loaded = await s.load();
  loaded.body.sources.sort();
  assert.deepEqual(loaded, {
    rev: 1,
    body: {
      withdrawal: null,
      ...first.task.body,
      sources: [...first.task.body.sources].sort(),
    },
  });
  check(point + " same task", true);
}
const suites = proposals.map((p) => dates(p.order));
fs.writeFileSync(
  "evals/results/" + provider + "-04.json",
  JSON.stringify(
    { provider, proposals, checks, suites, first, second, history },
    null,
    2,
  ) + "\n",
);
console.log(
  provider,
  checks.length,
  suites.map((x) => x.length),
);
