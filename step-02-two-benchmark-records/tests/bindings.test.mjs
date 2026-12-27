import test from "node:test";
import assert from "node:assert/strict";
import {handle} from "../src/worker.mjs";

test("missing database and ambiguous tenant keys stop before any source access", async () => {
  const token = crypto.randomUUID();
  const request = () => new Request("https://test.invalid/ask", {
    method: "POST",
    headers: {authorization: "Bearer " + token},
    body: JSON.stringify({question: "What is my opening balance?", at: "2027-03-03T07:30:00+05:00"})
  });
  let calls = 0;
  const env = {
    SUNRISE_KEY: token, CRESCENT_KEY: token,
    SOURCES: {fetch() {calls++; throw Error("unexpected access")}}
  };
  assert.equal((await handle(request(), env)).status, 401);
  env.CRESCENT_KEY = crypto.randomUUID();
  assert.equal((await handle(request(), env)).status, 503);
  assert.equal(calls, 0);
});
