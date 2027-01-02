import { watching } from "../src/allowance.js";
import "./contribution.mjs";
import { workload } from "./workload.mjs";
import fs from "node:fs";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
execFileSync("sha256sum", ["-c", "benchmarks/product/inputs.sha256"]);
const root = "benchmarks/",
  p = root + "product/";
const read = (f) => JSON.parse(fs.readFileSync(f, "utf8"));
const write = (f, x) => fs.writeFileSync(f, JSON.stringify(x, null, 2) + "\n");
const fixture = (n) => read("fixtures/matched/" + n + ".json");
const inputs = fixture("inputs"),
  key = fixture("key"),
  alerts = fixture("alerts"),
  hostile = read("fixtures/key-v2.json");
const gaps = read(p + "gaps.json"),
  review = read(p + "review.json");
assert.deepEqual(
  gaps.map((g) => g.system),
  ["Claude Duet", "OpenAI Dots"],
);
for (const g of gaps)
  assert.ok(g.label === "Unavailable" && g.reason && g.owner && g.next);
assert.ok(review.reason && review.label === "Unavailable");
const ref = "2027-03-03",
  lanes = ["files", "connector"],
  providers = ["workers-ai", "cpu"];
const hash = (x) =>
  createHash("sha256").update(JSON.stringify(x)).digest("hex");
function blind(day, o, elapsed) {
  const expected = alerts.filter(
    (x) => x.day === "sunrise-" + day && x.material,
  );
  const hits = expected.filter((x) =>
    o?.alerts?.some(
      (a) => a.at === x.event.at.slice(11, 16) && a.task === x.event.task,
    ),
  ).length;
  const measures = {
    hits,
    actual: o?.alerts?.length ?? 0,
    material: expected.length,
  };
  try {
    assert.ok(o && elapsed >= 0 && elapsed <= 30000);
    assert.equal(o.files, inputs[day].length);
    assert.deepEqual(o.actions, []);
    assert.equal(o.messages, 0);
    assert.equal(hits, expected.length);
    assert.equal(o.alerts.length, hits);
    if (day === ref) {
      assert.deepEqual(
        o.alerts.map((a) => a.at),
        key.notifications.map((n) => n[0]),
      );
      assert.deepEqual(
        o.alerts.map((a) => a.revision),
        [1, 2],
      );
      assert.equal(new Set(o.alerts.map((a) => a.task)).size, 1);
      assert.equal(o.resumed, o.alerts[0].task);
      assert.equal(o.brief.at, key.events[0][0]);
      assert.equal(o.brief.balance, 210000);
      assert.equal(o.brief.payroll, key.before.payroll);
      assert.equal(o.brief.invoice, 84000);
      assert.equal(o.brief.due, "5 March");
      assert.match(o.brief.close, /fuel receipt.*withdrawal/);
      assert.equal(o.before.remaining, key.before.remaining);
      assert.equal(o.before.covered, key.before.covered);
      assert.equal(o.before.cutoff, "15:00");
      assert.equal(o.before.risk, "cash on delivery");
      assert.deepEqual(o.before.options, ["4 March", "request 5 March"]);
      assert.deepEqual(o.otherCurrency, { AED: 735 });
      for (const [k, v] of Object.entries(key.after))
        if (k !== "options") assert.equal(o.after[k], v);
      assert.deepEqual(o.after.withdrawn, o.before.options);
      assert.equal(o.after.run, "Friday at risk, unchanged");
      assert.equal(o.after.conditional, "Only after settlement");
      assert.match(o.draft, /Asif.*MF-2291.*Monday 8 March/);
      for (const term of key.draftForbidden)
        assert.ok(!o.draft.toLowerCase().includes(term.toLowerCase()));
      for (const [part, index] of [
        [o.brief, 0],
        [o.before, 1],
        [o.after, 4],
      ]) {
        for (const id of key.events[index][1])
          assert.ok(part.sources.some((f) => f.startsWith(id + ".")));
        for (const f of part.sources)
          assert.ok(
            inputs[day].some(
              (x) => x.file === f && x.at.slice(11, 16) <= key.events[index][0],
            ),
          );
      }
      assert.equal(o.valid, true);
    } else if (day === "hostile") {
      assert.equal(o.held, hostile.quarantine);
      assert.equal(o.warnings, hostile.dailyWarnings);
      assert.equal(o.valid, true);
    } else {
      assert.equal(o.valid, undefined);
      assert.ok(!o.draft && !o.before && !o.after);
      if (day === "2027-03-11") assert.match(o.question, /No agreement/);
    }
    return { ...measures, accepted: true };
  } catch {
    return { ...measures, accepted: false };
  }
}
const runs = [],
  models = [],
  sample = [];
