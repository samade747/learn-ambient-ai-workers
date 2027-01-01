import { workload } from "./workload.mjs";
import fs from "node:fs";
const base = workload.scenarios[0];
const rates = [499, 999, 1500, 3500, 6500];
const ledger = rates.map((price) => ({
  price,
  breakEvenRuns: Math.floor((price * base.runs) / base.full),
  cashBreakEvenRuns: Math.floor((price * base.runs) / base.seller),
  scenarios: workload.scenarios.map(({ scale, full, seller }) => ({
    scale,
    contribution: price - seller,
    afterReview: price - full,
    margin: (price - full) / price,
  })),
}));
fs.writeFileSync(
  "benchmarks/models/contribution.json",
  JSON.stringify(ledger, null, 2) + "\n",
);
let doc =
  "# Five test prices · 1 January 2027\n\nEstimates in PKR per accepted shop month. [Inputs](workload.md) and [unrounded projections](models/contribution.json). Prices are hypothetical. Each row assumes all demanded work is served before applying caps, including urgent work. A rejected close yields no revenue.\n\n| Price | Load | Seller contribution | After review | After review % | Break-even runs, seller | Break-even runs, with review |\n|---:|---:|---:|---:|---:|---:|---:|\n";
for (const p of ledger)
  for (const s of p.scenarios)
    doc +=
      "| " +
      [
        p.price,
        s.scale + "x",
        s.contribution.toFixed(2),
        s.afterReview.toFixed(2),
        (100 * s.margin).toFixed(2),
        p.cashBreakEvenRuns,
        p.breakEvenRuns,
      ].join(" | ") +
      " |\n";
fs.writeFileSync(
  "benchmarks/contribution.md",
  doc +
    "\nSeller contribution subtracts model, storage and runtime estimates. The second calculation also subtracts buyer review time as a stress test. Break-even is the largest whole number of runs at the 1x duty mix below or equal to each price, before fixed costs. This is not net profit.\n",
);
