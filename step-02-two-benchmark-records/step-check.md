# Checker report: step check of step-02-two-benchmark-records

Made by the work-checker skill (scripts/check.py). No AI: the same files always give the same report. Saved unedited; to change it, run the check again.

**Read:** `step-02-two-benchmark-records/README.md` (its Submission checklist); the files in `step-02-two-benchmark-records`; git (tracked files, the design-call commit, tags, changes); `npm run typecheck`, `npm test`, `npm run evals` (recorded answers) and the architecture check

## Exceptions to look into (7)

- [ ] NOTES.md: no `Hours:` line with numbers (layout in docs/notes-template.md)
- [ ] NOTES.md: no https URL naming `ambient-step-02` (the worker and sources Workers you deployed, at the top of NOTES.md)
- [ ] NOTES.md: no row with `Me` in its Who decided column: your design call is yours
- [ ] NOTES.md: the reflection line on what you learned is missing or empty
- [ ] NOTES.md: the reflection line on what was hard and how you got past it is missing or empty
- [ ] NOTES.md: the reflection line on what you will learn next on your own is missing or empty
- [ ] Git and the design call: no commit whose message names the design call (`step-02: design call`): it is committed, AI closed, before Claude challenges it

## What the code checked

**Files and run evidence the step asks for**

| Check | Result |
| --- | --- |
| `NOTES.md` | yes |
| `PROMPTS.md` | yes |
| `scripts/score.ts` | yes |
| `benchmarks/README.md` | yes |
| `evals/floors.yaml` | yes |
| `run.md` | yes |
| `trace.png` | yes |
| `benchmarks/scorecard.md` | yes |

**NOTES.md**

| Check | Result |
| --- | --- |
| A Route line (one route kept) | yes |
| An Hours line with your hours | **no**: no `Hours:` line with numbers (layout in docs/notes-template.md) |
| This step's Worker URLs (ambient-step-02-…) in NOTES.md | **no**: no https URL naming `ambient-step-02` (the worker and sources Workers you deployed, at the top of NOTES.md) |
| A practice record (`Practice: 11 of 14 (...)`) | not checked: no `Practice:` line yet: a reminder, not a failure (the questions aren't graded) |
| A Decisions table | yes |
| The Decisions table has a row marked **Me** | **no**: no row with `Me` in its Who decided column: your design call is yours |
| Reflection: what you learned | **no**: the reflection line on what you learned is missing or empty |
| Reflection: what was hard and how you got past it | **no**: the reflection line on what was hard and how you got past it is missing or empty |
| Reflection: what you will learn next on your own | **no**: the reflection line on what you will learn next on your own is missing or empty |

**Git and the design call**

| Check | Result |
| --- | --- |
| `.dev.vars` (local secrets) is not committed | yes |
| `.env` (local secrets) is not committed | yes |
| `node_modules/` is not committed | yes |
| `.wrangler/` is not committed | yes |
| `.cloudflare/` is not committed | yes |
| `dist/` (build output) is not committed | yes |
| `traces/` (raw traces) is not committed | yes |
| A commit for the design call | **no**: no commit whose message names the design call (`step-02: design call`): it is committed, AI closed, before Claude challenges it |
| Tag step-02-done | not checked: not tagged yet: tag the commit in GitHub Desktop once the step is finished |
| Everything is committed | not checked: 25 changed or new file(s) not committed yet (review them in GitHub Desktop) |

**Secrets**

| Check | Result |
| --- | --- |
| No key, token, password or connection string in the step's files | yes |

**The bootcamp's stack, tenancy and rails (AGENTS.md)**

| Check | Result |
| --- | --- |
| The step has its own package.json | yes |
| The step has a cloudflare.config.ts | yes |
| No wrangler config: Workers are configured in cloudflare.config.ts | yes |
| No wrangler dependency | yes |
| `step-02-two-benchmark-records/cloudflare.config.ts` sets compatibilityDate | yes |
| `step-02-two-benchmark-records/cloudflare.config.ts` has no nodejs_compat flag | yes |
| `step-02-two-benchmark-records/cloudflare.config.ts` names its Worker ambient-step-02-<part> | yes |
| `step-02-two-benchmark-records/sources/cloudflare.config.ts` sets compatibilityDate | yes |
| `step-02-two-benchmark-records/sources/cloudflare.config.ts` has no nodejs_compat flag | yes |
| `step-02-two-benchmark-records/sources/cloudflare.config.ts` names its Worker ambient-step-02-<part> | yes |
| No earlier step's Worker name left in the config | yes |
| Zod 4 | yes |
| A `typecheck` script | yes |
| A `test` script | yes |
| A `deploy` script | yes |
| A `evals` script | yes |
| Only src/models/ talks to a model (rail 2) | yes |
| The model port (src/models/) is in the step | yes |
| No data kept in a Worker's memory between requests (rail 1) | yes |
| A run budget in the code (rail 9) | yes |
| No tool input takes a company or user ID (rail 7) | yes |
| ARCHITECTURE.md is in the step | yes |
| scripts/check-architecture.sh is in the step | yes |
| evals/floors.yaml is in the step | yes |
| Every email address in the fixtures and run evidence is on a reserved domain (example.com, example.org, .test) | yes |

**Exam rules**

| Check | Result |
| --- | --- |
| No mock question copied into a file you wrote | yes |

**Typecheck, tests, evals and architecture (--run)**

| Check | Result |
| --- | --- |
| `step-02-two-benchmark-records`: `npm run typecheck` passes | yes |
| `step-02-two-benchmark-records`: `npm test` passes | yes |
| `step-02-two-benchmark-records`: `test` summary | yes: uncaught exception; exception = workerd/api/actor-state.c++:1269: failed: broken.outputGateBroken; jsg.Error: crash after create / uncaught exception; exception = workerd/api/actor-state.c++:1269: failed: broken.outputGateBroken; jsg.Error: crash after post (npm run crash) / uncaught exception; exception = workerd/api/actor-state.c++:1269: failed: broken.outputGateBroken; jsg.Error: crash after po |
| `step-02-two-benchmark-records`: `npm run evals` passes | yes |
| `step-02-two-benchmark-records`: `evals` summary | yes: Test Files  1 passed (1) / Tests  12 passed | 9 todo (21) / Duration  3.94s (transform 1.15s, setup 0ms, import 2.62s, tests 319ms, environment 0ms) |
| Live model runs | not checked: not run: `npm run evals` reads recorded answers, and the checker never calls a model. Live runs on each provider are yours, inside the budget you approved |
| `step-02-two-benchmark-records/scripts/check-architecture.sh` passes | yes |


Seal (lets `stepcheck` confirm this report is unedited): ab6f4f765965d47e
