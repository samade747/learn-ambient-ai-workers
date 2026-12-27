import {neon} from "@neondatabase/serverless";
import {answer, eligible, timeOK} from "./answer.mjs";
const tools=["bank_transactions","mail_search","documents_read","calendar_list"];
function identity(auth,env) {
  if(!env.SUNRISE_KEY || !env.CRESCENT_KEY || env.SUNRISE_KEY===env.CRESCENT_KEY) return;
  if(auth==="Bearer "+env.SUNRISE_KEY) return "sunrise";
  if(auth==="Bearer "+env.CRESCENT_KEY) return "crescent";
}
export async function handle(req,env,persist) {
  const url=new URL(req.url), auth=req.headers.get("Authorization");
  const fail=status=>new Response(null,{status});
  if(!["/ask","/source"].includes(url.pathname)) return fail(404);
  const tenant=identity(auth,env);
  if(!tenant) return fail(401);
  const start=Date.now(),signal=AbortSignal.timeout(10000);
  const read=async(tool,ids,at)=>{
    const rpc=await env.SOURCES.fetch("https://sources.internal/mcp",{
      method:"POST",signal,redirect:"error",
      headers:{Authorization:auth,"Content-Type":"application/json",Accept:"application/json, text/event-stream",
        "MCP-Protocol-Version":"2026-07-28","Mcp-Method":"tools/call","Mcp-Name":tool},
      body:JSON.stringify({jsonrpc:"2.0",id:crypto.randomUUID(),method:"tools/call",
        params:{name:tool,arguments:{ids,at},_meta:{"io.modelcontextprotocol/protocolVersion":"2026-07-28","io.modelcontextprotocol/clientCapabilities":{}}}})
    });
    if(!rpc.ok) throw Error("Read denied");
    const rows=(await rpc.json()).result.structuredContent.items;
    if(rows.some(r=>!eligible(r,tool,ids,at))) throw Error("Invalid source");
    return rows;
  };
  const json=value=>Response.json(value,{headers:{"Cache-Control":"private, no-store"}});
  try{
    if(url.pathname==="/source"){
      if(req.method!=="GET") return fail(405);
      const {tool,id,at}=Object.fromEntries(url.searchParams);
      if(!tools.includes(tool)||!timeOK(at)||!/^[a-z0-9-]{1,80}$/.test(id||"")) return fail(400);
      const [row]=await read(tool,[id],at);
      return row?json(row):fail(404);
    }
    if(req.method!=="POST") return fail(405);
    const data=await req.json().catch(()=>null);
    if(!data||Object.keys(data).sort().join()!=="at,question"||!timeOK(data.at)||
       typeof data.question!=="string"||data.question.length>300) return fail(400);
    if(!env.DATABASE_URL) return fail(503);
    const result=await answer({...data,tenant,read});
    signal.throwIfAborted();
    const runId=crypto.randomUUID();
    await persist(env.DATABASE_URL,[tenant,runId,data.at,result.model,result.citations.length],signal);
    signal.throwIfAborted();
    return json({...result,runId,status:"answered",elapsedMs:Date.now()-start,budget:{turns:1,seconds:10,capUsd:0.01}});
  }catch{return fail(503)}
}
export default {fetch(req,env){
  return handle(req,env,(url,args,signal)=>neon(url,{fetchOptions:{signal}}).query(
    "INSERT INTO ambient_step02_answers(tenant,run_id,scenario_time,model,citation_count) VALUES ($1,$2,$3,$4,$5)",args));
}};
