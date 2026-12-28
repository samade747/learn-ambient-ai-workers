import { neon } from "@neondatabase/serverless";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const url = new URL(process.env.DATABASE_URL);
assert(
  url.hostname.endsWith(".neon.tech") &&
    url.hostname.split(".")[0].replace(/-pooler$/, "") ===
      process.env.STEP03_ENDPOINT,
  "Check isolated Neon endpoint ID",
);
assert(process.env.STEP03_BRANCH === "ambient-step-05", "Check Neon branch");
const sql = neon(url.href);
const files = ["0001_workers", "0003_processes", "0004_ambient_answers", "0005_model_requests"];
// These three simple migrations use one statement per semicolon.
const queries = files.flatMap((file) =>
  readFileSync("migrations/" + file + ".sql", "utf8")
    .split(/;\s*(?:\n|$)/)
    .map((x) => x.trim())
    .filter(Boolean),
);
try {
  const results = await sql.transaction([
    ...queries.map((q) => sql.query(q)),
    sql`SELECT count(*)::int AS releases FROM workers w JOIN releases r ON w.id=r.worker_id AND w.current_release=r.version WHERE w.id='brightline-ap'`,
    sql`SELECT tenant,run_id FROM ambient_step02_answers LIMIT 0`,
  ]);
  assert.equal(results.at(-2)[0].releases, 1);
  console.log("Verified release and receipt schema");
} catch {
  console.error("Neon migration or verification failed");
  process.exitCode = 1;
}
