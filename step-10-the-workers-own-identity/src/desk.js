export const desk = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Ledger Desk · Worker activity</title>
<style>body{font:16px/1.55 system-ui;color:#163932;background:#f5f6f1;margin:6vh auto;padding:0 6%;max-width:850px}header{border-bottom:1px solid #c3d1ca;display:flex;justify-content:space-between;padding-bottom:1rem}small{color:#52655e}h1{font:normal clamp(2rem,6vw,3.4rem) Georgia;margin:.8em 0 .3em}button,input{padding:.9rem 1.1rem;border-radius:.6rem;border:1px solid #a9bcb5;font:inherit;max-width:90%}button{background:#155847;color:white;cursor:pointer}article{background:white;border:1px solid #d7dfdb;border-radius:.8rem;padding:1.1rem;margin:1rem 0;overflow-wrap:anywhere}article[data-kind=stop]{background:#fff0cd}p{white-space:pre-line;margin:.4rem 0}b{font-weight:600}</style>
<header><b>Ledger Desk</b><small>STEP 10 · SANDBOX</small></header>
<h1>What did you do today?</h1>
<form><input type=password autocomplete=off required placeholder="Owner access key" aria-label="Owner access key"> <button>Show activity</button></form>
<p id="summary" role=status>Private activity · Karachi time · No external email</p><main></main>
<script>
const form=document.querySelector('form'), main=document.querySelector('main'),summary=document.querySelector('#summary')
form.onsubmit=async e=>{
e.preventDefault()
const key=form.querySelector('input').value
form.reset()
main.replaceChildren()
summary.textContent='Checking records…'
try{
const res=await fetch('/today',{headers:{authorization:'Bearer '+key},cache:'no-store',redirect:'error'})
if(!res.ok)throw Error()
const {principal:p,activity,previous}=await res.json(); const rows=activity.length?activity:previous
summary.textContent=p.company+' · '+p.address+' · Accountable to '+p.owner+' · '+rows.length+(activity.length?' records today':' earlier records · none today')
for(const r of rows.reverse()){
 const card=document.createElement('article')
 card.dataset.kind=r.kind
 function add(tag,value){const el=document.createElement(tag);el.textContent=value;card.append(el)}
 add('small',new Date(r.at).toLocaleTimeString('en-GB',{timeZone:'Asia/Karachi'})+' PKT · '+r.actor+' · '+r.task+' · Revision '+r.revision)
 add('p',r.kind==='stop'?'Paused for '+r.notify+' · '+r.reason+' limit reached':r.mail?r.mail.body:r.kind==='reserved'?'Unsettled reservation · cost unconfirmed':r.kind)
 add('small','Task total including holds $'+(r.taskCost/1e9).toFixed(8))
 main.append(card)
}
}catch{summary.textContent='Could not open records. Check your access key and try again.'}
}
</script></html>`;
