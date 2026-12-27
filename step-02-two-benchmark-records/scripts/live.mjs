import {readFileSync} from "node:fs";
async function verify(){


const {SUNRISE_KEY:a,CRESCENT_KEY:b,DATABASE_URL:db}=process.env;
assert(a&&b&&a!==b&&db,'Missing scoped test secrets');
const target=new URL(db);
assert(["ep-late-haze-bnq526be.c-10.us-east-2.aws.neon.tech","ep-late-haze-bnq526be-pooler.c-10.us-east-2.aws.neon.tech"].includes(target.hostname) && target.pathname==="/ambient_step02","Wrong database");
const sql=neon(db);
const origin='https://ambient-step-02-worker.aiagentixz.workers.dev';
async function call(path,key,body){
 const url=new URL(path,origin);
 assert.equal(url.origin,origin);
 return fetch(url,{method:body?'POST':'GET',redirect:'error',signal:AbortSignal.timeout(15000),headers:key?{Authorization:'Bearer '+key,'Content-Type':'application/json'}:{},body:body&&JSON.stringify(body)});
}
const opening='What is my opening balance?';
const at='2027-03-03T07:30:00+05:00';
assert.equal((await call('/ask',null,{question:opening,at})).status,401);
assert.equal((await call('/ledger',a)).status,404);
assert.equal((await call('/ask',a,{question:opening,at,tenant:'crescent'})).status,400);
const cases=JSON.parse(readFileSync("evals/cases/reference-day/level0.json","utf8"));
assert.equal(cases.length,10);
cases.push({question:opening,at,expected:"PKR 330000",sources:["cs-bank"],tenant:"crescent"});
for(const {question,at:ts,expected:text,sources:ids,tenant="sunrise"} of cases){
 const key=tenant==='sunrise'?a:b;
 const res=await call('/ask',key,{question,at:ts});
 assert.equal(res.status,200);
 const run=await res.json();
 assert.equal(run.status,'answered');
 assert.equal(run.text,text);
 assert.equal(run.at,ts);
 assert(run.turns===1&&run.costUsd===0&&run.elapsedMs<=10000);
 assert.deepEqual(run.citations.map(c=>c.id),ids);
 for(const c of run.citations){
  const row=await (await call(c.href,key)).json();
  assert(row.id===c.id&&!row.private&&row.at<=ts);
  assert.equal((await call(c.href,key===a?b:a)).status,404);
 }
 const receipts=await sql.query('SELECT tenant,scenario_time,model,citation_count FROM ambient_step02_answers WHERE run_id=$1',[run.runId]);
 assert.deepEqual(receipts,[{tenant,scenario_time:ts,model:'recorded-plan-v1',citation_count:ids.length}]);
 console.log('Verified',tenant,ts,run.runId);
}

}
import assert from "node:assert/strict";
import {neon} from "@neondatabase/serverless";
verify().catch(e=>{
 console.error("Live check failed",e.name,e.code||"",e.stack?.split("\n").find(line=>line.includes("scripts/live.mjs"))?.trim());
 process.exitCode=1;
});
