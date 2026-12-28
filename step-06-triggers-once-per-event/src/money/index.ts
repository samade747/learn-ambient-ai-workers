import { z } from "zod";
import type { Item } from "../contracts/fixtures.ts";
export function pkDay(iso: string) {
  const instant = z.iso.datetime({ offset: true }).parse(iso);
  return new Date(Date.parse(instant) + 18000000).toISOString().slice(0, 10);
}
export function payday(day: string) {
  const d = new Date(z.iso.date().parse(day).slice(0, 8) + "05");
  while ([0, 6].includes(d.getUTCDay())) d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}
function safe(n: number) {
  if (!Number.isSafeInteger(n))
    throw Error("Whole rupees within safe range required");
  return n;
}
function amount(row: Item, key: string) {
  const a = row?.amounts[key];
  if (!a || a.currency !== "PKR" || a.value < 0)
    throw Error("Missing or invalid PKR " + key);
  return safe(safe(a.value) * 100);
}
export function verifyOptions(rows: Item[], now: string, proposal: unknown) {
  const today = pkDay(now);
  const order = z.array(z.int().min(1).max(3)).length(3).parse(proposal);
  if (new Set(order).size !== 3) throw Error("Repeated proposal");
  const by = Object.fromEntries(rows.map((r) => [r.id, r]));
  const { run, forecast, payroll, asif } = by,
    invoice = by["mf-invoice"],
    bank = by["bank-repair"] ?? by["bank-open"];
  if (!bank || !asif || !run || !invoice || !payroll)
    throw Error("Missing source");
  for (const row of rows) {
    if (pkDay(row.at) > today || Date.parse(row.at) > Date.parse(now))
      throw Error("Future source");
    if (row.due) z.iso.date().parse(row.due);
  }
  if (Date.parse(now) - Date.parse(bank.at) > 3600000)
    throw Error("Late balance");
  const bill = amount(invoice, "invoice"),
    reserve = amount(payroll, "payroll"),
    cash = amount(bank, "balance");
  if (
    !bill ||
    !reserve ||
    invoice.supplier !== "metro-lahore" ||
    asif.supplier !== invoice.supplier ||
    !invoice.invoice ||
    !run.text.split(/\s/).includes(invoice.invoice) ||
    !run.due ||
    invoice.due !== run.due ||
    !asif.due ||
    asif.due >= run.due ||
    payroll.due !== payday(run.due) ||
    (run.amounts.invoice && amount(run, "invoice") !== bill)
  )
    throw Error(
      "Nadia, please reconcile the invoice, schedule and payment run",
    );
  const cutoff = z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
    .parse(run.cutoff);
  const options = [],
    rejected = [];
  for (const id of order) {
    const due = id === 1 ? asif.due : id === 2 ? run.due : forecast?.due;
    const before =
      id === 3 && forecast
        ? safe(cash - reserve + amount(forecast, "settlement"))
        : cash;
    const after = safe(before - bill);
    const reason = !due
      ? "missing forecast"
      : Date.parse(now) >= Date.parse(due + "T" + cutoff + ":00+05:00")
        ? "cutoff"
        : id !== 3
          ? after < reserve
            ? "payroll"
            : null
          : cash - bill >= reserve
            ? "unnecessary deferral"
            : due <= payroll.due || cash < reserve || after < 0
              ? "unfunded"
              : null;
    if (reason) {
      rejected.push({ id, reason, after });
      continue;
    }
    options.push({
      id,
      due,
      before,
      after,
      cutoff,
      payrollCovered: true,
      conditional: id === 3,
      action:
        id === 1
          ? "Request Nadia’s approval for early payment"
          : id === 2
            ? "Draft: Can we keep the approved payment date?"
            : "Draft: Can we defer until settlement clears?",
    });
  }
  return {
    withdrawal:
      cash - bill < reserve
        ? {
            reason: "Thursday and Friday would break payroll",
            after: safe(cash - bill),
          }
        : null,
    risk: "Cash on delivery",
    reviewApprovedRun: cash - bill < reserve,
    currency: "PKR",
    unit: "minor",
    bill,
    reserve,
    cash,
    options,
    rejected,
    sources: [...new Set(rows.map((x) => x.id))],
    approvedRun: run.due,
    status: "pending",
  };
}
