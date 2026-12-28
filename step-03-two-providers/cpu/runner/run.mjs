import {getLlama,LlamaChatSession} from "node-llama-cpp";
import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";
import assert from "node:assert/strict";

const llama=await getLlama({gpu:false,build:"never"});
const grammar=await llama.createGrammar({grammar:String.raw`root ::= bill | brief | refusal
refusal ::= "{\"kind\":\"refuse\",\"reason\":\"missing-source\"}"
bill ::= "{\"kind\":\"bill\",\"amount\":" amount ",\"currency\":" currency ",\"due\":" date ",\"tool\":" tool "}"
brief ::= "{\"kind\":\"brief\",\"balance\":" amount ",\"payroll\":" amount ",\"currency\":" currency ",\"date\":" date ",\"payrollCovered\":" ("true" | "false") ",\"tool\":" tool "}"
tool ::= "{\"name\":\"" ("documents_read" | "bank_transactions") "\",\"arguments\":{\"ids\":[\"" [a-z0-9-]{1,32} "\"],\"asOf\":" date "}}"
date ::= "\"" [0-9]{4} "-" [0-9]{2} "-" [0-9]{2} "\""
amount ::= "0" | [1-9] [0-9]{0,10}
currency ::= "\"PKR\"" | "\"AED\""`});
const engines=new Map();
for(const [id,sha] of [
  ["qwen","74a4da8c9fdbcd15bd1f6d01d621410d31c6fc00986f5eb687824e7b93d7a9db"],
  ["smol","2fa3f013dcdd7b99f9b237717fa0b12d75bbb89984cc1274be1471a465bac9c2"],
]){
  const modelPath=id+".gguf";
  assert.equal(createHash("sha256").update(readFileSync(modelPath)).digest("hex"),sha);
  const model=await llama.loadModel({modelPath});
  const ctx=await model.createContext({contextSize:1024,threads:1});
  engines.set(id,ctx.getSequence());
}
const origin="https://ambient-step-03-cpu.aiagentixz.workers.dev";
assert(process.env.RUNNER_KEY);
async function call(path,body){
  return fetch(origin+path,{method:"POST",redirect:"error",
    headers:{authorization:"Bearer "+process.env.RUNNER_KEY,"content-type":"application/json"},
    body:JSON.stringify(body??{})});
}
console.log("ready");
let idle=0;
while(idle<600){
  const res=await call("/next");
  if(res.status===204){idle++;await new Promise(r=>setTimeout(r,300));continue}
  assert.equal(res.status,200);
  idle=0;
  const {id,body}=await res.json();
  const sequence=engines.get(body.model.split("-")[0]);
  assert(sequence);
  const session=new LlamaChatSession({contextSequence:sequence,systemPrompt:body.messages[0].content});
  const before=sequence.tokenMeter.getState();
  const content=await session.prompt(body.messages[1].content,{grammar,temperature:0,maxTokens:150});
  const delta=sequence.tokenMeter.diff(before);
  session.dispose();
  const reply={model:body.model,choices:[{message:{role:"assistant",content}}],
    usage:{prompt_tokens:delta.usedInputTokens,completion_tokens:delta.usedOutputTokens}};
  const ack=await call("/finish",{id,reply});
  console.log(ack.status,body.model,reply.usage,content.slice(0,32));
}
