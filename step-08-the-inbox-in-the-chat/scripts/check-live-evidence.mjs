import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
import {catalog} from "../src/models/catalog.ts";
const load = path => readFileSync("evals/results/"+path,"utf8").trim();
const {records} = JSON.parse(load("live.json"));
const rows = load("receipts.jsonl").split("\n").map(JSON.parse);
assert.equal(records.length, 8);
const ids = rows.filter(r => r.provider === "cpu").map(r => r.gatewayId);
assert(ids.every(id => typeof id === "string" && id.length > 0));
assert.equal(new Set(ids).size, 240);
assert.equal(rows.length, 480);
assert.equal(new Set(rows.map(x => x.request)).size, 480);
for (const candidate of catalog) {
  for (const duty of ["watch-bills","morning-brief"]) {
    const same = x => x.provider === candidate.provider && x.model === candidate.model && x.duty === duty;
    const summary = records.find(same);
    assert.equal(summary.version, candidate.version);
    const attempts = rows.filter(same);
    assert.equal(attempts.length, 60);
    assert.equal(summary.runs, 60);
    assert.equal(summary.cases, 20);
    assert.equal(summary.qualified, summary.failed.length === 0);
    assert.equal(summary.acceptedCases, 20 - summary.failed.length);
    for (let n=1; n<=20; n++) {
      const id = duty + "-" + String(n).padStart(2,"0");
      const group = attempts.filter(x => x.caseId === id);
      assert.deepEqual(group.map(x => x.repeat).sort(), [1,2,3]);
      for (const r of group) {
        assert(["accepted","invalid"].includes(r.status));
        if (r.status === "invalid") assert(summary.failed.includes(id));
        assert(r.inputTokens > 0 && r.outputTokens > 0 && r.latencyMs >= 0);
        if (candidate.provider === "cpu") {
          assert.equal(r.costUSD, 0);
          assert(["invoice","payroll","unavailable"].includes(r.modelLabel));
          if (!summary.failed.includes(id)) {
            const expected = JSON.parse(readFileSync("evals/cases/qualification/"+duty+".json","utf8"))[n-1].expected;
            assert.equal(r.modelLabel, {bill:"invoice",brief:"payroll",refuse:"unavailable"}[expected.kind]);
          }
        }
      }
    }
    const cost = attempts.reduce((sum,r) => sum+r.costUSD,0);
    assert(Math.abs(summary.totalVariableUSD-cost) < 1e-9);
  }
}
console.log("480 unique inference receipts across 8 model-duty records");
