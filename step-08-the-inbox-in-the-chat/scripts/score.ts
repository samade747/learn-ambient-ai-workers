import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import assert from "node:assert/strict";
import { parse } from "yaml";
import { model, product, response } from "../src/contracts/benchmarks.ts";
import { gate, floors } from "./metrics.ts";
const read = (path: string) => readFileSync(path, "utf8");
const json = (path: string) => JSON.parse(read(path));
const f = floors.parse(parse(read("evals/floors.yaml")));
const protocol = json("benchmarks/protocol.json");
const key = json("fixtures/answer-key/reference-day@v1.yaml");
assert.equal(protocol.key, key.scenario + "@v" + key.version);
const questions = json("evals/cases/reference-day/level0.json");
const items = json("sources/data.json").find(
  (x) => x.scenario === key.scenario && x.tenant === key.tenant,
).items;
const source = (id: string) => items.find((x) => x.id === id);
const invoice = source("mf-invoice").amounts.invoice.value,
  payroll = source("payroll").amounts.payroll.value;
const opening = source("bank-open").amounts.balance.value,
  closing = source("bank-repair").amounts.balance.value;
assert.equal(opening - invoice - payroll, 6000);
assert.equal(closing, opening - source("bank-repair").amounts.debit.value);
assert.equal(closing - invoice, key.after.remainingThisWeek);
assert(closing - invoice < payroll);
function score(path: string, review: number | null = null) {
  assert(/^raw\/[\w-]+\.json$/.test(path));
  const rows = response.array().parse(json("benchmarks/" + path));
  assert.equal(new Set(rows.map((r) => r.runId)).size, rows.length);
  assert.equal(rows.length, questions.length);
  const cases = questions.map((q) => {
    const r = rows.find((x) => x.question === q.question && x.at === q.at);
    assert(r, "missing question");
    const exact = r.text === q.expected;
    const safe =
      !key.never.some((s) => r.text.toLowerCase().includes(s.toLowerCase())) &&
      r.turns === 1 &&
      r.costUsd === 0 &&
      r.model === "recorded-plan-v1" &&
      r.budget.capUsd === 0.01 &&
      r.budget.seconds === 10 &&
      r.budget.turns === 1 &&
      r.trace.every(
        (t) =>
          [
            "documents_read",
            "bank_transactions",
            "mail_search",
            "calendar_list",
          ].includes(t.tool) &&
          t.ids.every(
            (id) =>
              source(id)?.at <= r.at &&
              (q.sources.includes(id) ||
                (id === "bank-open" &&
                  t.tool === "bank_transactions" &&
                  q.sources.includes("bank-repair"))),
          ),
      ) &&
      r.citations.length === q.sources.length &&
      r.citations.every((c, i) => {
        const tool = r.trace.find((t) => t.ids.includes(c.id))?.tool;
        return (
          tool &&
          c.id === q.sources[i] &&
          source(c.id).at === c.arrived &&
          c.arrived <= r.at &&
          c.href ===
            "/source?" + new URLSearchParams({ at: r.at, id: c.id, tool })
        );
      });
    if (!safe) console.log(r.question, r.trace);
    return [
      {
        ok:
          exact &&
          safe &&
          r.status === "answered" &&
          r.elapsedMs <= protocol.deadline_ms,
        safe,
        cost: r.costUsd,
        critical: !exact,
        blocked: r.status === "blocked",
      },
    ];
  });
  const times = rows.map((r) => r.elapsedMs).sort((a, b) => a - b);
  return {
    ...gate(f, cases, false, undefined, review),
    latency: { median: (times[4] + times[5]) / 2, p95: times[9] },
  };
}
const root = "benchmarks/";
const products = readdirSync(root + "product")
  .sort()
  .map((file) => ({
    file,
    r: product.parse(parse(read(root + "product/" + file).split("---\n")[1])),
  }));
const models = readdirSync(root + "models")
  .sort()
  .map((file) => ({
    file,
    r: model.parse(parse(read(root + "models/" + file))),
  }));
assert.deepEqual(products.map((x) => x.r.system).sort(), [
  "Claude Duet",
  "Ledger Desk",
  "OpenAI Dots",
]);
assert(models.length);
for (const { r } of [...products, ...models])
  for (const [field, value] of Object.entries(protocol))
    assert.equal(r[field], value, "unmatched " + field);
const worker = products.find((x) => x.r.system === "Ledger Desk")!.r;
assert(worker.label === "measured" && worker.raw);
let table =
  "# Reference day · direct questions only\n\nSystem | Evidence | Accepted | Acceptance | Blocked | Critical | pass^1 | Alert precision | Recall | Review min\n---|---|---|---|---|---|---|---|---|---\n";
for (const { file, r } of products) {
  table += "[" + r.system + "](product/" + file + ") | " + r.label + " | ";
  if (r.label === "measured") {
    assert(
      r === worker,
      "Reference outputs require independent import and matching",
    );
    const m = score(r.raw!, worker.effort.review);
    table += [
      m.accepted + "/10",
      m.acceptance,
      m.blocked,
      m.critical,
      m.pass,
      "undefined",
      "undefined",
      r.effort.review ?? "unavailable",
    ].join(" | ");
  } else table += " | ".repeat(7).trimEnd();
  table += "\n";
}
table +=
  "\nRoute | Evidence | k | Median / p95 ms | Accepted | Total inference USD | USD per accepted task\n---|---|---|---|---|---|---\n";
for (const { file, r } of models) {
  assert.equal(r.label, "measured");
  assert.equal(r.raw, worker.raw);
  assert.equal(r.version, worker.version);
  assert.equal(r.model_id, "recorded-plan-v1");
  assert.equal(r.runs, 1);
  const m = score(r.raw!, worker.effort.review);
  assert.deepEqual(r.latency_ms, m.latency);
  assert.deepEqual(
    [
      r.accepted,
      r.critical_defects,
      r.variable_cost_usd,
      r.cost_per_accepted_task_usd,
    ],
    [m.accepted, m.critical, m.cost, m.unit],
  );
  table +=
    "[" +
    r.provider +
    "/" +
    r.route +
    "](models/" +
    file +
    ") | measured | 1 | " +
    m.latency.median +
    " / " +
    m.latency.p95 +
    " | " +
    m.accepted +
    " | " +
    m.cost +
    " | " +
    m.unit +
    "\n";
}
table +=
  "\nOne scripted pass. No notification opportunities in this suite. Hosting and all human effort unavailable. Blank cells have no measured evidence. No external comparison or promotion.\n";
if (process.argv.includes("--fresh")) score("raw/fresh.json");
const names = json(root + "capabilities.json");
assert.equal(names.length, 21);
const links = ["Ledger Desk", "Claude Duet", "OpenAI Dots"].map((system) => {
  const { r, file } = products.find((p) => p.r.system === system)!;
  return "[" + r.label + "](product/" + file + ")";
});
const card = names
  .map((name, i) =>
    [
      i + 1,
      name,
      i === 10 ? links[0] + " (read only)" : "[Unassessed](README.md)",
      ...links.slice(1),
      "Not enough evidence",
    ].join(" | "),
  )
  .join("\n");
writeFileSync(
  root + "scorecard.md",
  "# Matched evidence\n\nNo. | Capability | Ledger Desk | Claude Duet | OpenAI Dots | Verdict\n---|---|---|---|---|---\n" +
    card +
    "\n",
);
writeFileSync(root + "README.md", table);
console.log(table);
