# Cost per accepted task · estimated PKR · 1 January 2027

Inputs and exclusions are in [workload](workload.md). [Unrounded ledger](models/workload.json). Failure and retry tokens stay in the numerator. Review is charged per attempt including rejected work.

| Load | Duty | Route | Attempts | Accepted estimate | Minutes | Inference | Runtime and storage | Total per accepted |
|---|---|---|---:|---:|---:|---:|---:|---:|
| 1x | watch | incumbent | 5 | 5.00 | 10 | 0.0592 | 2.67 | 20.55 |
| 1x | watch | challenger | 5 | 1.67 | 10 | 0.0215 | 2.67 | 61.62 |
| 1x | brief | incumbent | 30 | 30.00 | 30 | 0.3549 | 16.03 | 10.55 |
| 1x | brief | challenger | 30 | 10.00 | 30 | 0.1288 | 16.03 | 31.62 |
| 3x | watch | incumbent | 15 | 15.00 | 30 | 0.1777 | 8.01 | 20.55 |
| 3x | watch | challenger | 15 | 5.00 | 30 | 0.0644 | 8.01 | 61.62 |
| 3x | brief | incumbent | 90 | 90.00 | 90 | 1.0648 | 48.08 | 10.55 |
| 3x | brief | challenger | 90 | 30.00 | 90 | 0.3864 | 48.08 | 31.62 |
| 10x | watch | incumbent | 50 | 50.00 | 100 | 0.5923 | 26.71 | 20.55 |
| 10x | watch | challenger | 50 | 16.67 | 100 | 0.2147 | 26.71 | 61.62 |
| 10x | brief | incumbent | 300 | 300.00 | 300 | 3.5493 | 160.28 | 10.55 |
| 10x | brief | challenger | 300 | 100.00 | 300 | 1.2880 | 160.28 | 31.62 |

Only Scout is qualified for both stages. The Qwen to Scout challenger remains diagnostic. The successful delivery rate is projected from the Step 16 league. This small sample is a scenario, not a forecast of customer acceptance. Both attempts and successes scale linearly, so average unit costs stay constant.
