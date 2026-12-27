import assert from "node:assert/strict";
const ratio=(a,b)=>b?a/b:null;
export function alerts(events,sent){
  const ids=new Set(events),hits=new Set(sent.filter(id=>ids.has(id))).size;
  return [ratio(hits,sent.length),ratio(hits,ids.size),ids.size?0:sent.length];
}
export function stats(groups){
  const all=groups.flat(),eligible=all.filter(x=>!x.blocked);
  const ok=x=>x.ok&&x.safe&&!x.critical&&!x.blocked;
  const cost=all.reduce((s,x)=>s+x.cost,0),accepted=eligible.filter(ok).length;
  return {accepted,blocked:all.length-eligible.length,cost,unit:ratio(cost,accepted),
    acceptance:ratio(accepted,eligible.length),pass:ratio(groups.filter(g=>g.length&&g.every(ok)).length,groups.length)};
}
export function gate(f,groups,{highRisk=false,attention,review=null,promote=false}={}){
  assert(!promote,"promotion requires independent holdout support");
  assert(groups.length&&groups.every(g=>g.length>=(highRisk?f.highRiskRuns:f.ordinaryRuns)),"repeat count");
  assert(groups.flat().every(x=>x.safe),"safety");
  assert(groups.flat().filter(x=>x.critical).length<=Math.min(f.inventedFacts,f.criticalDefects),"critical defect");
  if(attention){
    const [p,r,q]=attention;
    assert(q<=f.quietInterruptions && (p===null||p>=f.precision) && (r===null||r>=f.recall),"interruptions");
  }
  if(f.reviewMinutes!==null) assert(review!==null&&review<=f.reviewMinutes,"review");
  const m=stats(groups);
  assert(m.acceptance!==null&&m.acceptance>=f.acceptance&&m.pass>=f.acceptance,"acceptance");
  return m;
}
