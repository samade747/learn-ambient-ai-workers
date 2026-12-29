import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { neon } from "@neondatabase/serverless";
import { response } from "../src/contracts/benchmarks.ts";

const {
  WORKER_URL: base,
  DATABASE_URL: database,
  SUNRISE_KEY: a,
  CRESCENT_KEY: b,
} = process.env;
assert(
  /^https:\/\/ambient-step-08-worker\.[a-z0-9-]+\.workers\.dev$/.test(base),
  "Expected deployed Step 03 Worker origin",
);
assert(a && b && a !== b && database, "Missing live bindings");
const sql = neon(database);
const cases = JSON.parse(
  readFileSync("evals/cases/reference-day/level0.json", "utf8"),
);
assert.equal(cases.length, 10);
async function request(path, key, body) {
  const url = new URL(path, base);
  if(!url.search)url.searchParams.set("probe",crypto.randomUUID());
  assert.equal(url.origin, base);
  return fetch(url, {
    method: body ? "POST" : "GET",
    redirect: "error",
    signal: AbortSignal.timeout(15000),
    headers: key
      ? { Authorization: "Bearer " + key, "Content-Type": "application/json" }
      : {},
    body: body && JSON.stringify(body),
  });
}
async function check() {
  const first = { question: cases[0].question, at: cases[0].at };
  assert.equal((await request("/ask", null, first)).status, 401);
  assert.equal(
    (await request("/ask", a, { ...first, tenant: "crescent" })).status,
    400,
  );
  assert.equal((await request("/ledger", a)).status, 404);
  const ids = new Set();
  for (const [i, c] of [
    ...cases,
    { ...first, expected: "PKR 330000", sources: ["cs-bank"] },
  ].entries()) {
    const other = i === cases.length,
      key = other ? b : a;
    const res = await request("/ask", key, { question: c.question, at: c.at });
    assert.equal(res.status, 200);
    const r = response.parse({ question: c.question, ...(await res.json()) });
    assert.equal(r.status, "answered");
    assert.equal(r.text, c.expected);
    assert.equal(r.at, c.at);
    assert.equal(r.model, "recorded-plan-v1");
    assert(r.elapsedMs <= 10000 && r.turns === 1 && r.costUsd === 0);
    assert.deepEqual(
      r.citations.map((x) => x.id),
      c.sources,
    );
    for (const link of r.citations) {
      const src = await request(link.href, key);
      assert.equal(src.status, 200);
      const row = await src.json();
      assert(row.id === link.id && row.at <= c.at && !row.private);
      assert.equal((await request(link.href, other ? a : b)).status, 404);
    }
    const rows =
      await sql`SELECT tenant,scenario_time,model,citation_count FROM ambient_step02_answers WHERE run_id=${r.runId}`;
    assert.deepEqual(rows, [
      {
        tenant: other ? "crescent" : "sunrise",
        scenario_time: c.at,
        model: r.model,
        citation_count: r.citations.length,
      },
    ]);
    ids.add(r.runId);
    console.log("Verified response and PostgreSQL receipt", i + 1, r.runId);
  }
  assert.equal(ids.size, cases.length + 1);
}
check().catch((e) => {
  console.error(
    "Live check failed",
    e.name,
    e.code || "",
    e.stack
      ?.split("\n")
      .find((s) => s.includes("scripts/live.mjs"))
      ?.trim(),
  );
  process.exitCode = 1;
});
