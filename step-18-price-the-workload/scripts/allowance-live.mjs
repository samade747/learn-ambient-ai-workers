import assert from "node:assert/strict";
import fs from "node:fs";
import { neon } from "@neondatabase/serverless";
import { openMonth, period, reserve } from "../src/allowance.js";
const sql = neon(process.env.DATABASE_URL);
const file = "verification/allowance.json";
const evidence = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : {};
const save = () =>
  fs.writeFileSync(file, JSON.stringify(evidence, null, 2) + "\n");
const origin = "https://ambient-step-18-worker.aiagentixz.workers.dev";
async function query(q, args = []) {
  return (
    await sql.transaction([
      sql.query("select set_config('app.org_id','sunrise',true)"),
      sql.query(q, args),
    ])
  )[1];
}
async function fill(from, to) {
  const [row] = await query(
    "select seq,state from isolation18.books where scenario='monthly-rehearsal'",
  );
  const month = period(Date.now()),
    s = row?.state ?? openMonth("sunrise", month);
  assert.equal(s.month, month);
  assert.equal(s.used, from);
  while (s.used < to)
    assert.equal(
      reserve(
        s,
        { id: "fixture-" + s.used, kind: "brief", provider: "workers-ai" },
        month,
        "sunrise",
      ).decision,
      "admit",
    );
  const saved = await query(
    "insert into isolation18.books as b(org,scenario,seq,state) values('sunrise','monthly-rehearsal',1,$1::jsonb) on conflict(org,scenario) do update set seq=b.seq+1,state=excluded.state where b.seq=$2 returning seq",
    [JSON.stringify(s), row?.seq ?? 0],
  );
  assert.equal(saved.length, 1);
}
async function call(
  name,
  body,
  org = "SUNRISE",
  code = 200,
  endpoint = "/allowance/rehearsal",
) {
  if (evidence[name]) return evidence[name];
  const r = await fetch(origin + endpoint, {
    method: body ? "POST" : "GET",
    headers: {
      authorization: "Bearer " + process.env[org + "_KEY"],
      "x-drill": process.env.DRILL_KEY,
      "content-type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const x = await r.json();
  console.log(
    name,
    r.status,
    x.status?.used,
    x.status?.decision,
    x.receipt?.valid,
  );
  evidence[name] = { code: r.status, ...x };
  save();
  assert.equal(r.status, code);
  return x;
}
const event = (id, provider = "workers-ai", kind = "watch") => ({
  id,
  provider,
  event: kind,
});
if (process.argv[2] === "start") {
  if (!evidence.before) await fill(0, 279);
  assert.equal((await call("before")).status.used, 279);
  const pair = await Promise.all([
    call("watch", event("watch")),
    call("brief", event("brief", "cpu", "brief")),
  ]);
  assert.ok(pair.every((x) => x.receipt.valid));
  assert.equal(pair.filter((x) => x.status.warning).length, 1);
  assert.deepEqual(pair.map((x) => x.status.used).sort(), [280, 281]);
  if (!evidence.last) await fill(281, 349);
  assert.equal((await call("last", event("last"))).status.used, 350);
  assert.equal(
    (await call("deferred", event("later", "cpu"), "SUNRISE", 202)).status.queue
      .length,
    1,
  );
  assert.equal(
    (await call("crescent", event("later", "cpu"), "CRESCENT")).status.used,
    1,
  );
  await call("forged", { ...event("forged"), urgent: true }, "SUNRISE", 400);
  await call("anonymous", null, "NONE", 401);
} else {
  const current = await call("restart");
  assert.notEqual(current.instance, evidence.last.instance);
  assert.equal(current.status.used, 350);
  await call("duplicate", event("later", "cpu"), "SUNRISE", 409);
  const blocked = await call("blocked", event("blocked"), "SUNRISE", 202);
  assert.equal(blocked.status.used, 350);
  const over = await call("urgent", event("urgent", "cpu", "payroll-failed"));
  assert.ok(over.status.flagged && over.receipt.valid);
  assert.equal(over.handled, "owner alerted");
  assert.equal(over.status.used, 351);
  assert.equal(
    over.status.notices.filter((x) => x.text.includes("80%")).length,
    1,
  );
  await call(
    "urgentReplay",
    event("urgent", "cpu", "payroll-failed"),
    "SUNRISE",
    409,
  );
  const other = await call("other", null, "CRESCENT");
  assert.equal(other.status.used, 1);
  assert.equal(other.status.notices.length + other.status.queue.length, 0);
  evidence.egress = await query(
    "select id,provider from isolation18.egress where id like 'test18-sunrise-%' order by id",
  );
  save();
  assert.deepEqual(
    evidence.egress.map((x) => x.id.split("-").at(-1)),
    ["brief", "last", "urgent", "watch"],
  );
}
