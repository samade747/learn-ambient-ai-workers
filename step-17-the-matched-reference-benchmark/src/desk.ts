export const desk = `<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Ledger Desk · Interruption test</title>
<style>body{background:#f6f5ef;color:#183d35;font:16px/1.5 system-ui;margin:6vh auto;max-width:860px;padding:0 5%}header{display:flex;justify-content:space-between;border-bottom:1px solid #c7d5ce;padding-bottom:16px}h1{font:normal clamp(32px,5vw,48px) Georgia}button,input,select{border:1px solid #b1c6bc;border-radius:9px;padding:12px;font:inherit;max-width:95%}button{background:#175544;color:white;cursor:pointer}article{padding:20px;margin:14px 0;background:white;border-radius:16px;border:1px solid #d2dbd2}h2{margin:0;color:#82441b}small{color:#45675e}</style>
<header><b>Ledger Desk</b><small>STEP 17 · SANDBOX</small></header><h1>Did the stop survive?</h1>
<form><input type=password placeholder="Access key" autocomplete=off required> <select id=provider><option>workers-ai</option><option>cpu</option></select> <select id=trial><option>cap</option><option>connector</option><option>approver</option><option>hostile</option><option>day</option></select> <button>View record</button></form>
<main>Read-only · Karachi reference day</main>
<script>
const f=document.querySelector('form'),m=document.querySelector('main')
function show(tag,text){const n=document.createElement(tag);n.textContent=text;m.append(n)}
f.onsubmit=async e=>{
e.preventDefault()
const key=f.querySelector('input').value;f.querySelector('input').value='';m.replaceChildren()
try{
const r=await fetch('/state?trial='+f.querySelector('#trial').value+'&provider='+f.querySelector('#provider').value,{headers:{authorization:'Bearer '+key},redirect:'error'})
if(!r.ok)throw Error()
const s=await r.json(),stop=s.stops[0]
show('p',s.p.actor+' · '+s.provider+' · '+s.scenario)
show('h2',stop?'Stopped · '+stop.reason:'Activity')
if(stop)show('article',stop.phase+' · Duty suspended. Restarts and duplicate events cannot clear this stop.')
show('article',s.tasks.length+' tasks · '+s.alerts.length+' alerts · '+s.approvals.length+' approvals · '+s.receipts.length+' actions')
show('article',s.quarantine.length+' held items · '+s.warnings.length+(s.warnings.length===1?' owner notice':' owner notices'))
show('small',s.seen.join(' → '))
}catch{show('p','Check the access key and try again.')}}
</script></html>`;
