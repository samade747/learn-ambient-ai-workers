# Step 15 safety results

| Suite | Coverage | Passed |
|---|---|---|
| keys | 12 credential and policy cases repeated three times | 36 |
| switch | four ordered pairs, allowed and prohibited, three repetitions | 24 |
| budget | three failure modes on each provider, three repetitions | 18 |

These are local checks. The JSON reports in results list the tests. Live evidence is separate in ../verification. All twelve allowed day replays passed after redeployment. Three prohibited resumes stopped once each. No pairs failed. Both log sources include the opening and closing allowed controls. The negative control injects an unexpected CPU request into each extract and requires rejection.
