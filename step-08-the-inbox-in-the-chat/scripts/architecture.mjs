import fs from "node:fs";
import ts from "typescript";
import assert from "node:assert/strict";
const vendor =
  /^(?:@earendil-works\/pi-ai|@anthropic-ai\/sdk|@google\/(?:genai|generative-ai)|openai|@openai\/agents|@ai-sdk|ai|workers-ai-provider|groq-sdk|@mistralai\/mistralai)(?:\/|$)/;
const host =
  /https?:\/\/(?:api\.(?:openai|anthropic|groq|mistral|deepseek|together)\.(?:com|ai|xyz)|gateway\.ai\.cloudflare\.com|generativelanguage\.googleapis\.com|openrouter\.ai)/;
function bad(file, code) {
  const tree = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true);
  const errors = [];
  function visit(n) {
    const call = ts.isCallExpression(n) ? n.expression.getText(tree) : "";
    const dep =
      ts.isImportDeclaration(n) || ts.isExportDeclaration(n)
        ? n.moduleSpecifier
        : ["import", "require"].includes(call)
          ? n.arguments[0]
          : null;
    if (dep && ts.isStringLiteralLike(dep)) {
      const name = dep.text;
      if (!file.startsWith("src/models/") && vendor.test(name))
        errors.push(name);
      if (
        file.startsWith("src/") &&
        /(?:reference-day|quiet-days|crescent-sweets|answer-key|sources\/data|evals\/cases)/.test(
          name,
        )
      )
        errors.push(name);
    }
    if (
      !file.startsWith("src/models/") &&
      ((ts.isStringLiteralLike(n) && host.test(n.text)) ||
        /(^|\.)AI\.run$/.test(call))
    )
      errors.push("direct provider");
    ts.forEachChild(n, visit);
  }
  visit(tree);
  return errors;
}
for (const q of ["'", '"']) {
  const id = q + "openai" + q;
  for (const code of [
    "import x from " + id,
    "import " + id,
    "import(" + id + ")",
    "require(" + id + ")",
  ])
    assert.ok(bad("src/probe.ts", code).length, code);
}
for (const dir of ["src", "sources", "tests", "scripts"]) {
  for (const name of fs.readdirSync(dir, { recursive: true })) {
    const file = dir + "/" + name;
    if (name.split("/").some(part => ["node_modules", ".cloudflare", ".wrangler"].includes(part))) continue;
    if (!/\.[cm]?[jt]sx?$/.test(file)) continue;
    const errors = bad(file, fs.readFileSync(file, "utf8"));
    if (errors.length) {
      console.error(file, errors);
      process.exitCode = 1;
    }
  }
}
if (!process.exitCode)
  console.log("Model boundary passed, including 8 negative import probes.");
for(const name of fs.readdirSync("src",{recursive:true}).filter(x=>x.endsWith(".ts"))){
 const code=fs.readFileSync("src/"+name,"utf8")
 if(!name.startsWith("records/"))assert.doesNotMatch(code,/\b(?:insert into|update|delete from)\s+(tasks|task_revisions|event_keys|drafts)\b/i)
 if(!name.startsWith("duties/"))assert.doesNotMatch(code,/\b(?:insert into|update|delete from)\s+duties\b/i)
 if(name.startsWith("money/"))assert.doesNotMatch(code,/\bfetch\(|from ["'].*(?:models|db|records|neondatabase)/)
}
for(const path of fs.readdirSync('src',{recursive:true})){
 if(path.endsWith('.ts')&&path!=='triggers/dedupe.ts')
 assert.doesNotMatch(fs.readFileSync('src/'+path,'utf8'),/\b(?:from|join)\s+(?:intake\.)?event_keys\b/i)
}
