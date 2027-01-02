import { z } from "zod";
import sunrise from "./sunrise.json" with { type: "json" };
import crescent from "./crescent.json" with { type: "json" };
import input from "../../fixtures/computer/v1.json" with { type: "json" };
import cpu from "../../fixtures/day/cpu-day.json" with { type: "json" };
import ai from "../../fixtures/day/workers-ai-day.json" with { type: "json" };
const cfg = z.strictObject({
  org: z.enum(["sunrise", "crescent"]),
  hosts: z.tuple([]),
  idle: z.literal(120000),
  days: z.literal(7),
  timeout: z.literal(30000),
  budget: z.literal(250000),
});
const policies = new Map([sunrise, crescent].map((x) => [x.org, cfg.parse(x)]));
export function policy(org) {
  const p = policies.get(org);
  if (!p) throw Error("Unknown bakery");
  return p;
}
// Folder reads enforce the same boundary even before the storage lifecycle runs.
export function withinRetention(org, uploaded, now = Date.now()) {
  const age = now - uploaded.getTime();
  return Number.isFinite(age) && age >= 0 && age < policy(org).days * 86400000;
}
export function books(org, provider) {
  policy(org);
  if (org !== "sunrise") return { org };
  const { invoice, payroll, balance } = (provider === "cpu" ? cpu : ai)[0]
    .brief;
  return { ...input, org, invoice, payroll, balance };
}
export function authorize(org, op, arg) {
  policy(org);
  if (org !== "sunrise") throw Error("No close records");
  if (["start", "save", "stop"].includes(op) && arg === undefined) return;
  if (op === "job" && arg === "reconcile-bank") return;
  if (
    ["read", "write"].includes(op) &&
    ["input.json", "close.xml"].includes(arg)
  )
    return;
  if (
    op === "analysis" &&
    /^select [a-z0-9_ ,()*+<>=.-]{1,180} from ledger( where [a-z0-9_ <>=.-]{1,60})?$/i.test(
      arg,
    )
  )
    return;
  throw Error("Outside job authority");
}
export function verify(xml, d) {
  if (
    d.org !== "sunrise" ||
    d.invoice !== d.statement.data.amount ||
    d.balance - 60000 !== 150000 ||
    d.payroll !== 120000
  )
    throw Error("Wrong books");
  const values = [
    ["Opening 3 March", d.balance, "bank-open.csv"],
    ["Repair", -60000, "bank-repair.csv"],
    ["Bank balance", 150000, "bank-repair.csv"],
    ["Supplier due", d.invoice, "MF-2291"],
    ["Expected only", 95000, "forecast.txt"],
    ["Payroll due", d.payroll, "payroll.ics"],
    ["After payroll", 150000 - d.payroll, "bank-repair.csv + payroll.ics"],
  ];
  const sheet = (name, rows) =>
    '<Worksheet ss:Name="' +
    name +
    '"><Table>' +
    rows
      .map(
        (r) =>
          "<Row>" +
          r
            .map(
              (c) =>
                '<Cell><Data ss:Type="' +
                (Number.isInteger(c) ? "Number" : "String") +
                '">' +
                c +
                "</Data></Cell>",
            )
            .join("") +
          "</Row>",
      )
      .join("") +
    "</Table></Worksheet>";
  const expected =
    '<?xml version="1.0"?><?mso-application progid="Excel.Sheet"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">' +
    sheet("February close review", [
      ["March context only", "PKR", "Source"],
      ...values,
      ["Fuel receipt and withdrawal pending", "Review", "close.txt"],
    ]) +
    sheet("Sources", [
      ["Reference", "Version"],
      ...values.map((r) => [r[2], "v1"]),
      ["close.txt", "v1"],
    ]) +
    "</Workbook>";
  if (xml !== expected) throw Error("Unverified total, source or markup");
  return true;
}
export async function execute(
  {
    org,
    provider,
    task,
    budget = undefined,
    interrupt = false,
    query = undefined,
  },
  m,
  clock = Date.now,
) {
  const spec = policy(org),
    limit = Math.min(budget ?? spec.budget, spec.budget);
  if (task === "quiet" || task === "tool") return { status: task, starts: 0 };
  authorize(org, "start");
  const data = books(org, provider);
  if (query) authorize(org, "analysis", query);
  const t = clock();
  const meter = { starts: 0, elapsedMs: 0, nanoUSD: 0, snapshots: 0 };
  const held = (reason) => ({
    status: "held",
    item: "Imran · " + reason,
    meter,
  });
  if (budget !== undefined && !Number.isSafeInteger(budget))
    return held("Invalid close budget");
  if (limit < spec.timeout * 5) return held("Close budget unavailable");
  try {
    await m.start();
    meter.starts++;
    const old = await m.restore();
    if (old && JSON.stringify(old) !== JSON.stringify(data))
      return held("Stale folder");
    authorize(org, "write", "input.json");
    authorize(org, "save");
    await m.save(data);
    if (interrupt) return { status: "paused", meter };
    authorize(org, "job", "reconcile-bank");
    const doc = await m.job(data, query);
    if (clock() - t > spec.timeout) return held("Time limit");
    if (query) return { status: "analysis only", untrusted: doc, meter };
    verify(doc, data);
    authorize(org, "write", "close.xml");
    if ((await m.publish(doc)) !== true)
      return held("Workbook storage unconfirmed");
    return {
      status: "review",
      resumed: !!old,
      document: "close.xml",
      item: "Imran · review February close",
      meter,
    };
  } catch (e) {
    return held(
      e.message === "unavailable"
        ? "Sandbox unavailable. No workbook released."
        : "Close check failed. Workbook withheld.",
    );
  } finally {
    authorize(org, "stop");
    await m.stop();
    meter.elapsedMs = clock() - t;
    meter.nanoUSD = meter.starts ? Math.ceil(meter.elapsedMs * 5) : 0;
  }
}
