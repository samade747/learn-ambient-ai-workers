import test from "node:test";
import assert from "node:assert/strict";
import { origins, transferOrigins } from "../scripts/origins.mjs";
const client = (id) => ({
  STEP19_SUBDOMAIN: id,
  STEP19_SERVICE: "worker",
  SUNRISE_KEY: id + "-s",
  CRESCENT_KEY: id + "-c",
  DRILL_KEY: id + "-d",
  SEAL: id + "-feed",
});
const a = client("first"),
  b = client("second");
test("bind each service to its configured account", () => {
  assert.deepEqual(transferOrigins(a, b), {
    worker: "https://ambient-step-19-worker.first.workers.dev",
    replica: "https://ambient-step-19-worker.second.workers.dev",
    feed: "https://ambient-step-19-sources.first.workers.dev",
  });
  assert.match(
    origins({ ...a, STEP19_SERVICE: "replica" }).worker,
    /19-replica\.first\./,
  );
});
test("refuse malformed or conflicting destinations before connecting", () => {
  for (const STEP19_SUBDOMAIN of [
    "",
    "foo.bar",
    "user@host",
    "foo/",
    "x?",
    "a".repeat(64),
    undefined,
  ])
    assert.throws(() => origins({ ...a, STEP19_SUBDOMAIN }));
  assert.throws(() => origins({ ...a, WORKER_ORIGIN: "http://localhost" }));
});
test("require independent credentials on transfer", () => {
  assert.throws(() => transferOrigins(a, a));
  for (const key of ["SUNRISE_KEY", "CRESCENT_KEY", "DRILL_KEY"]) {
    assert.throws(() => transferOrigins(a, { ...b, [key]: a[key] }));
    assert.throws(() => origins({ ...a, [key]: "" }));
  }
});
