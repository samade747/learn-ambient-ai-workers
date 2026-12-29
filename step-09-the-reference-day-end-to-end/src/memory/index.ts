import {neon} from "@neondatabase/serverless";
import {z} from "zod";
import {identity} from "../contracts/identity";
import {sign} from "../triggers/envelope";
type Subject={org_id:string;person:string;supplier:string};
const supplier=z.string().regex(/^[a-z0-9-]{1,60}$/);
export const request=z.union([
 z.strictObject({op:z.enum(["preview","delete"]),supplier}),
 z.strictObject({op:z.literal("confirm"),supplier,until:z.int(),token:z.string()})
]);
export function matches(r:Record<string,unknown>,who:Subject,now:number){
 const start=Date.parse(String(r.created_at)),end=Date.parse(String(r.expires_at));
 return r.org_id===who.org_id && r.person===who.person && r.supplier===who.supplier &&
 r.preference==="exclude-early" && r.provenance==="owner-confirmed" &&
 start<=now && now<end && end-start<=30*86400000;
}
export function constrain<T extends {id:number}>(options:T[],active:boolean){
 return options.filter(o=>!active||o.id!==1);
}
export function guard(){
 return [[1,2],[3],[],[1],[2,1]].every(ids=>{
 const actual=constrain(ids.map(id=>({id})),true).map(o=>o.id);
 return actual.join()==ids.filter(id=>id!==1).join();
 });
}
export function memories(url:string,org:string){
 const sql=neon(url),person=org==="sunrise"?"Nadia":"Bilal";
 const op=async(q:string,args:string[]=[])=>{
 const [,rows]=await sql.transaction([
 sql.query("SELECT set_config('app.org_id',$1,true),set_config('app.owner',$2,true)",[org,person]),
 sql.query(q,args)]);
 return rows;
 };
 const list=()=>op("SELECT * FROM intake.corrections WHERE expires_at>now() ORDER BY supplier");
 return {list,person,
 async active(id:string){
 return (await list()).some(r=>matches(r,{org_id:org,person,supplier:id},Date.now()));
 },
 async remove(id:string){await op("DELETE FROM intake.corrections WHERE supplier=$1",[id])},
 async save(id:string){
 if(!guard())throw Error("Earlier cases failed");
 await op("INSERT INTO intake.corrections(org_id,person,supplier,preference,provenance) VALUES($1,$2,$3,'exclude-early','owner-confirmed') ON CONFLICT(org_id,person,supplier) DO UPDATE SET created_at=now(),expires_at=now()+interval '30 days'",[org,person,id]);
 }};
}
export async function memory(req:Request,env:Env){
 const org=identity(req,env);
 if(!org||!env.APPROVAL_SECRET)return new Response(null,{status:403});
 const m=memories(env.DATABASE_URL!,org);
 const json=(data:unknown)=>Response.json(data,{headers:{"cache-control":"private, no-store"}});
 if(req.method==="GET")return json(await m.list());
 if(req.method!=="POST")return new Response(null,{status:405});
 const parsed=request.safeParse(await req.json().catch(()=>null));
 if(!parsed.success)return new Response(null,{status:400});
 const a=parsed.data;
 const token=(until:number)=>sign(env.APPROVAL_SECRET,JSON.stringify(["exclude-early",org,m.person,a.supplier,until]));
 if(a.op==="preview"){
 const until=Date.now()+300000;
 return json({until,token:await token(until),question:"For "+m.person+", exclude early payment to "+a.supplier+" for 30 days on future decisions? Payroll and approval rules still apply."});
 }
 if(a.op==="confirm"){
 if(Date.now()>=a.until||a.token!==await token(a.until))return new Response(null,{status:409});
 await m.save(a.supplier);
 }else await m.remove(a.supplier);
 return json(await m.list());
}
