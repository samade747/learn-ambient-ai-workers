// Synthetic account only. Never follow the authorization redirect to a third party.
import assert from "node:assert/strict"
import {randomBytes,createHash} from "node:crypto"
const origin="https://ambient-step-09-worker.aiagentixz.workers.dev",resource=origin+"/mcp"
const redirect_uri="https://chatgpt.com/connector_platform_oauth_redirect"
const headers={accept:"application/json, text/event-stream","content-type":"application/json"}
const message=(method,params={})=>JSON.stringify({method,params,id:1,jsonrpc:"2.0"})
async function check(path,options={},status=200){
 const r=await fetch(new URL(path,origin),{...options,redirect:"manual"})
 if(r.status!==status){
 console.error(path.split("?")[0],r.status,r.headers.get('content-type'))
 if(r.headers.get('content-type')?.includes('json')){const e=await r.json();console.log(e.error?.code||e.error,e.error_description?.slice(0,130))}
 throw Error("Unexpected response")
 }
 return r
}
const challenge=await check("/mcp",{method:"POST",headers,body:message("tools/list")},401)
assert(challenge.headers.get("www-authenticate")?.includes("resource_metadata"))
const meta=await (await check("/.well-known/oauth-protected-resource/mcp")).json()
assert.equal(meta.resource,resource)
const auth=await (await check("/.well-known/oauth-authorization-server")).json()
assert.equal(auth.token_endpoint,origin+"/token")
console.log("Protected resource and OAuth discovery passed")
const register=url=>({method:"POST",headers,body:JSON.stringify({client_name:"Ledger Desk smoke test",redirect_uris:[url],token_endpoint_auth_method:"none",grant_types:["authorization_code"],response_types:["code"]})})
await check("/register",register("https://example.org/redirect"),400)
const {client_id}=await (await check("/register",register(redirect_uri),201)).json()
const verifier=randomBytes(48).toString("base64url")
const params=new URLSearchParams({redirect_uri,client_id,scope:"inbox",resource,response_type:"code",state:crypto.randomUUID(),code_challenge_method:"S256",code_challenge:createHash('sha256').update(verifier).digest("base64url")})
const page=await check("/authorize?"+params)
const handle=(await page.text()).match(/name="handle" value="([^"]+)"/)?.[1]
assert(handle)
const cookie=page.headers.getSetCookie().map(c=>c.split(";")[0]).join("; ")
const consent=key=>({method:"POST",headers:{cookie,origin},body:new URLSearchParams({handle,key,decision:"allow"})})
await check("/authorize",consent("invalid"),403)
assert(process.env.SUNRISE_KEY)
const result=await check("/authorize",consent(process.env.SUNRISE_KEY),302)
const dest=new URL(result.headers.get("location"))
assert.equal(dest.searchParams.get("state"),params.get("state"))
const code=dest.searchParams.get("code")
assert(code)
const {access_token}=await (await check("/token",{method:"POST",body:new URLSearchParams({client_id,code,redirect_uri,resource,grant_type:"authorization_code",code_verifier:verifier})})).json()
assert(access_token)
const response=await check("/mcp",{method:"POST",headers:{...headers,authorization:"Bearer "+access_token,"mcp-protocol-version":"2025-11-25"},body:message("tools/call",{name:"inbox",arguments:{}})})
const data=JSON.parse((await response.text()).replace(/^.*?data: /s,"")).result.structuredContent
assert(data.role==="owner" && data.items.length>=2)
console.log("Callback restriction, consent, PKCE exchange and private inbox passed")
