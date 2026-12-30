#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
if grep -rEn 'sandbox\.js|\b(apply|lookup)\s*\(' src --exclude=authorize.js --exclude=sandbox.js; then
 echo 'Sandbox calls must pass through authorize' >&2
 exit 1
fi
