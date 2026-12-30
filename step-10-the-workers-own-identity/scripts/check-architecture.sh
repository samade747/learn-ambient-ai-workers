#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
if grep -rEn '(_KEY|_TOKEN|DATABASE_URL|console\.|process\.env|env\[)' src --exclude-dir=models --exclude=services.js ||
 grep -rEn 'fetch\(' src --exclude-dir=models --exclude=services.js --exclude=desk.js |grep -v 'async fetch(req, *env)' ; then
 echo 'Direct service access outside adapter' >&2
 exit 1
fi

# Only src/models/ may contact model providers.
if grep -rEn 'AI\.run\(|gateway\.ai\.|from .(openai|@anthropic-ai)' src --exclude-dir=models; then exit 1; fi
