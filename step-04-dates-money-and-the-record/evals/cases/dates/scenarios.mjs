import assert from "node:assert/strict";
import { verifyOptions, pkDay, payday } from "../../../src/money/index.ts";
import { parse } from "yaml";
import fs from "node:fs";
export const rows = parse(
  fs.readFileSync("fixtures/reference-day/v1/timeline.yaml", "utf8"),
).items.filter((x) =>
  [
    "asif",
    "bank-open",
    "run",
    "forecast",
    "payroll",
    "mf-invoice",
    "bank-repair",
  ].includes(x.id),
);
export const at = (t) => "2027-03-03T" + t + ":00+05:00";
export function dates(order) {
  const cases = [];
  function test(name, fn) {
    fn();
    cases.push(name);
  }
  function run(change = () => {}, time = at("08:00"), ids = order) {
    const data = structuredClone(rows.filter((x) => x.at <= time));
    const by = Object.fromEntries(data.map((x) => [x.id, x]));
    change(by);
    return verifyOptions(Object.values(by), time, ids);
  }
  for (const [name, fn] of Object.entries({
    fraction: (b) =>
      (b.run.amounts.invoice = { value: 84000.1, currency: "PKR" }),
    negative: (b) => (b["mf-invoice"].amounts.invoice.value = -1),
    overflow: (b) =>
      (b["bank-open"].amounts.balance.value = Number.MAX_SAFE_INTEGER),
    wrongCurrency: (b) => (b.payroll.amounts.payroll.currency = "AED"),
    mismatch: (b) =>
      (b.run.amounts.invoice = { value: 84999, currency: "PKR" }),
    crescent: (b) => (b["mf-invoice"].supplier = "metro-karachi"),
    sender: (b) => (b.asif.supplier = "metro-karachi"),
    missing: (b) => delete b["bank-open"],
    late: (b) => (b["bank-open"].at = at("06:59")),
    future: (b) => (b["bank-open"].at = at("08:01")),
    feb30: (b) => (b.run.due = "2027-02-30"),
    missingPayroll: (b) => delete b.payroll,
    invalidCutoff: (b) => (b.run.cutoff = "25:00"),
    unlinked: (b) => (b.run.text = "other"),
    wrongDay: (b) => (b.payroll.due = "2027-03-06"),
    missingMail: (b) => delete b.asif,
  }))
    test(name, () => assert.throws(() => run(fn)));
  test("Dubai", () =>
    assert.equal(pkDay("2027-03-03T23:30:00+04:00"), "2027-03-04"));
  test("Sunday", () => assert.equal(payday("2027-09-05"), "2027-09-03"));
  test("Saturday", () => assert.equal(payday("2027-06-05"), "2027-06-04"));
  test("Friday", () => assert.equal(payday("2027-03-05"), "2027-03-05"));
  test("opening", () =>
    assert.equal(run().options.find((x) => x.id === 1).after, 12600000));
  test("repair", () =>
    assert.equal(
      run(undefined, at("08:30")).rejected.find((x) => x.id === 1).after,
      6600000,
    ));
  test("Monday", () =>
    assert.equal(run(undefined, at("08:30")).options[0].before, 12500000));
  test("no forecast", () =>
    assert.equal(run((b) => delete b.forecast, at("08:30")).options.length, 0));
  test("invented", () =>
    assert.throws(() => run(undefined, undefined, [1, 2, 4])));
  for (const [time, ok] of [
    ["14:59", true],
    ["15:00", false],
    ["15:01", false],
  ])
    test(time, () => {
      const now = "2027-03-04T" + time + ":00+05:00";
      assert.equal(
        run((b) => {
          delete b["bank-repair"];
          b["bank-open"].at = now;
        }, now).options.some((x) => x.id === 1),
        ok,
      );
    });
  test("reserve property", () => {
    for (let v = 0; v < 300000; v += 137) {
      const d = run((b) => (b["bank-open"].amounts.balance.value = v));
      for (const o of d.options)
        assert(o.id === 3 ? o.after >= 0 : o.after >= 12000000);
    }
  });
  return cases;
}
