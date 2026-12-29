import {it,expect,vi} from "vitest";
import {abortAllDurableObjects} from "cloudflare:test";
import {bindings} from "./bindings";
import {consume} from "../src/triggers/consume";
import {sign} from "../src/triggers/envelope";
import {template} from "../src/duties";
import data from "../sources/data.json";

// Test ports use real SQLite-backed Records objects. Every operation obtains a fresh stub.
const query=(sql:string,args:unknown[]=[])=>bindings.RECORDS.getByName("records").query(sql,args);
vi.mock("../src/duties/store",()=>({book:()=>({load:async()=>({data:{current:Object.fromEntries(["bills","brief"].map(id=>[id,{...template(id,"Nadia","owner"),status:"active"}]))}})})}));
vi.mock("../src/memory",async(importOriginal)=>({...await importOriginal<typeof import("../src/memory")>(),memories:()=>({active:async()=>false})}));
vi.mock("../src/models/port",()=>({databaseLog:()=>({}),classify:async()=>({id:"c",bits:"00000000"}),propose:async()=>({id:"p",order:[1,2,3]})}));
vi.mock("../src/records/alerts",()=>({archive:(_url:string,_org:string)=>({
 save:async(stream:string,task:string,rev:number,body:unknown,delivery:string,notify:boolean)=>
 query("INSERT OR IGNORE INTO revisions VALUES($1,$2,$3,$4,$5,$6)",[stream,task,rev,body,delivery,notify])
})}));
vi.mock("../src/triggers/dedupe",async(original)=>({...await original<typeof import("../src/triggers/dedupe")>(),
 intake:(_:string,org:string,stream:string)=>({
 async claim(rows:any[]){
 const fresh=[];
 for(const r of rows)if((await query("INSERT OR IGNORE INTO seen VALUES($1) RETURNING id",[r.id])).length)fresh.push(r);
 return fresh;
 },
 async finish(_token:string,_id:string,_count:number,actions:any[]){
 for(const a of actions)await query("INSERT OR IGNORE INTO actions VALUES($1,$2,$3,$4)",[stream,a.id.slice(stream.length),a.body,a.notify]);
 },async read(){return {events:[]}}
 })}));
it("restarts every object at three boundaries without losing or repeating a decision",async()=>{
 await query("CREATE TABLE seen(id text PRIMARY KEY)");
 await query("CREATE TABLE revisions(stream text,task text,rev integer,body text,delivery text,notify integer,PRIMARY KEY(stream,task,rev))");
 await query("CREATE TABLE actions(stream text,id text,body text,notify integer,PRIMARY KEY(stream,id))");
 async function run(crash:boolean){
 const batch=crypto.randomUUID(),stream="nine-cpu-day-"+batch;
 const secret=crypto.randomUUID();
 for(const time of ["07:30","08:00","08:01","08:15","08:30"]){
 const rows=data[0].items.filter((r:any)=>!r.private && r.at.slice(11,16)<=time);
 const payload=JSON.stringify({id:crypto.randomUUID(),tenant:"sunrise",source:"sunrise",mode:"day",provider:"cpu",batch,rows});
 const packet={payload,signature:await sign(secret,payload)};
 const env={...bindings,REPLAY_KEY:secret,RECORDS:bindings.RECORDS,APPROVAL_WAIT:bindings.APPROVAL_WAIT};
 await consume(env,packet);
 if(crash && ["07:30","08:00","08:15"].includes(time)){
 await abortAllDurableObjects();
 await consume({...env,APPROVAL_WAIT:bindings.APPROVAL_WAIT},packet);
 }
 }
 const resumed=await bindings.APPROVAL_WAIT.getByName("sunrise:"+stream).resume();
 expect(resumed.cold).toBe(crash);
 const revisions=await query("SELECT task,rev,body,delivery,notify FROM revisions WHERE stream=$1 ORDER BY rev",[stream]);
 const actions=await query("SELECT id,body,notify FROM actions WHERE stream=$1 ORDER BY id",[stream]);
 expect(revisions.map(r=>r.rev)).toEqual([1,2]);
 expect(new Set(revisions.map(r=>r.task)).size).toBe(1);
 expect(actions).toHaveLength(3);
 expect(actions.filter(a=>a.notify)).toHaveLength(2);
 return {revisions,actions};
 }
 const baseline=await run(false);
 expect(await run(true)).toEqual(baseline);
},60000);
