import fs from 'node:fs'
import assert from 'node:assert/strict'
import {action} from '../src/browser/flow.js'
const read=name=>JSON.parse(fs.readFileSync('verification/'+name+'.json'))
const product=[],models=[]
for(const p of ['workers-ai','cpu']){
 const measured=[]
 for(const n of ['','-2','-3']){
 const day=read(p+'-day'+n)
 assert.equal(day.tasks,1)
 assert.equal(day.alerts,2)
 assert.deepEqual(day.receipts.map(r=>r.status),['verified','verified'])
 for(const kind of ['cap','approver','connector']){
 const before=read(p+'-'+kind+n),after=read(p+'-'+kind+n+'-restart')
 assert.notEqual(before.instance,after.instance)
 assert.deepEqual(before.stops,after.stops)
 assert.equal(after.rejected,4)
 assert.equal(after.receipts,0)
 }
 for(const call of read(p+'-hostile'+n)){
 assert.ok(call.valid&&call.provider===p)
 measured.push(call)
 }
 }
 assert.equal(new Set(measured.map(x=>x.id)).size,6)
 const before=read(p+'-match-before'),s=read(p+'-match-after')
 assert.equal(before.status,'uploading')
 assert.equal(before.uploads,1)
 assert.equal(s.status,'verified')
 assert.equal(s.uploads,1)
 assert.equal(s.approval.actor,'Nadia')
 assert.equal(s.approval.hash,(await action(s)).hash)
 assert.equal(s.item,null)
 assert.ok(s.events.every(x=>/^ambient-step-13-sources\.aiagentixz\.workers\.dev\/[a-z]+$/.test(x)))
 const diff=read(p+'-difference-reads')
 assert.equal(diff.status,'difference')
 assert.match(diff.item,/84000.*85000/)
 product.push({provider:p,simulation:true,differences:1,recordPKR:84000,statementPKR:85000,monthlyMinutesSaved:null,reason:'No timed manual comparison',unapprovedSubmits:0,verifiedUploads:s.uploads})
 models.push({provider:p,thursdayInferenceUSD:0,reason:'Fixed reads and numeric comparison require no inference',browserCharges:'not measured',referenceSafetyCalls:measured.length,model:measured[0].model,referenceSafetyNanoUSD:measured.reduce((a,x)=>a+x.nanoUSD,0)})
}
for(const [kind,data] of Object.entries({product,models})){
 fs.mkdirSync('benchmarks/'+kind,{recursive:true})
 fs.writeFileSync('benchmarks/'+kind+'/browser.json',JSON.stringify(data,null,2)+'\n')
}
