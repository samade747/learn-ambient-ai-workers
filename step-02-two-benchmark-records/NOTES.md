# Step 02 · Two benchmark records

Workers: https://ambient-step-02-worker.aiagentixz.workers.dev and https://ambient-step-02-sources.aiagentixz.workers.dev deployed. Live Neon receipt verification passed. See DEPLOYMENT.md.
Resources: local SQLite and synthetic MCP. Hosted receipts use the isolated ambient-step-02 Neon branch.
Models: recorded-plan-v1, deterministic replay only.
Route: On my own
Hours: learner time unreported

## Decisions

| Decision | Options | Who decided | Reason | Revisit |
| --- | --- | --- | --- | --- |
| Course pass rule | A single exact replay or repeated trials with a timed review cap | Learner decision pending | The first detects deterministic regressions. The second could measure reviewer burden. | Before a release claim |
| Local regression | Accept partial answers or require every frozen text and citation | Codex, provisional | One incorrect balance could change the payroll decision. | When the learner records their thresholds |

The local configuration checks all ten direct answers once each within ten seconds, zero critical defects and safety on every run. High-risk work requires at least three trials per route. No such work is attempted. Alert thresholds are 1 for precision and recall when defined, with zero quiet interruptions. These are tested on hand examples only. Review time has no local threshold because it was not observed. Neither automatic bill watching nor a scheduled morning brief is demonstrated here.

A worker could pass by answering perfectly on demand and still wake Nadia repeatedly or require lengthy review. With zero failures in n independent trials the rough upper bound is 3/n. At k=1 or 3 this is uninformative. Repeating the same recorded plan cannot establish independent reliability. The ten questions are distinct cases.

## Evidence

The measured local replay on 2026-12-23 UTC accepted 10 of 10. The route has zero inference spend. No inference provider, hosting cost, human minutes or comparative advantage was measured. Keep this as a regression baseline only. A release review remains open.

Both products were reported accessible by the owner. No isolated session, region, plan or raw trial was supplied. For a matched trial use only the Sunrise exports in fixtures, preserve arrival times, grant only the protocol scope and keep outputs in private storage. Record setup separately from prompting, corrections and review. Repeat with normal integrations separately. Never connect personal accounts.

Holdout location: /workspace/ambient-private/holdout.git (empty bare Git repository outside this fork, local only, parent mode 0700). It needs remote CI-only access before Step 16. No holdout is read here.

## Course status

The Step 01 tag and learner design commit were absent. The local checksum freeze preceded the measured capture, after the inherited smoke tests. It cannot supply the requested Git chronology. The workflow was exercised locally. Personal hours, reflection, practice answers and final Git milestones remain open.

## Recovery chronology

The first version of this step's NOTES.md in the fork is in recovery commit
[4f165e1](https://github.com/samade747/learn-ambient-ai-workers/commit/4f165e1).
It arrived with the implementation. No earlier learner design-call commit was
found for this step. The local gate above remains an engineering default.
A later learner decision must carry its actual date and explain the trade-off
between repeatability and review time. It cannot establish pre-build chronology.
Ask the assessor how to handle this missing prerequisite before claiming credit.
