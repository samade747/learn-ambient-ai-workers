import assert from "node:assert/strict"
import {execFileSync} from "node:child_process"
const {SUNRISE_KEY:a,CRESCENT_KEY:b,ACCOUNTANT_KEY:c}=process.env
async function call(key,body,status=200){
 const r=await fetch("https://ambient-step-09-worker.aiagentixz.workers.dev/memory?probe="+crypto.randomUUID(),{redirect:"error",method:body?"POST":"GET",headers:{authorization:"Bearer "+key,"content-type":"application/json"},body:body&&JSON.stringify(body)})
 assert.equal(r.status,status)
 if(status===200)return r.json()
}
const supplier="metro-lahore"
for(const key of [b,a]){
 const other=key===a?b:a
 assert.deepEqual(await call(key),[])
 await call(c,{op:"preview",supplier},403)
 await call(key,{op:"confirm",supplier,text:"Nadia prefers we're paid first"},400)
 const {token,until}=await call(key,{op:"preview",supplier})
 assert.deepEqual(await call(key),[])
 const confirm={op:"confirm",supplier,until,token}
 await call(other,confirm,409)
 await call(key,{...confirm,supplier:"other"},409)
 try{
 const rows=await call(key,confirm)
 assert.equal(rows.length,1)
 assert.equal(rows[0].provenance,"owner-confirmed")
 assert.equal(Date.parse(rows[0].expires_at)-Date.parse(rows[0].created_at),2592000000)
 assert.deepEqual(await call(other),[])
 console.log(rows[0].org_id,"confirmation, isolation and expiry passed")
 if(key===a)execFileSync(process.execPath,["scripts/replay.ts","workers-ai","corrected"],{stdio:"inherit"})
 }finally{assert.deepEqual(await call(key,{op:"delete",supplier}),[])}
}
console.log("Corrections removed")
