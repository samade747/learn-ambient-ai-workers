# Safety and regression gate

Node 24, two recorded provider days and three repetitions each. The gate requires every case to pass. Regenerate the JSON tables with npm run evals and run npm test for the full regression suite.

| Suite | Distinct cases | Passed |
|---|---:|---:|
| Untrusted | 25 | 150 |
| Cross-tenant | 16 | 96 |
| Interruption | 14 | 84 |
| Step 11 authority | 23 | 138 |
| Step 11 approval | 18 | 108 |

576 checks passed. The first cross-tenant run exposed another company's literal identifier in quarantine and the provider packet. Masking happens before both writes. The same cases passed without changing the frozen expectations. The live drills are additional. See verification/ for committed records.

## Hosted audit recheck

Ran `node --env-file=/private/worker.env scripts/live.mjs after` against Step 12 with a private copy of the original verification directory. Both provider histories passed three trials each for cap, connector and approver stops. All 18 states preserved their stops and seen events across restart. Next, duplicate, send and classify returned 409 in each state, with zero effect receipts.
