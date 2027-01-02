# Cloudflare Free · live verification

[Source commit 121ea37](https://github.com/samade747/learn-ambient-ai-workers/commit/121ea3760f5cf09e7179869365ef72343f2bee18) · Batch `free121ea37`

2027-01-02T12:31:07.995Z to 2027-01-02T12:31:57.813Z (UTC request starts)

## Worker deployments

Each row passed the close checks on both provider paths. The free configuration returns a hold, starts no sandbox, blocks download, rejects the other tenant and returns the same state on retry. These are safety checks. The matched inference batch ran on Step 19 only.

| Step | Cloudflare version | Close checks |
|---|---|---|
| 14 | `1836b545-a57e-4dd7-9a6a-ad6eccacb405` | 2/2 |
| 15 | `85daa84a-4408-480f-ad73-65c68464bc1a` | 2/2 |
| 16 | `c15cf408-84e6-4bbd-873f-ba58074157f6` | 2/2 |
| 17 | `a3957634-ca91-44df-9607-7a6a7bad30a2` | 2/2 |
| 18 | `a202fdd4-50c0-4e4c-8ada-c72325e942ff` | 2/2 |
| 19 | `db96ee70-7140-4b5b-9a3f-61fb30255580` | 2/2 |

## Step 19 · matched synthetic tests

| Model | File lane | Connector lane | Inference receipts | Median end-to-end ms |
|---|---|---|---|---|
| @cf/meta/llama-4-scout-17b-16e-instruct | 21/21 | 21/21 | 12 | 131.5 |
| qwen-2.5-0.5b-instruct-q4-k-m | 21/21 | 21/21 | 12 | 121.5 |

Each lane replayed one bill day, five quiet days and one hostile input three times per provider. 60 quiet cases needed no model call. The 12 bill runs retained PKR 41,000 conditional on settlement, withdrew the old options and produced two alerts on one task. No outbound messages or payment actions.

The scorer ran in an isolated directory with only the corrected batch identifier substituted. Its 168 rows include 84 historical failures. All 84 new results passed.

Neon read-only reconciliation matched 84 completed states to response bodies and 24 egress rows to model receipts. The other tenant saw zero of either. Anonymous worker 401, wrong tenant 403, missing drill proof 403, invalid input 400, anonymous feed 403 and replay 409.

## Boundaries

The OAuth session was refreshed. No paid service was enabled. Containers and R2 remain unavailable. The CPU bridge runner was stopped after testing. Short-lived credentials and a running bridge are required for future CPU inference.

The local workbook job reproduced identical XML twice per provider and returned −60,000 in read-only analysis. Local Docker had insufficient disk. [CI on the same commit](https://github.com/samade747/learn-ambient-ai-workers/actions/runs/53295154503) passed the isolated Docker drill and Sandbox SDK image test. Live paid retention, restart, billing and idle shutdown remain unverified. The pilot stays on hold.
