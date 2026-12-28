import assert from "node:assert/strict";
const origin = "https://ambient-step-06-worker.aiagentixz.workers.dev";
for (const provider of ["cpu", "workers-ai"]) {
  for (const time of ["08:00", "08:15", "08:30", "08:30"]) {
    const url =
      origin +
      "/bills?release=1&provider=" +
      provider +
      "&time=" +
      time +
      "&probe=" +
      crypto.randomUUID();
    const res = await fetch(url, {
      method: "POST",
      redirect: "error",
      headers: { authorization: "Bearer " + process.env.SUNRISE_KEY },
    });
    if (!res.ok) {
      console.log(provider, res.status, (await res.text()).slice(0, 100));
      process.exitCode = 1;
      break;
    }
    const { task, notify } = await res.json();
    console.log(provider, time, task?.rev, notify);
    assert(task);
    if (time === "08:30") assert.equal(task.rev, 2);
    if (time === "08:15") assert(!notify);
    assert.equal(task.body.options.length, task.rev === 2 ? 1 : 2);
    assert.equal(
      task.body.options[0].after,
      task.rev === 2 ? 4100000 : 12600000,
    );
  }
}
