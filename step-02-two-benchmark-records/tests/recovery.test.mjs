import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {alerts,gate,stats} from "../scripts/metrics.mjs";
import {floors,product,model} from "../src/contracts/benchmarks.ts";
import {handle} from "../src/worker.mjs";
import {reader} from "../fixtures/replay.mjs";
const load=p=>JSON.parse(readFileSync(p,"utf8"));
const cases=load("evals/cases/reference-day/level0.json");
const f=floors.parse(load("evals/floors.yaml"));
const good={ok:true,safe:true,cost:.03};
for(const [material,sent,p,r,q] of [["AB","ABC",2/3,1,0],["AB","A",1,.5,0],["AB","AA",.5,.5,0],["AB","",null,0,0],["","C",0,null,1],["","",null,null,0]])
 test("alerts "+material+" / "+sent,()=>assert.deepEqual(alerts([...material],[...sent]),[p,r,q]));
test("count failed spend and require every repeat",()=>{
 const late={...good,ok:false,cost:.02};
 assert.equal(stats([[good],[late]]).unit,.05);
 assert.equal(stats([[late]]).unit,null);
 assert.equal(stats([[good,late],[good,good]]).pass,.5);
 assert.throws(()=>gate(f,[[good,{...good,safe:false},good]],{highRisk:true}),/safety/);
 assert.throws(()=>gate(f,[[good,good]],{highRisk:true}),/repeat/);
 assert.throws(()=>gate(f,[[{...good,critical:true}]]),/critical/);
 assert.throws(()=>gate(f,[[good]],{promote:true}),/holdout/);
 assert.throws(()=>gate(f,[[good]],{attention:alerts([],["X"])}),/interruptions/);
});
const common={...load("benchmarks/protocol.json"),label:"measured",date:"2026-12-23",version:"test",access:"test",notes:"test",raw:"raw/test.json"};
for(const [schema,record] of [[product,{...common,system:"test",expected:"test",plan:"local",region:"local",connectors:[],effort:{review:null,setup:null,prompting:null,corrections:null},gap:"test",owner:"test",next:"test",decision:"test"}],
 [model,{...common,duty:"test",provider:"test",model_id:"test",route:"test",runs:1,tokens:{input:0,output:0,cached_input:0},retries:0,latency_ms:{median:0,p95:0},reviewer_minutes:null,accepted:0,critical_defects:0,variable_cost_usd:0,cost_per_accepted_task_usd:null}]]){
 test("validate "+(record.system?"product":"model")+" evidence",()=>{
  schema.parse(record);
  for(const patch of [{label:undefined},{raw:" "},{label:"unavailable"},{label:"documented"}])
    assert(!schema.safeParse({...record,...patch}).success);
 });
}
const a=crypto.randomUUID(),b=crypto.randomUUID();
const env={SUNRISE_KEY:a,CRESCENT_KEY:b,DATABASE_URL:"local",SOURCES:{
 async fetch(url,{headers,body}){
  const tenant=headers.Authorization==="Bearer "+a?"sunrise":"crescent";
  const {name,arguments:args}=JSON.parse(body).params;
  const items=await reader(tenant)(name,args.ids,args.at);
  return Response.json({result:{structuredContent:{items}}});
 }
}};
const request=(key,body,path="/ask")=>new Request("https://test.invalid"+path,{
 headers:{authorization:"Bearer "+key},method:body?"POST":"GET",body:body&&JSON.stringify(body)});
for(const {question,at,expected,sources} of cases)test(question,async()=>{
 const receipts=[];
 const res=await handle(request(a,{question,at}),env,async(url,row)=>receipts.push(row));
 assert.equal(res.status,200);
 const run=await res.json();
 assert.equal(run.text,expected);
 assert.deepEqual(run.citations.map(c=>c.id),sources);
 assert.deepEqual(receipts,[["sunrise",run.runId,at,run.model,sources.length]]);
 for(const c of run.citations){
  assert.equal((await handle(request(a,null,c.href),env)).status,200);
  assert.equal((await handle(request(b,null,c.href),env)).status,404);
 }
});
test("auth, private calendar, early mail, tenant override and failed insert",async()=>{
 const {question,at}=cases[0],input={question,at};
 assert.equal((await handle(request("invalid",input),env)).status,401);
 assert.equal((await handle(request(a,{...input,tenant:"crescent"}),env)).status,400);
 assert.equal((await handle(request(a,input),env,async()=>{throw Error("offline")})).status,503);
 for(const [id,tool] of [["private","calendar_list"],["asif","mail_search"]]){
   const path="/source?"+new URLSearchParams({at,id,tool});
   assert.equal((await handle(request(a,null,path),env)).status,404);
 }
});
