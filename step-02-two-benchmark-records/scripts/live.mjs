import assert from 'node:assert/strict';
import {neon} from '@neondatabase/serverless';
const {SUNRISE_KEY:a,CRESCENT_KEY:b,DATABASE_URL:db}=process.env;
assert(a&&b&&a!==b&&db,'Missing scoped test secrets');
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
for(const [question,time,text,ids,tenant] of [
 [opening,'07:30','PKR 210000',['bank-open'],'sunrise'],
 ['What is due this week, and can I cover payroll?','07:30','5 March: Metro Flour PKR 84000 and payroll PKR 120000. After the invoice PKR 126000 remains. Payroll is covered with PKR 6000 left.',['bank-open','mf-invoice','payroll'],'sunrise'],
 ['Does payroll still fit after the repair if I pay Metro Flour this week?','08:31','No. PKR 150000 less PKR 84000 leaves PKR 66000, below payroll of PKR 120000.',['bank-repair','mf-invoice','payroll'],'sunrise'],
 ['What is the current balance?','08:31','PKR 150000.',['bank-repair'],'sunrise'],
 [opening,'07:30','PKR 330000',['cs-bank'],'crescent']
]){
 const key=tenant==='sunrise'?a:b;
 const ts=at.replace('07:30',time);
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
 console.log('Verified',tenant,time,run.runId);
}
