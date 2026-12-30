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
