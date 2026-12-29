import { intake } from "../src/triggers/dedupe.ts";
import assert from "node:assert/strict";
import { neon } from "@neondatabase/serverless";
const url = process.env.DATABASE_URL,
  stream = "lease-" + crypto.randomUUID();
const store = intake(url, "sunrise", stream);
const rows = [{ id: stream, body: { id: "test" } }];
assert.equal((await store.claim(rows, 0, stream)).length, 1);
assert.equal((await store.claim(rows, 119999, "another")).length, 0);
const second = crypto.randomUUID();
assert.equal((await store.claim(rows, 120000, second)).length, 1);
await assert.rejects(store.finish(stream, stream, 1, [], {}), {
  code: "22012",
});
const action = {
  id: stream,
  task: "test",
  body: { draft: true },
  notify: null,
};
await assert.rejects(store.finish(second, stream, 1, [action], {}), {
  code: "23502",
});
const sql = neon(url);
async function check(tenant, expected) {
  const [, drafts, inbox] = await sql.transaction([
    sql.query("SELECT set_config('app.org_id',$1,true)", [tenant]),
    sql.query("SELECT id FROM intake.drafts WHERE id=$1", [stream]),
    sql.query("SELECT id FROM intake.inbox WHERE id=$1", [stream]),
  ]);
  assert.equal(drafts.length, expected);
  assert.equal(inbox.length, expected);
}
await check("sunrise", 0);
await store.finish(second, stream, 1, [{ ...action, notify: true }], {});
await check("sunrise", 1);
await check("crescent", 0);
assert.equal((await store.claim(rows, 999999, "retry")).length, 0);
assert.equal((await intake(url, "crescent", stream).read()).events.length, 0);
console.log(
  "PASS: live lease, expiry, stale writer, atomic rollback, retry, terminal state, tenant isolation",
);
