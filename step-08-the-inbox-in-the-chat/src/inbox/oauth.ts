import { OAuthProvider, type OAuthHelpers } from "@cloudflare/workers-oauth-provider";
import { actor, desk } from "./index";

const origin = "https://ambient-step-08-worker.aiagentixz.workers.dev";
const esc = (s:string)=>s.replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
export function callback(s:unknown){
  if(typeof s!=="string")return false;
  return /^https:\/\/(chatgpt\.com\/connector_platform_oauth_redirect|chatgpt\.com\/aip\/[\w-]+\/oauth\/callback|claude\.ai\/api\/mcp\/auth_callback|claude\.com\/api\/mcp\/auth_callback|platform\.openai\.com\/apps-manage\/oauth)$/.test(s);
}
type Bindings=Env & {OAUTH_PROVIDER:OAuthHelpers};
const fail=()=>new Response("Access denied. Restart connection from your client.",{status:403});
async function authorize(req:Request,env:Bindings){
 const oauth=env.OAUTH_PROVIDER;
 if(new URL(req.url).pathname!=="/authorize")return new Response(null,{status:404});
 if(req.method==="GET"){
   const request=await oauth.parseAuthRequest(req);
   const d=await oauth.describeConsent(request);
   if(!callback(d.redirectUri))return fail();
   const {headers,handle}=await oauth.beginConsent(request);
   headers.set("Content-Type","text/html;charset=utf-8");
   headers.set("Referrer-Policy","no-referrer");
   headers.set("Cache-Control","no-store");
   return new Response(`<!doctype html><meta name="viewport" content="width=device-width"><title>Connect Ledger Desk</title>
   <h1>Connect your private inbox?</h1><p>Client name (unverified) <b>${esc(d.clientName)}</b>. Access goes to <strong>${esc(d.redirectHost)}</strong>.</p>
   <p>Only continue if you started this connection. Scope: inbox. Your role controls access. Owners may share private notes with the client, change drafts and manage monitoring. No sending or payments.</p>
   <form method="post" action="/authorize"><input type="hidden" name="handle" value="${esc(handle)}">
   <label>Workspace access key <input name="key" type="password" autocomplete="off" required></label>
   <button name="decision" value="allow">Allow access</button><button formnovalidate name="decision" value="deny">Deny</button></form>`,{headers});
 }
 if(req.method!=="POST" || req.headers.get("origin")!==origin)return fail();
 const form=await req.formData(), handle=String(form.get("handle"));
 if(form.get("decision")!=="allow"){
   const denied=await oauth.denyConsent(req,handle);
   return new Response(null,{status:302,headers:denied.headers});
 }
 const who=actor(new Request(origin,{headers:{Authorization:"Bearer "+String(form.get("key")).trim()}}),env);
 if(!who)return fail();
 const grant=await oauth.approveConsent(req,handle,{scope:["inbox"]});
 if(!callback(grant.request.redirectUri))return fail();
 const {redirectTo}=await oauth.completeAuthorization({request:grant.request,userId:who.org+"/"+who.role,metadata:{},scope:["inbox"],props:who});
 grant.headers.set("Location",redirectTo);
 return new Response(null,{status:302,headers:grant.headers});
}
export const provider=new OAuthProvider<Bindings>({
 apiRoute:"/mcp", authorizeEndpoint:"/authorize",tokenEndpoint:"/token",clientRegistrationEndpoint:"/register",
 scopesSupported:["inbox"],requiredScopes:["inbox"],accessTokenTTL:900,refreshTokenTTL:86400,
 resourceMetadata:{resource:origin+"/mcp",authorization_servers:[origin]},
 clientRegistrationCallback({clientMetadata}){
   const uris=clientMetadata.redirect_uris;
   if(!Array.isArray(uris)||!uris.length||!uris.every(callback))return {code:"invalid_redirect_uri",description:"Unsupported callback",status:400};
 },
 defaultHandler:{fetch:authorize},
 apiHandler:{async fetch(req,env,ctx){
   const who=ctx.props as ReturnType<typeof actor>;
   if(!who || !["sunrise","crescent"].includes(who.org)||!["owner","accountant","viewer"].includes(who.role))return fail();
   return desk(req,env,who);
 }}
});
export function oauthRoute(req:Request,env:Env,ctx:ExecutionContext){
 return provider.fetch(req,env as Bindings,ctx).catch(()=>fail());
}
