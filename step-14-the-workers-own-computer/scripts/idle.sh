#!/bin/bash
set -eu
seconds=$(node -p "require('./src/computer/sunrise.json').idle/1000")
id=$(docker run -d --network none --read-only --user node --cap-drop ALL --memory 256m --cpus .25 node:24-alpine sleep "$seconds")
trap 'docker rm -f "$id" >/dev/null' EXIT
test "$(docker wait "$id")" = 0
docker inspect --format '{"platform":"Docker isolated rehearsal","start":"{{.State.StartedAt}}","end":"{{.State.FinishedAt}}","running":{{.State.Running}},"network":"{{.HostConfig.NetworkMode}}","billedCloudflareUSD":0}' "$id" > verification/idle.json
