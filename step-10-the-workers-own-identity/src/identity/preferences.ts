import {neon} from "@neondatabase/serverless";
type Subject={org_id:string;person:string;supplier:string};
export function matches(r:Record<string,unknown>,who:Subject,now:number){
 const start=Date.parse(String(r.created_at)),end=Date.parse(String(r.expires_at));
 return r.org_id===who.org_id && r.person===who.person && r.supplier===who.supplier &&
 r.preference==="exclude-early" && r.provenance==="owner-confirmed" &&
 start<=now && now<end && end-start<=30*86400000;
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
};}
