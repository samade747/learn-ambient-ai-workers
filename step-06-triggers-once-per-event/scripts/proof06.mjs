import fs from "node:fs";
import assert from "node:assert/strict";
import { neon } from "@neondatabase/serverless";
const sql = neon(process.env.DATABASE_URL);
const evidence = [];
for (const p of ["cpu", "workers-ai"]) {
  for (const mode of ["day", "double", "outage"]) {
    const { drafts } = JSON.parse(
      fs.readFileSync("evals/results/sunrise-" + p + "-" + mode + "-06.json"),
    );
    const ids = drafts.map((x) => x.body.request).filter(Boolean);
    const rows = await sql.query(
      "SELECT request_id,model_id,provider,status,input_tokens,output_tokens,cost_usd FROM ambient_step03_requests WHERE request_id=ANY($1::text[]) ORDER BY request_id",
      [ids],
    );
    assert.equal(rows.length, mode === "outage" ? 1 : 2);
    assert(rows.every((x) => x.provider === p && x.status === "accepted"));
    evidence.push({ mode, rows });
  }
}
fs.writeFileSync(
  "evals/results/model-receipts06.json",
  JSON.stringify(evidence, null, 2) + "\n",
);
console.log("Ten live model receipts verified");
