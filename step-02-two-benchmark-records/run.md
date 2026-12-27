# Reproduce the local benchmark

Use Node 24 in this step directory. Run these commands in order.

```sh
npm ci
npm run typecheck
npm test
npm run regression
npm run build
```

The regression command runs the Worker evaluations, captures ten TRACE02 responses into an ignored fresh file, scores the archived and fresh runs and checks the hand examples. The evaluation tests also fetch each citation and reject cross-tenant reads. Use `npm run gate` to re-score archived evidence offline after installation. The archived table retains original timings. The capture command refuses to overwrite an archive from the same day.

[Raw responses](benchmarks/raw/2026-12-23.json) · [Tables](benchmarks/README.md) · [Scorecard](benchmarks/scorecard.md) · [Local failure and recovery](evidence/gate.txt) · [Manual expectations](evidence/hand.md)

At 07:30 the opening PKR 210,000 less PKR 84,000 leaves PKR 126,000. Subtracting payroll of PKR 120,000 gives PKR 6,000 spare. After the repair the balance is PKR 150,000, leaving only PKR 66,000 after the invoice. The same payroll now falls short by PKR 54,000. The rendered trace shows stored responses from this run.

The negative probe changed the first answer by one rupee in a temporary replay. The scorer exited 1 for a critical defect, then exited 0 after restoring the exact bytes. GitHub Actions has not run remotely.
