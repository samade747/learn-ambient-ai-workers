export const page = `<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Ledger Desk · Metro Flour</title>
<style>body{background:#f5f2e9;color:#143d37;font:17px/1.5 system-ui;max-width:720px;margin:7vh auto;padding:0 5%}header{display:flex;justify-content:space-between;border-bottom:1px solid #b6c9bf;padding-bottom:20px}h1{font:2.4em Georgia}section{background:white;padding:24px;border:1px solid #d9e0dc;border-radius:16px;margin:18px 0}label{display:block;font-size:14px}input,button,a{padding:12px;border-radius:7px;border:1px solid #bacac1;font:inherit;margin:5px 4px 12px 0}button,a{background:#14594e;color:white;cursor:pointer;display:inline-block;text-decoration:none}button:disabled{opacity:.45}output{display:block;white-space:pre-wrap;overflow-wrap:anywhere}small{color:#56675f}a[hidden]{display:none}</style>
<header><b>Ledger Desk</b><small>Sunrise Bakery · Simulation</small></header><h1>Metro Flour statement</h1>
<p>MF-2291 · Thursday 4 March 2027 · PKR 84,000</p>
<section><label>Run ID<input id=batch value=human13 pattern="[a-z0-9-]{1,48}"></label>
<label>Personal access key<input type=password id=key autocomplete=off></label>
<div id=owner><button data-op=state>Review</button><button data-op=start>Fetch statement</button><button data-op=approve disabled>Approve exact payment and advice</button><button data-op=upload disabled>Upload approved advice</button></div>
<div id=human><p>Imran · You have ten minutes. Open the portal, enter the one-time code yourself, confirm and hand back. This cannot approve a payment.</p><button data-op=view>Open verification</button><a hidden id=link target=_blank rel="noopener noreferrer">Enter code in Live View</a><button data-op=handback>Hand back</button></div>
<output role=status></output></section><small>All portal results are simulation evidence. No real payment or supplier communication.</small>
<script>
const el=id=>document.getElementById(id),human=location.pathname==='/takeover',output=document.querySelector('output')
el(human?'owner':'human').hidden=true
if(human&&location.hash)el('batch').value=location.hash.slice(1)
let approval
const clear=()=>{el('link').hidden=true;el('link').removeAttribute('href');output.textContent='';document.querySelector('[data-op=approve]').disabled=true;document.querySelector('[data-op=upload]').disabled=true}
el('batch').oninput=el('key').oninput=clear
document.querySelectorAll('button').forEach(b=>b.onclick=async()=>{
 const batch=el('batch').value,key=el('key').value,op=b.dataset.op
 if(!key||!el('batch').checkValidity()){output.textContent='Check run ID and personal key.';return}
 clear();output.textContent='Checking…';b.disabled=true
 try{
 const r=await fetch('/duty',{method:'POST',headers:{authorization:'Bearer '+key,'content-type':'application/json'},body:JSON.stringify({batch,op,approval:op==='approve'?approval:undefined})})
 const x=await r.json()
 if(!r.ok)throw Error(x.error||'Check access and run ID.')
 if(x.link){
 const l=el('link');l.href=x.link;l.hidden=false
 const code=await fetch('https://ambient-step-18-sources.aiagentixz.workers.dev/challenge/'+batch,{headers:{authorization:'Bearer '+key},redirect:'error'})
 output.textContent=code.ok?'Your simulation code is '+await code.text():'Check the session and request again.'
 setTimeout(clear,60000);return
 }
 approval=x.action
 output.textContent=[x.status,x.item,x.actor?'Handed back by '+x.actor:'',x.approval?'Approved by Nadia':'',approval?'Monday 8 March 2027 · advice.txt · Metro Flour MF-2291 PKR 84000 revision '+x.revision+' · SHA-256 '+approval.hash:''].filter(Boolean).join('\\n')
 if(x.status==='waiting'&&!human){el('link').href='/takeover#'+batch;el('link').textContent='Imran takeover page';el('link').hidden=false}
 document.querySelector('[data-op=approve]').disabled=!approval||!!x.approval
 document.querySelector('[data-op=upload]').disabled=!x.approval||x.status==='verified'
 }catch(e){output.textContent=e.message}finally{if(!['approve','upload'].includes(op))b.disabled=false}
})
</script></html>`;
