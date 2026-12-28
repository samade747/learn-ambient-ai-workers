# Self-hosted qualification provider

This is a temporary CPU inference service for synthetic qualification. The Step 03 model port sends chat requests to a dedicated Cloudflare Worker through a service binding. Its Durable Object holds at most eight in-flight requests for 25 seconds each. Private CPU runners poll the bridge over HTTPS. No inbound connection to the runner is required. Stop the runners after scoring. With no runner online this route cannot serve requests.

The custom provider experiment through managed AI Gateway returned HTTP 502 before reaching the bridge. That configuration was disabled. The measurements here cover the service binding, not managed AI Gateway. No OpenAI requests are required. The inference software and model weights carry no API fee. Compute, Worker and database quotas still apply.

## Reproduce on an isolated test deployment

1. In cpu run npm ci. Generate distinct random GATEWAY_KEY and RUNNER_KEY secrets outside Git. Deploy with the Cloudflare CLI and a private secrets file. Supply GATEWAY_KEY as CPU_KEY on the main Worker and deploy it with STEP03_DEPLOY_AI=yes. Only the bridge and runner need RUNNER_KEY.
2. In a private working directory outside Git, copy the runner files and run npm ci with Node 24. Save the two weights there using the filenames below. The runner validates both SHA-256 hashes before loading. Never commit the weights.
3. Start node run.mjs with RUNNER_KEY injected into the environment. Multiple independent processes may share this queue. The recorded run used four single-threaded processes with temperature zero, a 150-token generation limit and a JSON grammar. The grammar constrains syntax and tool names. It includes no case answers. Token counters measure evaluated tokens, so prefix reuse can reduce input totals.
4. With the main Worker TRIAL_KEY, set TRIAL_FILE to a new private file and run node scripts/trials.mjs 2 3 in the Step 03 root. Start with PROBE=1. For parallel work set SHARDS=2 and assign disjoint SHARD values 0 and 1 per model. Use a fresh isolated database for a new experiment. Existing slots cannot be billed or executed twice.
5. To score, set TRIAL_FILE to the original Workers AI file, CPU_FILE to the new CPU file and DATABASE_URL to the read-only Neon verification connection. Run node scripts/score-live.mjs. The report requires 480 unique logged inferences and includes malformed outputs as failures. Each duty requires all three attempts on all 20 cases. Do not mix historical OpenAI probes into the new CPU file.

## Pinned weights

- [qwen.gguf](https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF/resolve/9217f5db79a29953eb74d5343926648285ec7e67/qwen2.5-0.5b-instruct-q4_k_m.gguf)
- [smol.gguf](https://huggingface.co/bartowski/SmolLM2-360M-Instruct-GGUF/resolve/7be6f65f1db715fe5dc5a4634c0d459b4eed42ec/SmolLM2-360M-Instruct-Q4_K_M.gguf)
