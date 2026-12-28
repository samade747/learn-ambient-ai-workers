#!/bin/sh
# Only src/models/ may import a model SDK or call a provider.
set -eu
cd "$(dirname "$0")/.."
node scripts/architecture.mjs
