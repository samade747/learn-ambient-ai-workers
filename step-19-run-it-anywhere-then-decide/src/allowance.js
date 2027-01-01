// Ledger Desk accepted-close plan extension, PKR per shop. No payment execution.
export const watching = Object.freeze({
  sku: "ambient-watch",
  price: 6500,
  limit: 350,
  target: 0.3,
  asOf: "2027-01-01",
});
export const quote = (status) => (status === "accepted" ? watching.price : 0);
export const period = (ms) =>
  new Date(ms + 5 * 3600000).toISOString().slice(0, 7);
export function openMonth(org, month) {
  return {
    org,
    month,
    used: 0,
    warned: false,
    notices: [],
    events: [],
    queue: [],
  };
}
export function reserve(s, event, month, org) {
  if (
    !["sunrise", "crescent"].includes(org) ||
    s.org !== org ||
    month < s.month ||
    !/^\d{4}-(0[1-9]|1[012])$/.test(month)
  )
    throw Error("scope");
  const { id, kind, provider } = event;
  if (
    !id ||
    ![
      "brief",
      "watch",
      "payroll-failed",
      "schedule",
      "statement",
      "port",
    ].includes(kind) ||
    !["workers-ai", "cpu"].includes(provider)
  )
    throw Error("event");
  if (month > s.month) {
    s.month = month;
    s.used = 0;
    s.warned = false;
  }
  const prior = s.events.find((x) => x.id === id);
  const queued = s.queue.find((x) => x.id === id);
  if (prior || queued?.month === month) return { decision: "duplicate" };
  if (queued && (queued.kind !== kind || queued.provider !== provider))
    throw Error("changed");
  const full = s.used >= watching.limit;
  const notice = (text) => s.notices.push({ id, month, text });
  if (full && kind !== "payroll-failed") {
    if (!queued) s.queue.push({ ...event, month });
    else queued.month = month;
    notice(
      "Monthly allowance reached. Routine work is queued for next month. Urgent events still run.",
    );
    return { decision: "defer" };
  }
  if (queued) s.queue = s.queue.filter((x) => x.id !== id);
  s.used++;
  const warning = !s.warned && s.used * 5 >= watching.limit * 4;
  if (warning) {
    s.warned = true;
    notice("80% of the monthly allowance used. 70 routine runs remain.");
  }
  if (kind === "payroll-failed")
    notice(
      "Urgent payroll failure. Check the bank now. No payment initiated." +
        (full ? " Over allowance." : ""),
    );
  s.events.push({ ...event, month, flagged: full });
  return { decision: "admit", warning, flagged: full };
}