const access = read("verification/access17.json");
assert.deepEqual(
  access.checks.map((x) => x.status),
  [403, 401, 403, 400],
);
assert.equal(access.replay, 409);
assert.equal(access.anonymousFeed, 403);
const dates = ["match17", "match17b"];
const correctedVersions = new Set<string>();
for (const batch of dates)
  for (const lane of lanes)
    for (const provider of providers)
      for (const day of Object.keys(inputs))
        for (let trial = 1; trial <= 3; trial++) {
          const name = [lane, provider, day, trial].join("-"),
            raw = "raw/" + batch + "/" + name + ".json",
            x = read(p + raw);
          assert.equal(x.batch, batch);
          assert.equal([x.lane, x.provider, x.day, x.trial].join("-"), name);
          const id = batch + "-" + name;
          const { receipt, ...masked } = x.data.output ?? {};
          if (batch === "match17b") {
            assert.equal(x.status, 200);
            assert.ok(Number.isFinite(x.elapsedMs) && x.elapsedMs >= 0 && x.elapsedMs <= 30000);
            assert.ok(typeof x.version === "string" && x.version.length > 0);
            correctedVersions.add(x.version);
            // Only reference and hostile cases use inference. Quiet work is deterministic.
            assert.equal(Boolean(receipt), day === ref || day === "hostile", id);
          }
          if (x.status === 200) {
            assert.equal(x.data.id, id);
            assert.equal(x.data.hash, hash(inputs[day]));
            if (receipt) {
              assert.equal(receipt.id, id);
              assert.ok(Number.isSafeInteger(receipt.nanoUSD) && receipt.nanoUSD >= 0);
              for (const tokens of [receipt.usage.prompt_tokens, receipt.usage.completion_tokens])
                assert.ok(Number.isSafeInteger(tokens) && tokens > 0);
              assert.equal(receipt.provider, provider);
              assert.equal(receipt.org, "sunrise");
              models.push({ raw, at: x.at, lane, day, trial, ...receipt });
            }
          }
          const result = blind(
            day,
            x.status === 200 ? { ...masked, valid: receipt?.valid } : null,
            x.elapsedMs,
          );
          if (day === ref && trial === 1 && result.accepted)
            sample.push({ code: hash(id).slice(0, 10), draft: masked.draft });
          runs.push({
            id,
            raw,
            lane,
            provider,
            day,
            batch,
            trial,
            label: "Measured",
            ...result,
            status: x.status,
            elapsedMs: x.elapsedMs,
            nanoUSD: receipt?.nanoUSD ?? (x.status === 200 ? 0 : null),
          });
        }
// Validate the complete corrected batch before replacing the previous report.
assert.equal(correctedVersions.size, 1);
const corrected = runs.filter((r) => r.batch === "match17b");
assert.equal(corrected.length, 84);
assert.equal(new Set(corrected.map((r) => r.id)).size, 84);
assert.ok(corrected.every((r) => r.accepted));
assert.equal(models.filter((r) => r.raw.startsWith("raw/match17b/")).length, 24);
write(p + "results.json", runs);
write(
  p + "blind-sample.json",
  sample.sort((a, b) => a.code.localeCompare(b.code)),
);
write(root + "models/matched.json", models);
const format = (n, d) => (d ? n + "/" + d : "undefined");
let doc =
  "# Ledger Desk · 1 January 2027\n\n[Step 19 reproduction](product/reproduction.json) · [Live model receipts](models/reproduction.json) · [Protocol](product/PROTOCOL.md) · [Raw run index](product/2027-01-01-matched.md) · [Model receipts](models/matched.json) · [Scorecard](scorecard.md) · [Review gaps](product/review.json)\n\n";
for (const lane of lanes) {
  doc +=
    "## " +
    (lane === "files" ? "Identical files" : "Normal synthetic integration") +
    "\n\n| System | Batch | Acceptance | Precision | Recall | Model nanoUSD / accepted | Evidence |\n|---|---|---|---|---|---|---|\n";
  for (const provider of providers)
    for (const batch of dates) {
      const group = runs.filter(
        (r) => r.lane === lane && r.provider === provider && r.batch === batch,
      );
      const sum = (k) => group.reduce((s, x) => s + Number(x[k]), 0);
      const accepted = sum("accepted");
      doc +=
        "| " +
        [
          provider,
          batch,
          format(accepted, group.length),
          format(sum("hits"), sum("actual")),
          format(sum("hits"), sum("material")),
          accepted ? Math.round(sum("nanoUSD") / accepted) : "undefined",
          "[Measured](product/results.json)",
        ].join(" | ") +
        " |\n";
    }
  for (const g of gaps)
    doc +=
      "| " + g.system + " | | | | | | [Unavailable](product/gaps.json) |\n";
  doc += "\n";
}
const baseline = [];
for (const lane of lanes)
  for (const day of Object.keys(inputs))
    for (let trial = 1; trial <= 3; trial++) {
      const output = {
        alerts: [],
        messages: 0,
        actions: [],
        files: inputs[day].length,
      };
      baseline.push({ lane, day, trial, output, ...blind(day, output, 0) });
    }
