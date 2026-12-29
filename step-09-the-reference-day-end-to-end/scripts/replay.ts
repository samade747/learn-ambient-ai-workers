import assert from "node:assert/strict";
import fs from "node:fs";
import {execFileSync} from "node:child_process";
const root="https://ambient-step-09-worker.aiagentixz.workers.dev";
const [provider="workers-ai",trial="1",limit="08:30"]=process.argv.slice(2);
assert(["cpu","workers-ai"].includes(provider)&&/^[a-z0-9-]+$/.test(trial));
const file="verification/"+provider+"-"+trial+".json";
const log=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,"utf8")):{provider,batch:trial==="1"?undefined:crypto.randomUUID(),phases:[]};
const stream=provider+"-day"+(log.batch?"-"+log.batch:"");
const write=()=>fs.writeFileSync(file,JSON.stringify(log,null,2)+"\n");
async function api(path:string,body?:unknown){
 const url=new URL(path,body?root.replace("-worker.","-sources."):root);
 url.searchParams.set("probe",crypto.randomUUID());
 const r=await fetch(url,{method:body?"POST":"GET",redirect:"error",headers:{"content-type":"application/json",authorization:"Bearer "+process.env.SUNRISE_KEY,"x-replay":process.env.REPLAY_KEY!},body:body?JSON.stringify(body):undefined});
 if(!r.ok)throw Error(path+" "+r.status);
 return r.json() as Promise<any>;
}
for(const through of ["07:30","08:00","08:01","08:15","08:30"]){
 if(through>limit||log.phases.some((p:any)=>p.through===through))continue;
 if(!log.pending){
 const {id}=await api("/replay",{mode:"day",provider,through,copies:1,batch:log.batch});
 log.pending=id;write();
 }
 let state,report;
 for(let n=0;n<180;n++){
 await new Promise(r=>setTimeout(r,1400));
 state=await api("/inbox?stream="+stream);
 report=state.runs.find((r:any)=>r.id===log.pending)?.report;
 if(report)break;
 }
 assert(report,"Queue not finished at "+through);
 const bills=state.drafts.filter((x:any)=>x.notify).sort((a:any,b:any)=>a.body.at.localeCompare(b.body.at));
 const brief=state.drafts.find((x:any)=>x.task==="brief");
 assert(brief && !brief.notify && brief.body.balance===210000 && brief.body.payroll===120000 && brief.body.invoice===84000 && /fuel receipt/.test(brief.body.open));
 assert.equal(bills.length,through==="07:30"?0:through==="08:30"?2:1);
 assert.equal(new Set(bills.map((x:any)=>x.task)).size,bills.length?1:0);
 assert.equal(state.drafts.length,bills.length+1);
 if(bills.length){
 const b=bills[0].body;
 assert.equal(b.status,"pending");assert.equal(b.approvedRun,"2027-03-05");
 assert.deepEqual(b.options.map((o:any)=>o.id).sort(),trial==="corrected"?[2]:[1,2]);
 assert(b.options.every((o:any)=>o.after===12600000&&o.cutoff==="15:00"));
 }
 if(through==="08:01"){assert.equal(report.routine,49);assert.deepEqual(report.foreign,[{value:735,currency:"AED"}]);}
 if(through==="08:30"){
 const b=bills[1].body;
 assert(b.reviewApprovedRun&&b.withdrawal.reason&&b.withdrawal.after===6600000&&b.options.length===1);
 const o=b.options[0];assert(o.id===3&&o.conditional&&o.before===12500000&&o.after===4100000&&o.due==="2027-03-08");
 }
 if(process.env.CAPTURE==="1"&&["07:30","08:15","08:30"].includes(through))
 execFileSync("python",["scripts/browser.py",stream,through],{stdio:"inherit"});
 log.phases.push({through,id:log.pending,report,notifications:bills.length});
 log.drafts=state.drafts;delete log.pending;write();console.log(provider,trial,through,"passed");
}
