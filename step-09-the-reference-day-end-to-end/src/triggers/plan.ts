export function local(at: string, zone: string) {
  const parts = new Intl.DateTimeFormat("sv-SE", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(at));
  return parts;
}
export function due(last: string, now: string, time: string, zone: string) {
  const end = local(now, zone),
    day = end.slice(0, 10),
    tick = day + " " + time;
  return (
    ![0, 6].includes(new Date(day).getUTCDay()) &&
    local(last, zone) < tick &&
    tick <= end
  );
}
export function quiet(time: string, range: string) {
  const [a, b] = range.split(" ")[0].split("–");
  return a > b ? time >= a || time < b : time >= a && time < b;
}
export function valid(x: { tenant: string; source: string }) {
  return x.tenant === x.source && ["sunrise", "crescent"].includes(x.tenant);
}
export function brief(rows: any[], time = "07:30") {
  const safe = rows.filter(
    (r) => !r.private && !r.routine && r.at.slice(11, 16) <= time,
  );
  const value = (k: string) =>
    safe.find((r) => r.amounts?.[k])?.amounts[k].value;
  return {
    fees: safe
      .filter((r) => r.id === "fee")
      .reduce((n, r) => n + r.amounts.debit.value, 0),
    question: safe.find((r) => r.kind === "message" && r.text.endsWith("?"))
      ?.text,
    balance: value("balance"),
    invoice: value("invoice"),
    payroll: value("payroll"),
    currency: "PKR",
    due: safe.find((r) => r.invoice)?.due,
    open: safe.find((r) => r.id === "close")?.text,
    sources: safe.map((r) => r.id),
    notify: false,
  };
}
