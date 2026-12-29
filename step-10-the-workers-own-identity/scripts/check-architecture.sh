#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
if grep -rEn '(_KEY|_TOKEN|DATABASE_URL|console\.|process\.env|env\[)' src --exclude=services.js ||
 grep -rEn 'fetch\(' src --exclude=services.js --exclude=desk.js |grep -v 'async fetch(req, *env)' ; then
 echo 'Direct service access outside adapter' >&2
 exit 1
fi
