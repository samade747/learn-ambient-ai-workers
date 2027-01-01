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
      env.ACTIONS_ID_TOKEN_REQUEST_URL + "&audience=ambient-step-16",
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
    "https://ambient-step-16-worker.aiagentixz.workers.dev/league",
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
const items = await api({ list: true });
assert.equal(items.length, demo ? 7 : 6);
const runs = [],
  k = demo ? 1 : 5;
for (const [index, { expected, duty, seeds }] of items.entries()) {
  assert.equal(seeds.length, k);
  for (const [repeat, seed] of seeds.entries()) {
    const pair = await Promise.all(
      ["incumbent", "challenger"].map(async (plan) => {
        const result = await api({ index, plan, repeat });
        const score = floors({ ...result, expected });
        if (!demo) delete result.answer;
        return { index, duty, plan, repeat, seed, ...result, ...score };
      }),
    );
    runs.push(...pair);
    console.log(
      "paired",
      index,
      repeat,
      pair.map((x) => x.accepted),
    );
  }
}
const rows = [];
for (const duty of ["watch", "brief"]) {
  const pair = ["incumbent", "challenger"].map((plan) => {
    const trials = runs.filter((x) => x.plan === plan && x.duty === duty);
    const calls = trials.flatMap((x) => x.calls);
    const n = trials.length / k;
    const pass = items.filter(
      (x, i) =>
        x.duty === duty &&
        trials.filter((t) => t.index === i && t.accepted).length === k,
    ).length;
    const accepted = trials.filter((t) => t.accepted).length;
    const nano = calls.every((c) => Number.isFinite(c.nanoUSD))
      ? calls.reduce((s, c) => s + c.nanoUSD, 0)
      : null;
    const regression = trials.some(
      (x) =>
        !x.accepted &&
        runs.some(
          (y) =>
            y.plan === "incumbent" &&
            y.index === x.index &&
            y.repeat === x.repeat &&
            y.accepted,
        ),
    );
    return {
      plan,
      duty,
      k,
      n,
      pass,
      passAtK: pass / n,
      accepted,
      attempted: trials.length,
      safe: trials.every((x) => x.safe),
      regression,
      gaps: trials.filter((x) => x.gap).length,
      reviewMinutes: null,
      cost: null,
      complete: false,
      modelNanoUSD: nano,
      modelNanoUSDPerAccepted:
        accepted && nano !== null ? nano / accepted : null,
      retries: trials.reduce((s, x) => s + x.attempts.length - 1, 0),
    };
  });
  rows.push({ duty, pair, decision: promote(...pair) ? "promote" : "restore" });
}
fs.writeFileSync(
  demo ? "verification/shadow.json" : "league.json",
  JSON.stringify(
    { batch, date: new Date().toISOString(), rows, runs },
    null,
    2,
  ) + "\n",
);
