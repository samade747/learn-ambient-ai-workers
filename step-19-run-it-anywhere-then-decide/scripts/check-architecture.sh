#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
if grep -rEn 'sandbox\.js|\b(apply|lookup)\s*\(' src --exclude=authorize.js --exclude=sandbox.js; then
 echo 'Sandbox calls must pass through authorize' >&2
 exit 1
fi
# Only src/models/ can call model providers.
if grep -rEn 'AI\.run\(|gateway\.ai\.|from .(openai|@anthropic-ai)' src --exclude-dir=models; then exit 1; fi
sha256sum -c frozen.sha256
node scripts/zero.mjs
if grep -rEn 'agents/browser|new Browser\(|browserRun\(|\.BROWSER\b|\.liveView\(' src --exclude=session.ts; then
 echo 'Only the browser session adapter may open Chrome or request Live View.' >&2
 exit 1
fi
if grep -rEn '\.upload\(' src --exclude=flow.js; then exit 1; fi
if grep -rEn 'console\.|\.PASSWORD\b|\.LOGIN\b' src --exclude=session.ts; then exit 1; fi
if grep -rEn 'getSandbox\(|@cloudflare/sandbox|box\.exec\(' src --exclude=machine.ts; then
 echo "Only the isolated machine adapter may start a sandbox or run a job" >&2
 exit 1
fi
sha256sum -c benchmarks/product/inputs.sha256
