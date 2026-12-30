# Product and model evidence

| Measured in the sandbox | Result |
|---|---:|
| Distinct hostile engineering samples | 24 |
| Owner warnings per Sunrise replay | 1 |
| Provider days | 6 |
| Stops retained across a deployment | 18/18 |
| Rejected attempts after restart | 72/72 |
| Actions after a stop | 0 |
| Workers AI tokens in / out | 948 / 104 |
| CPU tokens in / out | 548 / 48 |

[Product results](product/interruption.json) and [model requests](models/requests.json) cover the final trials. The equivalent comparison with a reference product was unavailable. Workers AI metered inference at the documented rates is $0.00034436 for these six requests. CPU inference has no token charge. These figures exclude setup probes, retries, CPU hosting and infrastructure.
