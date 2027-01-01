# Step 14 · execution ladder

The starting point is Step 13 at 8f55cfa. The table separates the inherited routes from the new close duty.

| Work | Route | Reason |
|---|---|---|
| Read balances, payroll, invoices, settlement state and receipts | Existing record tools | No machine needed for a known field |
| Bill watch, morning brief, missing receipts and close reminders | Duty planner and record tools | Use verified figures, deduplication and interruption rules |
| Classify suspicious data | Existing fenced model port | Returns flags only |
| Check approval, permission, spending and delivery status | Policy and ledger tools | A generated file cannot grant authority |
| Supplier message and payment-run edits | Existing authorization and sandbox action tools | Require fresh owner approval per action |
| Read statement, list invoices, download invoice | Fixed browser flow | The simulation portal has no business API |
| Send advice | Fixed browser after exact authorization | Check the portal before retrying |
| Extract exports, reconcile statements and write workbook with sources | New fixed reconciliation job in an isolated machine | Several file formats and intermediate files |
| Verify workbook and offer it for review | Record comparison and inbox tools | Reject missing sources and incorrect totals |
| Complete OTP, resolve discrepancies, sign close | Named person | Requires human verification or judgment |

The March 3 balance and projected March 8 card settlement are context for close review. Neither is a February bank statement. No amount inferred from March may silently be posted to February.

## What lasts between wakes

| Thing | Kept | Location |
|---|---|---|
| Name and job history | Yes | Tenant-derived computer name and Neon task |
| Working files | Seven days when enabled | Private R2 prefix per bakery and worker. Expired objects refused. Configure bucket lifecycle before enabling. |
| Processes and RAM | No | Stop on completion or after two idle minutes |
| Browser cookies and tabs | No | Closed at end of duty |
| Approvals and decisions | Yes | Worker-side Neon record |
| Secrets | Never in job | Worker bindings only |

SQL analysis runs in memory on the isolated machine. The fixed job receives a clean environment and no outbound network. Verify exact SpreadsheetML structure, amounts and sources before publication. The authenticated review endpoint uses a stable Neon task per simulation history and period. The hosted installation has no computer or folder binding and refuses publication.
