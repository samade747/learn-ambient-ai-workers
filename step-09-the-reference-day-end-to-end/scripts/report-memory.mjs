import {execFileSync} from "node:child_process";
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
const dir=mkdtempSync(join(tmpdir(),"memory09-"));
try{
 const file=join(dir,"tests.json");
 execFileSync("node_modules/.bin/vitest",["run","tests/memory.test.ts","--reporter=json","--outputFile="+file],{stdio:"inherit"});
 const r=JSON.parse(readFileSync(file,"utf8"));
 const cases=r.testResults.flatMap(t=>t.assertionResults.map(({title,status})=>({title,status})));
 if(cases.length<15||cases.some(c=>c.status!=="passed"))throw Error("Incomplete inbox suite");
 writeFileSync("evals/results/memory09.json",JSON.stringify(cases,null,2)+"\n");
 console.log(cases.length,"memory checks passed");
}finally{rmSync(dir,{recursive:true,force:true})}