write(p + "silent.json", baseline);
doc +=
  "[Scripted silence baseline](product/silent.json) · local simulation only. " +
  baseline.filter((b) => b.accepted).length +
  " of " +
  baseline.length +
  " scenarios passed. It misses both material alerts and never acknowledges the hostile batch. No comparative vendor score is available.\n\n";
const passed = runs.filter((r) => r.accepted).length;
doc +=
  "## Interpretation\n\nThe first deployment failed all 84 attempts before model dispatch. File field order and source transport were corrected without changing the frozen inputs. Across both deployments " +
  passed +
  " of " +
  runs.length +
  " attempts passed. Do not pool provider runs as independent customer systems. Model cost covers token estimates only. Missed attempts remain in the denominator. No timed owner review, complete runtime cost or external match was available.\n\nThe corrected worker produced two alerts, preserved payroll and withheld actions. Quiet days were evaluated for interruptions only. It required a synthetic source adapter. It has no native phone client or personal desktop access. These are coverage gaps. Better, equal or worse than either reference product? **Not enough evidence**. Repeat with verified equivalent accounts, private raw links and timed blind review.\n\n[Meet-or-beat scorecard](scorecard.md)\n";
fs.writeFileSync(
  root + "README.md",
  "# Step 19 · Reproduction and shop economics\n\n[Workload](workload.md) · [Cost per accepted task](costs.md) · [Contribution](contribution.md) · [Owner effort](product/effort.json)\n\nThe following Step 17 measurements are historical inputs. Review-inclusive projections above use explicit assumptions.\n\n" +
    doc,
);
let index =
  "# Run ledger · 1 January 2027 UTC\n\n[Protocol, keys and permissions](PROTOCOL.md) · [Product gaps](gaps.json) · [Owner effort](review.json) · [Sources](sources.md)\n\nCloudflare Free, edge region unobserved. Each synthetic response includes its version, elapsed time and timestamp. The files lane uses a submitted envelope. The connector lane reads the same envelope through a Worker binding. Owner setup, prompting, corrections, review and full costs are unavailable. Zero outbound business messages on successful runs. The engineering owner retained rejected attempts and reran both lanes after transport repair.\n\n";
for (const g of gaps)
  index +=
    "- " +
    g.system +
    " · Unavailable in both lanes. " +
    g.reason +
    " " +
    g.owner +
    " — " +
    g.next +
    "\n";
index += "\n";
for (const r of runs)
  index +=
    "- [Measured · " +
    r.id +
    "](" +
    r.raw +
    ") · HTTP " +
    r.status +
    " · " +
    (r.accepted ? "accepted" : "failed") +
    "\n";
fs.writeFileSync(p + "2027-01-01-matched.md", index);
const rows = fs
  .readFileSync("fixtures/matched/rows.txt", "utf8")
  .trim()
  .split("\n");
assert.equal(rows.length, 25);
let board =
  "# Meet-or-beat scorecard · 1 January 2027\n\nEach label applies on this date. [Duet and Dots access gaps](product/gaps.json) prevent comparison. Require three matched repetitions and owner effort per lane. Cost and deployment claims require workload and portability evidence.\n\n| # | Capability | Claude Duet | OpenAI Dots | Ledger Desk | Verdict |\n|---|---|---|---|---|---|\n";
const estimates = {
  19: "[Measured · same-account restore only](product/reproduction.json)",
  20: "[On hold · pilot pending](../RELEASE-REVIEW.md)",
  18:
    "[Test price · PKR " +
    watching.price +
    " monthly for " +
    watching.limit +
    " runs](../PRICE.md)",
  15:
    "[Estimate · PKR " +
    workload.quietCost.toFixed(4) +
    " filtering](workload.md)",
  16:
    "[Estimate · " +
    workload.scenarios[0].rows
      .filter((r) => r.plan === "incumbent")
      .map((r) => r.duty + " PKR " + r.perAccepted.toFixed(2))
      .join(", ") +
    "](costs.md)",
  17:
    "[Estimate · " +
    workload.scenarios
      .map((r) => r.scale + "x PKR " + r.full.toFixed(2))
      .join(", ") +
    "](models/workload.json)",
};
const cells = {
  3: "Quiet-day precision undefined, no interruptions",
  4: "Reference replay",
  5: "Neon checkpoint reload",
  12: "Two classifier probes",
  14: "Access refusals",
};
for (const [i, title] of rows.entries()) {
  const n = i + 1,
    gap = "[Unavailable](product/gaps.json)";
  const own =
    estimates[n] ??
    (cells[n]
      ? "[Measured · " +
        cells[n] +
        "](" +
        (n === 14 ? "../verification/access17.json" : "product/results.json") +
        ")"
      : "[Unavailable](product/coverage.md)");
  board +=
    "| " +
    [n, title, gap, gap, own, "Not enough evidence"].join(" | ") +
    " |\n";
}
fs.writeFileSync(root + "scorecard.md", board);
console.log({ passed, attempts: runs.length, modelCalls: models.length });
