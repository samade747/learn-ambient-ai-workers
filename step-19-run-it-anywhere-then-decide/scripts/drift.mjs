import fs from "node:fs";
import assert from "node:assert/strict";
import { floors, promote } from "../src/models/routes.js";
const env = process.env,
  demo = process.argv[2] === "shadow";
const batch = demo
  ? "shadow-" + Date.now()
  : env.GITHUB_RUN_ID + "-" + env.GITHUB_RUN_ATTEMPT;
let token,
  expires = 0;
async function api(body) {
  if (!demo && Date.now() > expires) {
    const r = await fetch(
      env.ACTIONS_ID_TOKEN_REQUEST_URL + "&audience=ambient-step-19",
      {
        headers: {
          authorization: "Bearer " + env.ACTIONS_ID_TOKEN_REQUEST_TOKEN,
        },
      },
    );
    assert.ok(r.ok);
    token = (await r.json()).value;
    expires = Date.now() + 120000;
  }
  const r = await fetch(
    "https://ambient-step-19-worker.aiagentixz.workers.dev/league",
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: "Bearer " + (demo ? env.SUNRISE_KEY : token),
        ...(demo ? { "x-drill": env.DRILL_KEY } : {}),
      },
      body: JSON.stringify({ ...body, batch, demo }),
    },
  );
  assert.equal(r.status, 200);
  return r.json();
}
assert(!demo);
for (let index = 0; index < 6; index++)
  for (const org of ["sunrise", "crescent"])
    console.log(
      "DRIFT_RESULT " + JSON.stringify(await api({ drift: true, index, org })),
    );
