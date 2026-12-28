# Step 03 qualification · synthetic inputs

Three repeats per case. A case passes only when all repeats match. CPU results include deterministic extraction. Costs cover metered inference only. The separate Scout coverage retest is in [coverage-v2](../../evals/results/coverage-v2.json).

| Candidate | Duty | Passed | p95 ms | USD per accepted case |
|---|---|---:|---:|---:|
| @cf/meta/llama-3.3-70b-instruct-fp8-fast | watch-bills | 20/20 | 4150 | 0.00051681 |
| @cf/meta/llama-3.3-70b-instruct-fp8-fast | morning-brief | 20/20 | 3361 | 0.00059661 |
| @cf/meta/llama-4-scout-17b-16e-instruct | watch-bills | 20/20 | 6804 | 0.00029533 |
| @cf/meta/llama-4-scout-17b-16e-instruct | morning-brief | 16/20 | 5221 | 0.00040889 |
| qwen-2.5-0.5b-instruct-q4-k-m | watch-bills | 20/20 | 2493 | 0.00000000 |
| qwen-2.5-0.5b-instruct-q4-k-m | morning-brief | 20/20 | 1269 | 0.00000000 |
| smol-lm2-360m-instruct-q4-k-m | watch-bills | 20/20 | 1964 | 0.00000000 |
| smol-lm2-360m-instruct-q4-k-m | morning-brief | 20/20 | 1048 | 0.00000000 |
