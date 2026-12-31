export const closePage=`<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Ledger Desk · Close review</title>
<style>body{background:#f7f5ed;color:#123d36;font:17px/1.6 system-ui;margin:8vh auto;padding:0 5%;max-width:760px}header{display:flex;justify-content:space-between;border-bottom:1px solid #b3c9c2;padding-bottom:22px}h1{font:42px Georgia}section{padding:28px;background:white;border:1px solid #d0ded5;border-radius:14px}input,button,select{padding:12px;margin:4px 0;font:inherit;border:1px solid #9eb3aa;border-radius:6px;max-width:100%}button{background:#14584b;color:white;cursor:pointer}output{display:block;margin-top:18px;background:#fff3de;padding:14px;border-radius:8px}small{color:#536a60}</style>
<header><b>Ledger Desk</b><small>Sunrise Bakery · Simulation</small></header>
<h1>February close</h1><p>Imran’s review inbox · Friday 5 March 2027</p>
<section><form><input required type=password placeholder="Reviewer key" autocomplete=off> <select><option>workers-ai</option><option>cpu</option></select> <button>Review task</button></form>
<output>Sign in to check workbook availability.</output><button id=download hidden>Download verified workbook</button></section>
<p><small>March balances are review context only. The fuel receipt and withdrawal explanation remain open.</small></p>
<script>
const f=document.querySelector('form'),out=document.querySelector('output'),btn=document.querySelector('#download')
f.onsubmit=async e=>{
 e.preventDefault();btn.hidden=true;btn.onclick=null
 const key=f.querySelector('input').value,provider=f.querySelector('select').value
 f.querySelector('input').value=''
 const call=op=>fetch('/close',{method:'POST',headers:{authorization:'Bearer '+key,'content-type':'application/json'},body:JSON.stringify({provider,op})})
 try{const r=await call('review');if(!r.ok)throw Error()
 const x=await r.json();out.textContent=(x.item||x.status)+(x.meter?' · '+x.meter.starts+' machine starts':'')
 if(x.status==='review'){btn.hidden=false;btn.onclick=async()=>{const r=await call('download');if(!r.ok){out.textContent='Workbook unavailable';return}const a=document.createElement('a');a.download='close.xml';a.href=URL.createObjectURL(await r.blob());a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}}
 }catch{out.textContent='Check your reviewer access.'}
}
</script></html>`
