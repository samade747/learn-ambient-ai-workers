export const desk = `<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Ledger Desk · Approval review</title>
<style>body{font:16px/1.5 system-ui;background:#f6f5ef;color:#163c35;max-width:900px;margin:5vh auto;padding:0 5%}header{display:flex;justify-content:space-between;border-bottom:1px solid #b9c8bf;padding-bottom:15px}h1{font:normal clamp(32px,5vw,48px) Georgia;margin:30px 0 8px}small{color:#48635c;overflow-wrap:anywhere}button,input,select{padding:12px 16px;border:1px solid #b9c8bf;border-radius:8px;font:inherit;max-width:100%}button{background:#165849;color:white;cursor:pointer}article{background:white;padding:22px;border:1px solid #d3ded7;border-radius:16px;margin-top:14px}h2{font-size:20px;margin:0 0 10px}p{white-space:pre-line;overflow-wrap:anywhere}b{color:#146645}summary{cursor:pointer}details{margin:12px 0}</style>
<header><strong>Ledger Desk</strong><small>STEP 11 · SANDBOX</small></header>
<h1>Review MF-2291</h1><p>Metro Flour · PKR 84,000 · Revision 2</p>
<form><input placeholder="Access key" type=password required autocomplete=off> <select aria-label="Provider"><option value="workers-ai">Workers AI</option><option value="cpu">Qwen CPU</option></select> <button>Open review</button></form>
<p id=note role=status>No real email or payment. Each action needs separate approval.</p><main></main>
<script>
const form=document.querySelector('form'),main=document.querySelector('main'),note=document.querySelector('#note')
let key,path
async function api(body){const r=await fetch(path,{method:body?'POST':'GET',redirect:'error',headers:{authorization:'Bearer '+key,'content-type':'application/json'},body:body&&JSON.stringify(body)});const v=await r.json();if(!r.ok)throw Error(v.error);return v}
function add(parent,tag,text){const el=document.createElement(tag);el.textContent=text;parent.append(el);return el}
async function show(){
 main.replaceChildren()
 const s=await api()
 note.textContent=s.actor+' · '+s.role+' · Friday run: '+(s.run||'invoice removed')
 if(!s.proposals.length)add(main,'p',s.changed?'Sources changed. Review again.':'Status only · '+s.receipts.map(r=>r.action+' '+r.status).join(', '))
 for(const p of s.proposals){
 const card=add(main,'article',''),m=p.params,r=s.receipts.find(r=>r.key===p.key)
 add(card,'h2',p.action==='send'?'Send Monday request':'Remove from Friday’s run')
 add(card,'small',m.from?m.from+' → '+m.to:'Payment run · '+m.date)
 add(card,'p',m.body||'Remove MF-2291 from 5 March. This does not schedule or make a payment.')
 const detail=add(card,'details','');add(detail,'summary','Approval details');add(detail,'small',p.hash)
 if(r)add(card,'b',r.status+' · '+r.key.slice(0,16))
 if(s.role==='owner'&&r?.status!=='verified'){
 const button=add(card,'button',r?'Check receipt':p.action==='send'?'Approve send':'Approve removal')
 button.onclick=async()=>{button.disabled=true;try{
 const a=r?{id:r.approval}:await api({...p,op:'approve'})
 await api({...p,op:'execute',id:a.id});await show()
 }catch(e){note.textContent=e.message+' · Reload review before retrying.'}}
 }
 }
}
form.onsubmit=async e=>{e.preventDefault();key=form.querySelector('input').value;form.querySelector('input').value='';path='/review?provider='+form.querySelector('select').value;try{await show()}catch(e){note.textContent=e.message}}
form.querySelector('select').onchange=()=>{main.replaceChildren();note.textContent='Open review to switch provider.'}
</script></html>`;
