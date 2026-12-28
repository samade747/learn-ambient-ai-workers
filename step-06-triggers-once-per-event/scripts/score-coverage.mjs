import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { neon } from "@neondatabase/serverless";
import { catalog } from "../src/models/catalog.ts";
import { exercise, qualify } from "../src/models/qualify.ts";

const read = path => readFileSync(path,"utf8").trim();
const cases = exercise.array().parse(JSON.parse(read("evals/cases/qualification/morning-brief.json")));
const rows = read(process.env.TRIAL_FILE).split("\n").map(JSON.parse);
assert.equal(rows.length, 60);
assert.equal(new Set(rows.map(r => r.id)).size, 60);
const sql = neon(process.env.DATABASE_URL);
const logs = await sql`SELECT request_id, model_id, model_version, status, cost_usd
  FROM ambient_step03_requests WHERE tenant='synthetic' AND evidence='live'
  AND duty='morning-brief' AND provider='workers-ai'`;
const { provider, model, version } = catalog[1];
const attempts = rows.map(r => {
  assert(r.revision === "coverage-v2" && r.model === 1 && r.item >= 20);
  const log = logs.find(l => l.request_id === r.id);
  assert(log && log.model_id === model && log.model_version === version && log.status === r.status);
  if (r.value?.kind === "brief") assert.equal(typeof r.modelPayrollCovered, "boolean");
  return { provider, model, version, duty:"morning-brief", evidence:"live",
    caseId:cases[r.item-20].id, repeat:r.repeat, output:r.value ?? null,
    variableCostUSD:log.cost_usd === null ? undefined : Number(log.cost_usd) };
});
const raw = attempts.map((a,i) => a.output?.kind === "brief"
  ? {...a, output:{...a.output, payrollCovered:rows[i].modelPayrollCovered}} : a);
const report = {
  revision:"coverage-v2",
  description:"Same live attempts scored before and after the Worker compares balance >= payroll. Costs overlap.",
  modelOnly:qualify(cases,raw), worker:qualify(cases,attempts),
};
writeFileSync("evals/results/coverage-v2.json",JSON.stringify(report,null,2)+"\n");
console.log(report.modelOnly.failed, report.worker.failed, report.worker.totalVariableUSD);
