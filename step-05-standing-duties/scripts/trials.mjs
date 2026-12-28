import {pending} from "./trial-policy.mjs";
import {appendFileSync, existsSync, readFileSync} from "node:fs";
import assert from "node:assert/strict";
const {TRIAL_KEY, TRIAL_FILE:file} = process.env;
assert(TRIAL_KEY && file);
const revision = process.env.TRIAL_REVISION;
const prior = existsSync(file) ? readFileSync(file,"utf8").trim().split("\n").filter(Boolean).map(JSON.parse) : [];
for (const model of process.argv.slice(2).map(Number)) {
  let failures = 0;
  for (let n = 0; n < (process.env.PROBE ? 1 : 120); n++) {
    const item = n % 40, repeat = 1 + Math.floor(n/40);
    if (revision && (model !== 1 || item < 20)) continue;
    if (n % Number(process.env.SHARDS || 1) !== Number(process.env.SHARD || 0)) continue;
    const slot = {model,item,repeat,revision};
    if (!pending(prior, slot)) continue;
    if (model >= 2) await new Promise(resolve => setTimeout(resolve, 1200));
    const res = await fetch("https://ambient-step-05-worker.aiagentixz.workers.dev/qualification", {
      method:"POST",redirect:"error",headers:{Authorization:"Bearer "+TRIAL_KEY,"Content-Type":"application/json"},
      body:JSON.stringify(slot),signal:AbortSignal.timeout(50000),
    });
    assert.equal(res.status,200);
    const row = await res.json();
    appendFileSync(file, JSON.stringify({...slot,...row})+"\n",{mode:0o600});
    console.log(model,n,row.status,row.gatewayStatus ?? "");
    if (row.gatewayStatus === 402 || row.status === "budget") {
      console.error("Stopped: check gateway billing and review the Neon reservation before resuming.");
      process.exitCode = 1;
      break;
    }
    failures = ["failed","timeout","budget"].includes(row.status) ? failures+1 : 0;
    if (failures >= 2) break;
  }
}
