import {answer} from "../src/answer.mjs";
import {reader} from "../fixtures/replay.mjs";
import {readFileSync,mkdirSync,writeFileSync} from "node:fs";
const cases=JSON.parse(readFileSync("evals/cases/reference-day/level0.json","utf8"));
const runs=[];
for(const {question,at} of cases){
 const start=performance.now();
 const result=await answer({tenant:"sunrise",question,at,read:reader("sunrise")});
 runs.push({question,...result,elapsedMs:performance.now()-start});
}
mkdirSync("benchmarks/raw",{recursive:true});
writeFileSync("benchmarks/raw/latest.json",JSON.stringify({date:new Date().toISOString().slice(0,10),runs},null,2));
