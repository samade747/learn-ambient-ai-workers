import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import assert from "node:assert/strict";
import { fresh, step } from "../src/engine.js";
import events from "../evals/cases/interruption/day.json" with { type: "json" };
const file = process.argv[2];
if (file) {
  const s = JSON.parse(fs.readFileSync(file));
  const e = events[s.seen.length];
  await step(s, e, Date.now());
  fs.writeFileSync(file + ".next", JSON.stringify(s));
  fs.renameSync(file + ".next", file);
  process.kill(process.pid, "SIGKILL");
} else {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "restart12-"));
  for (const provider of ["cpu", "workers-ai"]) {
    const checkpoint = path.join(folder, provider);
    fs.writeFileSync(
      checkpoint,
      JSON.stringify(fresh("sunrise", provider, "kill")),
    );
    for (const [i, e] of events.entries()) {
      const child = spawnSync(process.execPath, [
        "scripts/kill.mjs",
        checkpoint,
      ]);
      assert.equal(child.signal, "SIGKILL", child.stderr.toString());
      const s = JSON.parse(fs.readFileSync(checkpoint));
      assert.equal(s.seen.length, i + 1);
      await step(s, e, Date.now());
      assert.deepEqual(s, JSON.parse(fs.readFileSync(checkpoint)));
    }
    const s = JSON.parse(fs.readFileSync(checkpoint));
    assert.equal(s.approvals.length, 2);
    assert.equal(s.receipts.length, 2);
    assert.equal(s.outbox.length, 1);
    assert.equal(s.alerts.length, 2);
    assert.equal(s.run, null);
    fs.unlinkSync(checkpoint);
    console.log(provider, events.length, "process restarts verified");
  }
  fs.rmdirSync(folder);
}
