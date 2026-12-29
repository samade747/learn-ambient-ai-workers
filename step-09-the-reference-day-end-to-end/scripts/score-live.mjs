import { neon } from "@neondatabase/serverless";
import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { catalog } from "../src/models/catalog.ts";
import { exercise, qualify } from "../src/models/qualify.ts";

const read = file => readFileSync(file, "utf8").trim().split("\n").map(JSON.parse);
const rows = [
  ...read(process.env.TRIAL_FILE).filter(row => row.model < 2 && !row.revision),
  ...read(process.env.CPU_FILE).filter(row => row.model >= 2 && !row.revision),
];
assert.equal(rows.length, 480);
const receipts = [];
const sql = neon(process.env.DATABASE_URL);
const logs = await sql`SELECT request_id, model_id, model_version, provider, duty, status,
  cost_usd, input_tokens, output_tokens, round(extract(epoch from (completed_at-started_at))*1000) as ms
  FROM ambient_step03_requests WHERE evidence='live' AND tenant='synthetic'`;
const byId = new Map(logs.map(r => [r.request_id, r]));
assert.equal(new Set(rows.map(r => r.id)).size, rows.length);
const records = [];
for (const [model,c] of catalog.entries()) {
  for (const [d,duty] of ["watch-bills","morning-brief"].entries()) {
    const cases = exercise.array().parse(JSON.parse(readFileSync("evals/cases/qualification/"+duty+".json","utf8")));
    const attempts = [], latency = [];
    for (const row of rows.filter(r => r.model === model && Math.floor(r.item/20) === d)) {
      const log = byId.get(row.id);
      assert(log && log.model_id === c.model && log.model_version === c.version &&
        log.provider === c.provider && log.duty === duty && log.status === row.status);
      assert(["accepted","invalid"].includes(log.status), "Incomplete inference");
      assert(Number(log.input_tokens) > 0 && Number(log.output_tokens) > 0);
      assert.equal(row.status === "accepted", !!row.value);
      if (c.provider === "cpu") {
        assert(row.gatewayId && ["invoice","payroll","unavailable"].includes(row.modelLabel));
      }
      receipts.push({gatewayId:row.gatewayId, modelLabel:row.modelLabel, request:row.id, provider:c.provider, model:c.model, duty,
        caseId:cases[row.item%20].id, repeat:row.repeat, status:log.status,
        inputTokens:log.input_tokens, outputTokens:log.output_tokens,
        latencyMs:Number(log.ms), costUSD:Number(log.cost_usd)});
      latency.push(Number(log.ms));
      attempts.push({
        provider:c.provider, model:c.model, version:c.version, duty, evidence:"live",
        caseId:cases[row.item%20].id, repeat:row.repeat, output:row.value ?? null,
        variableCostUSD: log.cost_usd === null ? undefined : Number(log.cost_usd),
      });
    }
    assert.equal(attempts.length,60);
    latency.sort((a,b)=>a-b);
    records.push(attempts.length ? {
      ...qualify(cases,attempts), p95RequestMs:latency[Math.ceil(latency.length*.95)-1],
    } : {provider:c.provider,model:c.model,version:c.version,duty,runs:0,qualified:false,status:"not evaluated"});
  }
}
assert.equal(new Set(receipts.filter(r => r.provider==="cpu").map(r => r.gatewayId)).size,240);
writeFileSync("evals/results/receipts.jsonl",receipts.map(r=>JSON.stringify(r)).join("\n")+"\n");
const report = {
  description:"Live synthetic trials. USD estimates use logged tokens and catalog prices. Latency includes logging. No customer data.",
  cpuRoute:"Managed AI Gateway custom provider, local llama.cpp classification and deterministic source parsing. No external model fee. Infrastructure excluded.",
  records,
};
writeFileSync("evals/results/live.json", JSON.stringify(report,null,2)+"\n");
for (const r of records) console.log(r.model,r.duty,r.runs,r.acceptedCases,r.totalVariableUSD);
