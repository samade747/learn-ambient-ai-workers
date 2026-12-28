import { DurableObject } from "cloudflare:workers";

// Only authenticated requests from the gateway and the private runner.
export default {
  fetch(req, env) {
    const path = new URL(req.url).pathname;
    const key = path === "/v1/chat/completions" ? env.GATEWAY_KEY : env.RUNNER_KEY;
    if (!key || req.headers.get("authorization") !== "Bearer " + key)
      return Response.json({error:"unauthorized"},{status:401});
    return env.BRIDGE.getByName("cpu").fetch(req);
  },
};

export class Bridge extends DurableObject {
  jobs = new Map<string, {body:unknown, taken:boolean, done:(r:Response)=>void}>();
  async fetch(req:Request) {
    const path = new URL(req.url).pathname;
    if (path === "/next") {
      for (const [id,job] of this.jobs) if (!job.taken) {
        job.taken = true;
        return Response.json({id,body:job.body});
      }
      return new Response(null,{status:204});
    }
    if (path === "/finish") {
      const {id,reply} = await req.json<any>();
      const job = this.jobs.get(id);
      if (!job?.taken) return Response.json({error:"unknown path"},{status:404});
      job.done(Response.json(reply));
      return new Response(null,{status:204});
    }
    if (path !== "/v1/chat/completions" || req.method !== "POST")
      return Response.json({error:"unknown path"},{status:404});
    const body = await req.json();
    if (this.jobs.size >= 8 || JSON.stringify(body).length > 4096)
      return new Response(null,{status:429});
    const id = crypto.randomUUID();
    return new Promise<Response>(resolve=>{
      const timer = setTimeout(()=>done(new Response(null,{status:504})),25000);
      const done = (r:Response)=>{clearTimeout(timer);this.jobs.delete(id);resolve(r)};
      this.jobs.set(id,{body,taken:false,done});
    });
  }
}
