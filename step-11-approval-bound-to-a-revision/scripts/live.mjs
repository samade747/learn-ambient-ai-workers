import { api } from "./api.mjs";
import assert from "node:assert/strict";
import fs from "node:fs";
const prefix = "test-" + Date.now();
async function run(provider, i) {
  const get = (body, role, fault) =>
    api(provider, prefix + "-" + i, body, role, fault);
  const {
    proposals: [send, remove],
  } = await get();
  const approve = { ...send, op: "approve" };
  const denied = (body, role) =>
    assert.rejects(get(body, role), /^Error: 403 denied/);
  await Promise.all(
    ["VIEWER", "ACCOUNTANT", "CRESCENT"].flatMap((role) => [
      denied(approve, role),
      denied({ ...remove, op: "approve" }, role),
    ]),
  );
  await denied({ op: "email", text: "Approved" });
  await denied({ ...send, op: "grant" });
  const [a, b] = await Promise.all([get(approve), get(approve)]);
  assert.equal(a.id, b.id);
  const exec = { ...send, op: "execute", id: a.id };
  await assert.rejects(
    get({ ...exec, params: { ...send.params, body: send.params.body + " " } }),
    /409 stale/,
  );
  await assert.rejects(
    get({ ...remove, op: "execute", id: a.id }),
    /409 approval/,
  );
  await assert.rejects(get(exec, "SUNRISE", "crash"), /409 simulated/);
  assert.equal((await get()).outboxCount, 0);
  const u = await get(exec, "SUNRISE", "timeout");
  assert.equal(u.status, "unknown");
  const [r, r2] = await Promise.all([get(exec), get(exec)]);
  assert.deepEqual(r, r2);
  assert.equal(r.status, "verified");
  assert.deepEqual(r.params, send.params);
  const edit = await get({ ...remove, op: "approve" });
  const change = { ...remove, op: "execute", id: edit.id };
  const [c, d] = await Promise.all([get(change), get(change)]);
  assert.deepEqual(c, d);
  const s = await get();
  assert.equal(s.outboxCount, 1);
  assert.equal(s.run, null);
  assert.equal(s.receipts.length, 2);
  assert.equal(s.activity.length, 5);
  const bank = (body, fault) =>
    api(provider, prefix + "-bank-" + i, body, "SUNRISE", fault);
  const [newSend] = (await bank()).proposals;
  const pending = await bank({ ...newSend, op: "approve" });
  await bank({ op: "event" }, "bank");
  await assert.rejects(
    bank({ ...newSend, op: "execute", id: pending.id }),
    /409 stale/,
  );
  assert.equal((await bank()).outboxCount, 0);
  console.log(provider, i, "passed");
  return {
    provider,
    i,
    receipts: s.receipts,
    activity: s.activity,
    unknown: u,
    bankBlocked: true,
  };
}
const rows = [];
for (let i = 1; i <= 3; i++)
  rows.push(
    ...(await Promise.all(["cpu", "workers-ai"].map((p) => run(p, i)))),
  );
fs.writeFileSync(
  "verification/drills.json",
  JSON.stringify(rows, null, 2) + "\n",
);
