import fs from 'node:fs'
import assert from 'node:assert/strict'
const read=file=>JSON.parse(fs.readFileSync(file))
const logs=read('verification/gateway.json')
const forbidden=read('fixtures/answer-key/reference-day@v1.yaml').draftForbidden
const days=[],seen=new Set()
for(const provider of ['cpu','workers-ai']){
 for(const trial of provider==='cpu'?['1','2','3']:['1','2','3','corrected','recovery']){
  const {phases,drafts}=read('verification/'+provider+'-'+trial+'.json')
  assert.deepEqual(phases.map(p=>p.through),['07:30','08:00','08:01','08:15','08:30'])
  assert.deepEqual(phases.map(p=>p.notifications),[0,1,1,1,2])
  assert.equal(phases[2].report.routine,49)
  assert.deepEqual(phases[2].report.foreign,[{value:735,currency:'AED'}])
  if(trial==='recovery')assert.deepEqual(phases[3].report.resume,{pending:true,cold:true})
  assert.equal(drafts.length,3)
  assert(drafts.some(d=>!d.notify&&d.task==='brief'&&d.body.balance===210000))
  const bills=drafts.filter(d=>d.notify).sort((a,b)=>a.body.at.localeCompare(b.body.at))
  assert.equal(bills.length,2)
  assert.equal(bills[0].task,bills[1].task)
  const [first,last]=bills.map(d=>d.body)
  assert.deepEqual(first.options.map(o=>o.id).sort(),trial==='corrected'?[2]:[1,2])
  assert(first.options.every(o=>o.after===12600000))
  assert(last.withdrawal.reason&&last.withdrawal.after===6600000)
  const [offer]=last.options
  assert(last.options.length===1&&offer.id===3&&offer.before===12500000&&offer.after===4100000&&offer.conditional&&offer.due==='2027-03-08')
  let input=0,output=0,usd=0
  for(const {body:b} of bills){
   assert(b.status==='pending'&&b.reserve===12000000&&b.bill===8400000&&b.approvedRun==='2027-03-05'&&b.sources.length)
   const draft=b.options.find(o=>o.action.startsWith('Draft:')).action.toLowerCase()
   assert(forbidden.every(word=>!draft.includes(word.toLowerCase())))
   assert.equal(b.receipts.length,2)
   for(const r of b.receipts){
    const l=logs.find(x=>x.request===r.id)
    assert(l&&!seen.has(r.id)&&l.status===200&&!l.cached)
    seen.add(r.id)
    assert.equal(l.input,r.input)
    assert.equal(l.output,r.output)
    assert(Math.abs(l.cost-r.cost)<1e-8)
    input+=r.input
    output+=r.output
    usd+=l.cost
   }
  }
  days.push({provider,trial,input,output,usd:+usd.toFixed(8)})
 }
}
assert.equal(seen.size,logs.length)
fs.writeFileSync('benchmarks/day09.json',JSON.stringify({scope:'Gateway inference only, excludes CPU hosting',baselinePassAtThree:{cpu:'3/3','workers-ai':'3/3'},days},null,2)+'\n')
