import assert from 'node:assert/strict'
import fs from 'node:fs'
const {SUNRISE_KEY:a,CRESCENT_KEY:b,ACCOUNTANT_KEY:c,VIEWER_KEY:v,EVENT_KEY:f}=process.env
const base='https://ambient-step-08-worker.aiagentixz.workers.dev'
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms))
async function api(path,key=a,body,status=200,extra={}){
 const u=new URL(base+path)
 u.searchParams.set('probe',crypto.randomUUID())
 const res=await fetch(u,{method:body?'POST':'GET',redirect:'error',headers:{authorization:'Bearer '+key,'content-type':'application/json',...extra},body:body&&JSON.stringify(body)})
 if(res.status!==status)console.error((await res.clone().text()).slice(0,250))
 assert.equal(res.status,status,path+' HTTP '+res.status)
 if(status!==200&&status!==202)return
 if(res.headers.get("content-type")?.includes("event-stream"))return JSON.parse((await res.text()).split("data: ")[1].trim())
 return res.json()
}
async function rpc(key,method,params={}){
 const res=await api('/mcp',key,{jsonrpc:'2.0',id:1,method,params},200,{accept:'application/json, text/event-stream','mcp-protocol-version':'2025-11-25','mcp-method':method,...(params.name?{'mcp-name':params.name}:{})})
 assert(!res.error,JSON.stringify(res.error))
 return res.result
}
const get=key=>api('/review',key)
if(process.argv[2]==='mcp'){
 for(const key of [a,c,v,b]){
 const tools=(await rpc(key,'tools/list')).tools
 assert.equal(tools.length,key===a||key===b?2:1)
 const info=await rpc(key,'tools/call',{name:'inbox',arguments:{}})
 assert.deepEqual(info.structuredContent,await get(key))
 const uri=tools.find(t=>t.name==='inbox')._meta.ui.resourceUri
 const resource=await rpc(key,'resources/read',{uri})
 assert(resource.contents[0].text.includes('ui/initialize'))
 if(key===c&&process.env.D)(await import("node:fs")).writeFileSync(process.env.D+"/widget.json",JSON.stringify({html:resource.contents[0].text,data:info.structuredContent}))
 console.log(info.structuredContent.role,info.structuredContent.company,'MCP tools + resource verified')
 }
 process.exit()
}
const owner=await get(a),item=owner.items[0]
assert(owner.items.some(i=>i.kind==="brief"))
assert.equal(item.history.length,2)
assert(item.personal&&item.draft)
const revision=s=>({seq:s.seq,task:s.items[0].id,rev:s.items[0].rev})
const update=(s,x)=>api('/review',a,{...revision(s),...x})
const other=await get(b)
assert.deepEqual(other.items,[])
const accountant=await get(c)
assert(!accountant.items[0].personal&&accountant.items[0].draft)
assert(!JSON.stringify(await get(v)).includes('draft'))
for(const k of [v,c])await api('/review',k,{...revision(owner),op:'decline'},403)
await api('/review','unknown',null,401)
await api('/review',b,{...revision(owner),op:'decline'},409)
await api('/review',a,{...revision(owner),op:'edit',tenant:'crescent',text:'bad'},400)
const alert=await api('/whatsapp')
assert.deepEqual(alert,{title:'A decision is waiting in your private inbox',link:base+'/desk'})
console.log('Owner, accountant, viewer, tenant, override, authorization, WhatsApp passed')
if(process.argv[2]!=='mutate')process.exit()
assert.equal(owner.duty,"active")
assert.equal(owner.off.length,0)
assert(!owner.pending)
const text='<img src=x onerror=alert(1)>'
let s=await update(owner,{op:'edit',text})
assert.equal(s.items[0].draft,text)
await api('/review',a,{...revision(owner),op:'decline'},409)
s=await update(s,{op:'edit',text:item.draft})
console.log('Edit, stale rejection and restore passed')
async function event(source){
 const id='test-'+crypto.randomUUID()
 const {id:batch}=await api('/duties/events',f,{events:[{id,source,kind:'invoice',supplier:'metro-lahore',date:'2026-12-28',amount:84000}]},202)
 for(let i=0;i<50;i++){
 await sleep(1500)
 if((await api('/inbox?stream=workers-ai-discovery')).runs.some(r=>r.id===batch))return (await api('/duties')).tasks.some(t=>t.id==='bills:'+id)
 }
 throw Error('Queue did not finish')
}
async function change(op,extra={}){
 const pending=await update(await get(a),{op,...extra})
 assert(pending.pending)
 return update(pending,{op:'confirm',token:pending.pending.token})
}
try{
 assert.equal((await change('pause')).duty,'paused')
 assert.equal(await event('documents'),false)
 assert.equal((await change('resume')).duty,'active')
 assert.equal(await event('documents'),true)
 console.log('Pause, queue suppression, resume and positive control passed')
 await change('narrow',{supplier:'other'})
 assert.equal(await event('documents'),false)
 await change('narrow',{supplier:owner.scope})
 console.log('Narrow and restore passed')
 await update(await get(a),{op:'disconnect',source:'documents'})
 assert.equal(await event('documents'),false)
 const path='/source?tool=documents_read&id=mf-invoice&at='+encodeURIComponent('2027-03-03T08:00:00+05:00')
 const response=await fetch(base+path,{headers:{authorization:'Bearer '+a}})
 assert.equal(response.status,404)
 await update(await get(a),{op:'reconnect',source:'documents'})
 assert.equal((await fetch(base+path,{headers:{authorization:'Bearer '+a}})).status,200)
 console.log('Disconnect, source access revocation and reconnect passed')
}finally{
 const current=await get(a)
 if(current.off.includes('documents'))await update(current,{op:'reconnect',source:'documents'})
 if(current.duty==='paused')await change('resume')
 if(current.scope!==owner.scope)await change('narrow',{supplier:owner.scope})
}
