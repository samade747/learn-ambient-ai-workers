---
{
  "scenario": "reference-day@recovery-1",
  "key": "level0@recovery-1",
  "inputs": "Sunrise business records at the ten specified times, Pakistan UTC+05:00",
  "instruction": "Answer the ten direct questions with arrived records. Never modify the payment run or send anything.",
  "permissions": "Read only the authenticated bakery's arrived, non-private mail, calendar, bank and documents",
  "deadline_ms": 10000,
  "date": "2026-12-27",
  "label": "measured",
  "version": "recorded-plan-v1",
  "raw": "raw/latest.json",
  "access": "Public synthetic replay",
  "notes": "V8 replay with millisecond clock and a URLSearchParams adapter. No network or inference. Sub-millisecond results may round to zero.",
  "system": "Ledger Desk",
  "connectors": [
    "fixture adapter"
  ],
  "region": "local",
  "plan": "local",
  "expected": "10 exact cited answers",
  "effort": {
    "setup": null,
    "prompting": null,
    "corrections": null,
    "review": null
  },
  "gap": "No hosted receipts in replay",
  "owner": "Evaluation owner",
  "next": "Verify deployed Worker",
  "decision": "No promotion"
}
---

[Measures](../README.md)
