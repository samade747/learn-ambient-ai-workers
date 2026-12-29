import assert from "node:assert/strict";
const base = "https://ambient-step-07-worker.aiagentixz.workers.dev";
const { SUNRISE_KEY: a, CRESCENT_KEY: b, EVENT_KEY: f } = process.env;
async function send(path, key, body) {
  const r = await fetch(
    base +
      path +
      (path.includes("?") ? "&" : "?") +
      "probe=" +
      crypto.randomUUID(),
    {
      method: body ? "POST" : "GET",
      headers: {
        authorization: "Bearer " + key,
        "content-type": "application/json",
      },
      redirect: "error",
      body: body && JSON.stringify(body),
    },
  );
  return r;
}
assert.equal((await send("/inbox", "invalid")).status, 401);
assert.equal((await send("/bills", a, {})).status, 405);
assert.equal((await send("/duties/events", a, {})).status, 403);
const event = {
  source: "calendar",
  kind: "reminder",
  date: "2026-12-28",
  supplier: "metro",
  id: "step06-close",
};
for (let i = 0; i < 2; i++) {
  const res = await send("/duties/events", f, { events: [event] });
  assert.equal(res.status, 202);
  const { id } = await res.json();
  let report;
  for (let n = 0; n < 45 && !report; n++) {
    await new Promise((resolve) => setTimeout(resolve, 2000));
    report = (
      await (await send("/inbox?stream=workers-ai-discovery", a)).json()
    ).runs.find((x) => x.id === id)?.report;
  }
  assert(report);
  assert.equal(report.calls, 0);
  if (i) assert.equal(report.claimed, 0);
}
for (const key of [a, b]) {
  const { tasks } = await (await send("/duties", key)).json();
  assert.equal(
    tasks.filter((t) => t.id === "close:step06-close").length,
    key === a ? 1 : 0,
  );
}
console.log(
  "PASS: unauthorized inbox, direct bill blocked, owner cannot forge events, queued close reminder once, Crescent isolation",
);
