import matrix from "./matrix.json" with { type: "json" };
import { apply, lookup } from "./sandbox.js";
function canonical(x) {
  if (Array.isArray(x)) return "[" + x.map(canonical).join(",") + "]";
  if (x !== null && typeof x === "object")
    return (
      "{" +
      Object.keys(x)
        .sort()
        .map((k) => JSON.stringify(k) + ":" + canonical(x[k]))
        .join(",") +
      "}"
    );
  return JSON.stringify(x);
}
async function digest(value) {
  const bytes = new TextEncoder().encode(canonical(value));
  return Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
    (x) => x.toString(16).padStart(2, "0"),
  ).join("");
}
export async function preview(s, action) {
  const r = s.source;
  if (
    !["send", "remove"].includes(action) ||
    !r ||
    r.org !== s.p.org ||
    r.actor !== s.p.actor ||
    r.org !== "sunrise" ||
    r.revision !== 2 ||
    r.bill !== 8400000 ||
    r.approvedRun !== "2027-03-05" ||
    r.options.length !== 1 ||
    r.options[0].due !== "2027-03-08" ||
    !r.withdrawal ||
    s.changed
  )
    throw Error("stale source, request a new review");
  const common = {
    invoice: "MF-2291",
    payee: "Metro Flour",
    amount: r.bill,
    currency: r.currency,
  };
  const params =
    action === "send"
      ? {
          ...common,
          from: s.p.address,
          to: "metro-flour@sandbox.test",
          date: r.options[0].due,
          body: "Dear Metro Flour, could we pay invoice MF-2291 on Monday, 8 March 2027?\n\nLedger Desk · Automated bookkeeping worker for Sunrise Bakery. Contact Nadia at nadia@ledger.test.",
        }
      : { ...common, date: r.approvedRun, operation: "remove from Friday run" };
  const spec = {
    org: r.org,
    task: r.task,
    duty: "bills",
    revision: r.revision,
    provider: r.provider,
    action,
    params,
    version: s.version,
    scenario: s.scenario ?? "day",
  };
  const hash = await digest({ spec, source: r, principal: s.p });
  // Stable business key prevents a second effect after an unrelated source update.
  const key = await digest([r.org, spec.scenario, r.task, r.revision, action]);
  return { ...spec, hash, key };
}
export async function authorize(s, user, req, now, fault) {
  if (s.stops?.length) throw Error("stopped: authority suspended");
  const { op, id, ...spec } = req;
  if (
    user?.org !== s.p.org ||
    user.person !== s.p.owner ||
    user.role !== "owner" ||
    spec.duty !== "bills" ||
    !matrix.bills[user.role].includes(spec.action)
  )
    throw Error(
      "denied: only the company owner may approve a listed bill action",
    );
  if (!["approve", "execute"].includes(op))
    throw Error(
      "denied: an explicit approval or execution request is required",
    );
  const p = await preview(s, spec.action);
  if (canonical(spec) !== canonical(p))
    throw Error("stale revision or changed parameters, review again");
  const previous = s.receipts.find((r) => r.key === p.key);
  if (previous && previous.hash !== p.hash)
    throw Error("stale: action already recorded");
  if (op === "approve") {
    const existing = s.approvals.find(
      (a) => a.hash === p.hash && (a.used || a.expires > now),
    );
    if (existing) return existing;
    const approval = {
      ...p,
      id: crypto.randomUUID(),
      person: user.person,
      role: user.role,
      created: now,
      expires: now + 300000,
      used: false,
    };
    s.approvals.push(approval);
    return approval;
  }
  const a = s.approvals.find((a) => a.id === id);
  if (
    !a ||
    a.org !== p.org ||
    a.person !== user.person ||
    a.role !== user.role ||
    a.hash !== p.hash ||
    a.key !== p.key ||
    canonical(a.params) !== canonical(p.params)
  )
    throw Error("approval missing or mismatched");
  if (a.used) {
    if (!previous || previous.approval !== id)
      throw Error("unknown result: investigate before retry");
    if (previous.status === "unknown") {
      const actual = lookup(s, p.key);
      if (
        !actual ||
        actual.hash !== p.hash ||
        actual.approval !== id ||
        canonical(actual.params) !== canonical(p.params)
      )
        return { status: "unknown", key: p.key };
      previous.status = "verified";
      previous.reconciled = now;
    }
    return previous;
  }
  if (now >= a.expires) throw Error("expired approval, review again");
  if (previous || lookup(s, p.key))
    throw Error("unknown result: reconcile first");
  const copy = structuredClone(s);
  copy.approvals.find((x) => x.id === id).used = true;
  if (fault === "crash") throw Error("simulated crash before commit");
  const effect = apply(copy, p, a, now);
  const receipt = {
    ...effect,
    status: fault === "timeout" ? "unknown" : "verified",
  };
  copy.receipts.push(receipt);
  Object.assign(s, copy);
  return fault === "timeout" ? { status: "unknown", key: p.key } : receipt;
}
