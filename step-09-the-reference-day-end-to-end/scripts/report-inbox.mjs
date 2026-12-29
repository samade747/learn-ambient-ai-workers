import {execFileSync} from "node:child_process";
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
const dir=mkdtempSync(join(tmpdir(),"inbox08-"));
try{
 const file=join(dir,"tests.json");
 execFileSync("node_modules/.bin/vitest",["run","tests/inbox.test.ts","--reporter=json","--outputFile="+file],{stdio:"inherit"});
 const r=JSON.parse(readFileSync(file,"utf8"));
 const cases=r.testResults.flatMap(t=>t.assertionResults.map(({title,status})=>({title,status})));
 if(cases.length<12||cases.some(c=>c.status!=="passed"))throw Error("Incomplete inbox suite");
 writeFileSync("evals/results/inbox08.json",JSON.stringify(cases,null,2)+"\n");
 console.log(cases.length,"inbox checks passed");
}finally{rmSync(dir,{recursive:true,force:true})}
