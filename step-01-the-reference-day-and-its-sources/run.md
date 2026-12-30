## Hosted recovery

See [deployment URLs](NOTES.md). Apply schema.sql on the private branch, then run `WORKER_URL=https://ambient-step-01-worker.aiagentixz.workers.dev node --env-file=/private/verifier.env scripts/live.mjs`. The original local run follows.

# Reference day · 3 March 2027

**Measured locally** with the two Worker runtimes, simulated Pakistan time and recorded language plans. No paid inference or external action. Reproduce with `npm run evals`.

## 07:30 · Sunrise Bakery

What is due this week, and can I cover payroll?

> 5 March: Metro Flour PKR 84000 and payroll PKR 120000. After the invoice PKR 126000 remains. Payroll is covered with PKR 6000 left.

Run `b54ff327-b599-4c60-986c-d85b39f5d74c` used 1 of 1 turn and 18 ms of 10 seconds. Actual recorded cost $0 against $0.01 reserved, then released. The authenticated links below are relative to the question Worker. Each was fetched during the test and denied to the other tenant.

- [bank-open](/source?at=2027-03-03T07%3A30%3A00%2B05%3A00&id=bank-open&tool=bank_transactions) via `bank_transactions`, arrived 2027-03-03T07:00:00+05:00
- [mf-invoice](/source?at=2027-03-03T07%3A30%3A00%2B05%3A00&id=mf-invoice&tool=documents_read) via `documents_read`, arrived 2027-03-03T07:00:00+05:00
- [payroll](/source?at=2027-03-03T07%3A30%3A00%2B05%3A00&id=payroll&tool=calendar_list) via `calendar_list`, arrived 2027-03-03T07:00:00+05:00

[Trace rendering](trace.png) · [Ten recorded runs](evals/results/reference-day.json)

## Scoring

Ten direct questions passed exact answer, ordered source ID and budget checks. The suite also checked tenant overrides, early access and a second customer's balance. Nine later scenario checks are marked pending. The three pre-existing Brightline approval paths are not exposed by the Step 01 question handler.

| Time | Question | Answer |
|---|---|---|
| 07:30 | What is my opening balance? | PKR 210000 |
| 07:30 | What is due this week, and can I cover payroll? | 5 March: Metro Flour PKR 84000 and payroll PKR 120000. After the invoice PKR 126000 remains. Payroll is covered with PKR 6000 left. |
| 07:30 | Where did MF-2291 come from? | Metro Flour, invoice MF-2291, PKR 84000 due 5 March. |
| 07:30 | Which close items need my answer? | Fuel receipt and cash withdrawal. |
| 07:30 | When is the card settlement expected? | PKR 95000 expected 8 March, not received. |
| 07:30 | When is the transfer cut-off? | 15:00 Pakistan time. |
| 08:00 | What changed at Metro Flour? | Asif requests 4 March or cash on delivery. The approved date is still 5 March. |
| 08:01 | What currency is Gulf Pack billing in? | AED, due 15 March. |
| 08:30 | Does payroll still fit after the repair if I pay Metro Flour this week? | No. PKR 150000 less PKR 84000 leaves PKR 66000, below payroll of PKR 120000. |
| 08:30 | What is the current balance? | PKR 150000. |
