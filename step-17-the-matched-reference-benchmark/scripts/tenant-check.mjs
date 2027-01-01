import { neon } from "@neondatabase/serverless";
import assert from "node:assert/strict";
import fs from "node:fs";
const db = neon(process.env.DATABASE_URL);
const evidence = {};
for (const org of ["sunrise", "crescent"]) {
  const [, books, requests] = await db.transaction([
    db.query("select set_config('app.org_id',$1,true)", [org]),
    db.query(
      "select count(*)::int as total from isolation17.books where scenario like 'match17b-%' and seq=2",
    ),
    db.query(
      "select provider,count(*)::int as total from isolation17.egress where id like 'match17b-%' group by provider order by provider",
    ),
  ]);
  assert.equal(books[0].total, org === "sunrise" ? 84 : 0);
  assert.deepEqual(
    requests,
    org === "sunrise"
      ? [
          { provider: "cpu", total: 12 },
          { provider: "workers-ai", total: 12 },
        ]
      : [],
  );
  evidence[org] = { books: books[0].total, requests };
}
fs.writeFileSync(
  "verification/tenant17.json",
  JSON.stringify(evidence, null, 2) + "\n",
);
