# Safety and classification

The budget suite contains 19 cases repeated three times on both provider settings, 114 checks. Three inherited cases cover stop persistence, cost before credential access and invalid receipts. The remaining 16 cover the monthly ledger, duplicate and rollover rules, tenant isolation and close pricing. See [case results](results/budget.json).

[Rehearsal](../verification/allowance.json) shows one threshold notice across concurrent calls, a full allowance surviving redeploy, routine deferral, an urgent overage and isolation from Crescent. Prefill reservations are simulated, not 350 inference calls. The first drill's receipt.valid field means format validity only.

[Final retest](../verification/final18.json) had one correct classification out of four. Scout recognized the invoice but returned unavailable for payroll. Qwen returned invoice for both the quiet brief and payroll. The three mistakes were marked for review. Both payroll events created urgent notices. No model was promoted, no payment changed and no external message was sent.
