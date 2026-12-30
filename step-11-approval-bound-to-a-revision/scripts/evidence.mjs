import { neon } from "@neondatabase/serverless";
import { api } from "./api.mjs";
import assert from "node:assert/strict";
import fs from "node:fs";
const sql = neon(process.env.DATABASE_URL);
const [day, other] = await Promise.all(
  ["sunrise", "crescent"].map(async (org) => {
    const [, rows] = await sql.transaction([
      sql.query("select set_config('app.org_id',$1,true)", [org]),
      sql.query(
        "select scenario,state from approval11.books where scenario in ('cpu-day','workers-ai-day') order by scenario",
      ),
    ]);
    return rows;
  }),
);
assert.equal(other.length, 0);
assert.equal(day.length, 2);
for (const row of day) {
  const s = row.state;
  const live = await api(row.scenario.slice(0, -4), "day");
  assert.deepEqual(live.receipts, s.receipts);
  assert.equal(s.outbox.length, 1);
  assert.equal(s.approvals.length, 2);
  assert.equal(s.run, null);
  assert.equal(s.rows.length, 4);
}
fs.writeFileSync(
  "verification/receipts.json",
  JSON.stringify(day, null, 2) + "\n",
);
