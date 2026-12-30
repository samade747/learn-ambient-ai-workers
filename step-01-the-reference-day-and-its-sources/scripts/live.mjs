import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { verify } from "./verify.mjs";
const {
  WORKER_URL: base,
  DATABASE_URL: database,
  SUNRISE_KEY: a,
  CRESCENT_KEY: b,
} = process.env;
assert(
  /^https:\/\/ambient-step-01-worker\.[a-z0-9-]+\.workers\.dev$/.test(base),
  "Expected deployed Step 01 Worker origin",
);
assert(a && b && a !== b && database, "Missing live bindings");
const cases = JSON.parse(
  readFileSync("evals/cases/reference-day/level0.json", "utf8"),
);
assert.equal(cases.length, 10);
verify(assert, base, database, a, b, cases).catch((e) => {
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
