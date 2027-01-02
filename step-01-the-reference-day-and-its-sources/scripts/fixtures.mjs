import fs from "node:fs";
import assert from "node:assert/strict";
import { timeline, key, reference } from "../src/contracts/fixtures.ts";
const read = (f) => fs.readFileSync(f, "utf8");
const bundle = [];
const deferred = [];
for (const scenario of ["reference-day", "quiet-days", "crescent-sweets"]) {
  const dir = "fixtures/" + scenario + "/v1/";
  const t = timeline.parse(JSON.parse(read(dir + "timeline.yaml")));
  const rows = t.items;
  for (const row of rows) {
    const raw = read(dir + row.file);
    assert.ok(raw.length);
    for (const [, host] of JSON.stringify(row)
      .concat(raw)
      .matchAll(/@[\w-]+\.([\w.-]+)/g))
      assert.ok(["com", "org"].includes(host));
    for (const addr of (JSON.stringify(row) + raw).match(/[\w.-]+@[\w.-]+/g) ??
      [])
      assert.match(addr, /@example\.(com|org)$/);
    if (row.kind === "message")
      assert.ok(
        raw.includes("Message-ID: " + row.messageId) && raw.includes(row.text),
      );
    if (row.kind === "calendar")
      assert.ok(
        raw.includes("BEGIN:VEVENT") &&
          raw.replaceAll(String.fromCharCode(92), "").includes(row.text),
      );
    for (const m of Object.values(row.amounts))
      assert.ok(raw.includes(String(m.value)) && raw.includes(m.currency));
  }
  const sets =
    scenario === "quiet-days"
      ? ["01", "02", "11"].map((day) => "quiet-" + day)
      : [scenario];
  for (const name of sets) {
    const k = (name === "reference-day" ? reference : key).parse(
      JSON.parse(read("fixtures/answer-key/" + name + "@v1.yaml")),
    );
    assert.equal(k.scenario, name);
    assert.equal(k.tenant, t.tenant);
    for (const [time, , expect] of k.events)
      deferred.push({ key: name + "@v1.yaml", status: "pending", time, expect });
    for (const [time, ids] of k.events)
      for (const id of ids)
        assert.ok(
          rows.some(
            (r) =>
              r.id === id &&
              (!k.date || r.at.startsWith(k.date)) &&
              r.at.slice(11, 16) <= time,
          ),
          id,
        );
    if (name !== "reference-day") {
      assert.deepEqual(k.notifications, []);
      assert.deepEqual(k.tasks, []);
      continue;
    }
    assert.deepEqual(k.notifications, [
      ["08:00", "mf-risk"],
      ["08:30", "mf-risk"],
    ]);
    assert.deepEqual(k.tasks, ["mf-risk"]);
    const get = (id) => rows.find((r) => r.id === id);
    const [a, b] = rows.filter((r) => r.id === "asif");
    assert.equal(a.at.slice(11, 16), "08:00");
    assert.equal(b.at.slice(11, 16), "08:01");
    assert.equal(a.messageId, b.messageId);
    assert.equal(a.file, b.file);
    const routine = rows.filter((r) => r.routine);
    assert.equal(routine.length, 49);
    assert.ok(routine.every((r) => r.at.slice(11, 16) === "08:01"));
    const mail = rows.filter((r) => r.messageId && r !== b);
    assert.equal(new Set(mail.map((r) => r.messageId)).size, mail.length);
    const amount = (id, field) => {
      const m = get(id).amounts[field];
      assert.equal(m.currency, "PKR");
      return m.value;
    };
    const open = amount("bank-open", "balance"),
      repair = amount("bank-repair", "debit"),
      now = amount("bank-repair", "balance"),
      bill = amount("mf-invoice", "invoice"),
      salary = amount("payroll", "payroll"),
      settle = amount("forecast", "settlement");
    assert.deepEqual(
      [open, repair, now, bill, salary, settle],
      [210000, 60000, 150000, 84000, 120000, 95000],
    );
    assert.equal(get("gulf").amounts.invoice.currency, "AED");
    assert.equal(get("gulf").due, "2027-03-15");
    assert.equal(open - repair, now);
    assert.equal(open - bill, k.before.remaining);
    assert.equal(now - bill, k.after.remainingThisWeek);
    assert.equal(now - salary + settle, k.after.mondayBefore);
    assert.equal(now - salary + settle - bill, k.after.mondayAfter);
  }
  bundle.push({ scenario, ...t });
}
// Level 0 must preserve the complete future replay plan without claiming a pass.
const pending = JSON.parse(read("evals/cases/reference-day/pending.json"));
const byEvent = (a, b) => (a.key + a.time).localeCompare(b.key + b.time);
assert.equal(new Set(deferred.map((x) => x.key + x.time)).size, 9);
assert.deepEqual(pending.sort(byEvent), deferred.sort(byEvent));
const ids = bundle.flatMap((b) => b.items.map((i) => i.id));
assert.equal(new Set(ids).size, ids.length - 1);
assert.equal(
  bundle[1].items.find((i) => i.id === "fee").amounts.debit.value,
  450,
);
const invoices = bundle
  .flatMap((b) => b.items)
  .filter((i) => i.invoice === "MF-2291" && i.kind === "document");
assert.equal(new Set(invoices.map((i) => i.supplier)).size, 2);
fs.writeFileSync("sources/data.json", JSON.stringify(bundle));
console.log(
  "Validated",
  ids.length,
  "arrivals, 5 keys, 49 routine items and all exports",
);
