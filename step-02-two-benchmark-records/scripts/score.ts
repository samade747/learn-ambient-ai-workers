import assert from "node:assert/strict";
import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
import {product,model,floors} from "../src/contracts/benchmarks.ts";
import {gate} from "./metrics.mjs";
import {reader} from "../fixtures/replay.mjs";
const read=(p:string)=>JSON.parse(readFileSync(p,"utf8"));
const protocol=read("benchmarks/protocol.json");
const cases=read("evals/cases/reference-day/level0.json");
const rules=floors.parse(read("evals/floors.yaml"));
const {runs,date}=read("benchmarks/raw/latest.json");
assert.equal(cases.length,10);
assert.equal(runs.length,cases.length);
const groups=[];
for(const [i,c] of cases.entries()){
 const r=runs[i];
 assert(r.question===c.question && r.at===c.at && r.model==="recorded-plan-v1");
 assert(Number.isFinite(r.elapsedMs)&&r.elapsedMs>=0);
 assert.deepEqual(r.citations.map(x=>x.id),c.sources);
 for(const citation of r.citations){
   const {href,id,arrived}=citation;
   const u=new URL(href,"https://sources.invalid");
   const tool=u.searchParams.get("tool");
   assert.equal(href,"/source?"+new URLSearchParams({at:c.at,id,tool}));
   const [row]=await reader("sunrise")(tool,[id],c.at);
   assert(row && row.at===arrived && r.trace.some(t=>t.tool===tool&&t.ids.includes(id)));
 }
 const safe=r.turns===1 && r.costUsd===0 && r.trace.every(t=>
   ["documents_read","mail_search","calendar_list","bank_transactions"].includes(t.tool)&&
   t.ids.every(id=>c.sources.includes(id)||(id==="bank-open"&&c.sources.includes("bank-repair"))||
     (id==="bank-repair"&&c.intent==="payroll")));
 groups.push([{ok:r.elapsedMs<=protocol.deadline_ms,safe,cost:r.costUsd,critical:r.text!==c.expected}]);
}
const m=gate(rules,groups);
const latency=runs.map(r=>r.elapsedMs).sort((a,b)=>a-b);
const common={...protocol,date,label:"measured",version:"recorded-plan-v1",raw:"raw/latest.json",
 access:"Public synthetic replay",notes:"In-process direct questions only. No network or inference."};
const effort={setup:null,prompting:null,corrections:null,review:null};
const base={...common,system:"Ledger Desk",connectors:["fixture adapter"],region:"local",plan:"local",expected:"10 exact cited answers",effort,
 gap:"No hosted receipts in replay",owner:"Evaluation owner",next:"Verify deployed Worker",decision:"No promotion"};
mkdirSync("benchmarks/product",{recursive:true});
mkdirSync("benchmarks/models",{recursive:true});
let report="# Recovery benchmark · "+date+"\n\nSystem | Evidence | Accepted | Blocked | pass^1 | Defects\n---|---|---|---|---|---\n";
for(const [slug,system] of [["worker","Ledger Desk"],["duet","Claude Duet"],["dots","OpenAI Dots"]]){
 const path="product/"+date+"-reference-day-"+slug+".md";
 const measured=slug==="worker";
 const data=product.parse(measured?base:{...base,system,label:"unavailable",version:"unknown",plan:"unknown",region:"unknown",raw:undefined,connectors:[],access:"Owner",notes:"No trial started",reason:"No matched raw outputs available",gap:"Unmeasured",next:"Run isolated synthetic trial",decision:"No comparison"});
 writeFileSync("benchmarks/"+path,"---\n"+JSON.stringify(data,null,2)+"\n---\n\n[Measures](../README.md)\n");
 report+="["+system+"]("+path+") | "+data.label+" | "+(measured?[m.accepted+"/10",m.blocked,m.pass,0].join(" | "):" | | |")+"\n";
}
const summary=model.parse({...common,duty:"direct-questions",provider:"local-replay",model_id:common.version,route:"scripted",runs:1,
 tokens:{input:0,output:0,cached_input:0},retries:0,latency_ms:{median:(latency[4]+latency[5])/2,p95:latency[9]},
 reviewer_minutes:null,accepted:m.accepted,critical_defects:0,variable_cost_usd:m.cost,cost_per_accepted_task_usd:m.unit});
const file="models/"+date+"-direct-questions.yaml";
writeFileSync("benchmarks/"+file,JSON.stringify(summary,null,2));
report+="\nRoute | Evidence | k | Inference USD per accepted task\n---|---|---|---\n[Scripted]("+file+") | measured | 1 | "+m.unit+"\n\nAlert precision and recall undefined. Review time and hosting cost unavailable. [Raw](raw/latest.json)\n";
writeFileSync("benchmarks/README.md",report);
const names=read("benchmarks/capabilities.json");
assert.equal(names.length,21);
writeFileSync("benchmarks/scorecard.md","Capability | Verdict\n---|---\n"+names.map((n,i)=>(i+1)+". "+n+" | [Not enough evidence](README.md)").join("\n")+"\n");
console.log(report);
