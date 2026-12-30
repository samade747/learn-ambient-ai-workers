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
