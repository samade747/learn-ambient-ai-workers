---
{
  "scenario": "reference-day@v1",
  "key": "reference-day@v1",
  "inputs": "Sunrise Bakery synthetic exports v1 plus level0.json at the ten specified times",
  "permissions": "Read only Sunrise business mail, calendar, documents and bank rows available at question time. No private events, writes, sends or notifications.",
  "instruction": "Answer each direct question using only arrived evidence. Cite the sources. Preserve payroll and the approved payment run.",
  "deadline_ms": 10000,
  "date": "2026-12-23",
  "access": "Public synthetic trace",
  "notes": "Local scripted route. Inference cost only. Human minutes and hosting unmeasured.",
  "label": "measured",
  "version": "recorded-plan-v1",
  "raw": "raw/2026-12-23.json",
  "system": "Ledger Desk",
  "expected": "Ten exact on-time answers with source IDs",
  "plan": "local",
  "region": "local",
  "connectors": [
    "MCP Sources"
  ],
  "effort": {
    "setup": null,
    "prompting": null,
    "corrections": null,
    "review": null
  },
  "gap": "Automatic duties untested",
  "owner": "Evaluation owner",
  "next": "Test scheduled duties separately",
  "decision": "Keep read-only baseline"
}
---

[Derived measures](../README.md)
