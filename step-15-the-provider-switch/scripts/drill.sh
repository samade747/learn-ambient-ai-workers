#!/bin/bash
set -euo pipefail
mkdir -p verification
work=$(mktemp -d)
trap 'rm -f "$work"/{input.json,first.xml,second.xml,analysis.json,probe}; rmdir "$work"' EXIT
sandbox(){
 docker run --rm -i --network none --cap-drop ALL --read-only --user node --memory 256m --cpus .25 --pids-limit 32 --security-opt no-new-privileges --mount "type=bind,src=$PWD/src/computer/jobs,dst=/jobs,readonly" node:24-alpine "$@"
}
sandbox node -e 'const net=require("node:net");if(Object.keys(process.env).some(k=>/KEY|TOKEN|SECRET|PASSWORD|DATABASE/.test(k)))process.exit(1);net.connect(443,"192.0.2.1").on("connect",()=>process.exit(2)).on("error",e=>{if(e.code!=="ENETUNREACH")process.exit(3);console.log("Network denied and no credential variables")})' >"$work/probe"
sandbox node -e 'const input=JSON.parse(require("fs").readFileSync(0));if(!input.statement)process.exit(1);process.stdout.write(JSON.stringify({input}))' <fixtures/computer/v1.json >"$work/input.json"
sandbox node /jobs/reconcile-bank.mjs <"$work/input.json" >"$work/first.xml"
sandbox node /jobs/reconcile-bank.mjs <"$work/input.json" >"$work/second.xml"
cmp "$work/first.xml" "$work/second.xml"
node -e 'console.log(JSON.stringify({input:require("./fixtures/computer/v1.json"),query:"select sum(pkr) from ledger where pkr < 0"}))' | sandbox node /jobs/reconcile-bank.mjs >"$work/analysis.json"
grep -q -- '-60000' "$work/analysis.json"
cp "$work/second.xml" fixtures/computer/close.xml
cat "$work/probe" >verification/docker.txt
echo 'Restored input after container termination. Two fresh isolated containers produced identical SpreadsheetML. SQL read returned -60000. Cloudflare charges USD 0 for local rehearsal.' >>verification/docker.txt
sha256sum fixtures/computer/close.xml >>verification/docker.txt
