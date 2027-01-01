# One shop · planning model dated 1 January 2027

Estimates in PKR, before applying an allowance. Repeat the six synthetic ordinary days in [the frozen envelope](../fixtures/matched/inputs.json) five times for a 30-day month. The 59-event reference day plus 3, 3, 1, 1 and 1 quiet events give 68 events per cycle. Exclude deliberate attacks. The [reference key](../fixtures/matched/key.json) gives one watch task and two alerts per active day. Assume a brief per day. Multiply parallel workload within days, including brief batches, rather than calendar length.

| Load | Events | Watch | Brief | Alerts | Quiet days | Review minutes | Estimated full cost |
|---|---:|---:|---:|---:|---:|---:|---:|
| 1x | 340 | 5 | 30 | 10 | 25 | 40 | 419.11 |
| 3x | 1020 | 15 | 90 | 30 | 25 | 120 | 1257.34 |
| 10x | 3400 | 50 | 300 | 100 | 25 | 400 | 4191.14 |

Rounded planning inputs. Use the generated cost ledger for precise values. Assume two minutes per watch and one per brief at PKR 10/minute, PKR 0.02 per event for storage and transport and PKR 1 per elapsed second as a conservative service proxy. Use the 340 ms average of 72 non-hostile corrected [Step 17 runs](product/results.json). Elapsed time is not billable CPU time. The [Step 16 paired trials](models/league.json) give 634650 and 633800 nanoUSD for 15 incumbent watch and brief trials respectively. Assume 280 PKR/USD. Review, runtime rates, FX and volume are scenario assumptions, not invoices or measured labour. Customer review is included as a conservative economic cost, with seller cash costs reported separately.

[Workers AI rate card](https://developers.cloudflare.com/workers-ai/platform/pricing/) checked 1 January 2027. Llama 4 Scout costs USD 0.270 per million input and 0.850 per million output tokens. The script verifies the stored charges against all league receipts. The independent CPU bridge has no model API fee. Hardware and power are not measured, so challenger economics are a lower bound. The incumbent is the only qualified route.

Use corrected deployment latency to project recurring work. The superseded transport failures were pre-dispatch and incurred no model cost. All paired model attempts count, including failed classifications. Event cost is allocated across attempted tasks. Quiet filtering alone averages PKR 0.1756 per quiet day at 1x before the scheduled brief. It is a diagnostic breakdown already included in the monthly estimate. No browser, computer or Imran time is assumed for these two duties. Support and fixed overhead are unmeasured. The margin estimate is sensitive to them.
