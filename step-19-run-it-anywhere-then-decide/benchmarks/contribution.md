# Five test prices · 1 January 2027

Estimates in PKR per accepted shop month. [Inputs](workload.md) and [unrounded projections](models/contribution.json). Prices are hypothetical. Each row assumes all demanded work is served before applying caps, including urgent work. A rejected close yields no revenue.

| Price | Load | Seller contribution | After review | After review % | Break-even runs, seller | Break-even runs, with review |
|---:|---:|---:|---:|---:|---:|---:|
| 499 | 1x | 479.89 | 79.89 | 16.01 | 913 | 41 |
| 499 | 3x | 441.66 | -758.34 | -151.97 | 913 | 41 |
| 499 | 10x | 307.86 | -3692.14 | -739.91 | 913 | 41 |
| 999 | 1x | 979.89 | 579.89 | 58.05 | 1829 | 83 |
| 999 | 3x | 941.66 | -258.34 | -25.86 | 1829 | 83 |
| 999 | 10x | 807.86 | -3192.14 | -319.53 | 1829 | 83 |
| 1500 | 1x | 1480.89 | 1080.89 | 72.06 | 2746 | 125 |
| 1500 | 3x | 1442.66 | 242.66 | 16.18 | 2746 | 125 |
| 1500 | 10x | 1308.86 | -2691.14 | -179.41 | 2746 | 125 |
| 3500 | 1x | 3480.89 | 3080.89 | 88.03 | 6409 | 292 |
| 3500 | 3x | 3442.66 | 2242.66 | 64.08 | 6409 | 292 |
| 3500 | 10x | 3308.86 | -691.14 | -19.75 | 6409 | 292 |
| 6500 | 1x | 6480.89 | 6080.89 | 93.55 | 11902 | 542 |
| 6500 | 3x | 6442.66 | 5242.66 | 80.66 | 11902 | 542 |
| 6500 | 10x | 6308.86 | 2308.86 | 35.52 | 11902 | 542 |

Seller contribution subtracts model, storage and runtime estimates. The second calculation also subtracts buyer review time as a stress test. Break-even is the largest whole number of runs at the 1x duty mix below or equal to each price, before fixed costs. This is not net profit.
