import assert from 'node:assert/strict'
import fs from 'node:fs'
const batch=process.argv[2]
assert.match(batch,/^[a-z0-9-]{1,48}$/)
const call=async op=>fetch('https://ambient-step-18-worker.aiagentixz.workers.dev/duty',{method:'POST',headers:{authorization:'Bearer '+process.env.SUNRISE_KEY,'content-type':'application/json'},body:JSON.stringify({batch,op,mode:'otp'})})
const t=Date.now()
const r=await call('start')
assert.equal(r.status,200)
const s=await r.json()
assert.equal(s.status,'waiting')
assert.ok(s.until>=t+595000&&s.until<=Date.now()+605000)
assert.equal((await call('view')).status,403)
assert.equal((await call('handback')).status,403)
assert.equal((await call('upload')).status,403)
assert.ok(!s.approval&&!s.uploads)
fs.writeFileSync('verification/challenge.json',JSON.stringify({batch,simulation:true,status:s.status,item:s.item,until:s.until,ownerView:403,ownerHandback:403,unapprovedUpload:403},null,2)+'\n')
