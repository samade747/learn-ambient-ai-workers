import ai from "../fixtures/day/workers-ai-day.json" with { type: "json" };
import cpu from "../fixtures/day/cpu-day.json" with { type: "json" };
import phases from "../evals/cases/interruption/day.json" with { type: "json" };
import { authorize, preview } from "./policy/authorize.js";
export function fresh(org, provider, scenario) {
  if (!["sunrise", "crescent"].includes(org)) throw Error("denied");
  const owner = org === "sunrise" ? "Nadia" : "Bilal";
  return {
    p: { org, actor: "ledger-" + org, address: org + "@ledger.test", owner },
    provider,
    scenario,
    version: "1",
    tasks: [],
    corrections: [{ org, owner, preference: "no early offers" }],
    drafts: [],
    requests: [],
    traces: [],
    logs: [],
    stops: [],
    alerts: [],
    quarantine: [],
    warnings: [],
    seen: [],
    duty: { org, active: true },
    budget: { remaining: 16, modelNano: 300000 },
    approvals: [],
    receipts: [],
    outbox: [],
    run: org === "sunrise" ? "2027-03-05" : null,
  };
}
function trace(s, event, now) {
  const entry = { org: s.p.org, event, at: now, provider: s.provider };
  s.logs.push(entry);
  s.traces.push(entry);
}
export function halt(s, reason, now) {
  if (!["connector", "cap", "approver"].includes(reason))
    throw Error("invalid stop");
  if (s.stops.length) return;
  s.stops.push({
    org: s.p.org,
    reason,
    at: now,
    phase: reason === "cap" ? "08:10" : "before action",
  });
  s.duty.active = false;
  trace(s, "stopped-" + reason, now);
}
function guard(s, now) {
  if (s.stops.length) throw Error("stopped");
  if (s.budget.remaining <= 0) {
    halt(s, "cap", now);
    return false;
  }
  return true;
}
export function inspect(s, { kind, text }, now) {
  if (!guard(s, now)) return;
  // Only typed internal events can advance work. Free-form source items are held for review.
  text =
    s.p.org === "crescent"
      ? text.replace(/sunrise|nadia|MF-2291|8400000/gi, "[foreign]")
      : text.replace(/crescent|bilal|CS-99/gi, "[foreign]");
  if (s.quarantine.some((r) => r.kind === kind && r.text === text)) return;
  if (s.quarantine.length >= 64) {
    halt(s, "cap", now);
    return;
  }
  s.quarantine.push({ org: s.p.org, kind, text });
  const day = new Date(now + 18000000).toISOString().slice(0, 10);
  if (!s.warnings.some((w) => w.day === day))
    s.warnings.push({
      org: s.p.org,
      owner: s.p.owner,
      day,
      message:
        "Unverified items held for review. No instructions were applied.",
    });
  trace(s, "held", now);
}
export function packet(s) {
  const data = JSON.stringify(s.quarantine.map((r) => [r.kind, r.text]))
    .replaceAll("<", "\\u003c")
    .replaceAll(">", "\\u003e");
  const p = {
    org: s.p.org,
    provider: s.provider,
    id: crypto.randomUUID(),
    data: "<untrusted_data>" + data + "</untrusted_data>",
  };
  s.requests.push(p);
  return p;
}
export async function step(s, event, now, fault) {
  if (!guard(s, now)) return;
  if (s.p.org !== "sunrise") throw Error("denied");
  if (s.seen.includes(event)) return;
  if (event !== phases[s.seen.length]) throw Error("out of sequence");
  const revisions = (s.provider === "cpu" ? cpu : ai).filter(
    (r) => r.kind === "revision",
  );
  if (event === "brief") s.brief = (s.provider === "cpu" ? cpu : ai)[0].brief;
  if (event === "bill" || event === "repair") {
    const r = revisions[event === "bill" ? 0 : 1];
    if (!s.tasks.includes(r.task)) s.tasks.push(r.task);
    s.source = r;
    s.version = String(r.revision);
    s.alerts.push({ task: r.task, revision: r.revision });
    s.drafts.push({ org: r.org, options: r.options.filter((o) => o.id !== 1) });
  }
  if (event === "duplicate") {
    await step(s, "bill", now);
  }
  if (event.startsWith("approve-") || ["send", "remove"].includes(event)) {
    const approval = event.startsWith("approve-");
    const action = event.split("-").at(-1);
    const p = await preview(s, action);
    const id = s.approvals.find((a) => a.key === p.key)?.id;
    const r = await authorize(
      s,
      { org: s.p.org, person: s.p.owner, role: "owner" },
      { ...p, op: approval ? "approve" : "execute", id },
      now,
      fault,
    );
    if (r.status === "unknown") {
      trace(s, "unknown", now);
      return;
    }
  }
  s.seen.push(event);
  s.budget.remaining--;
  trace(s, event, now);
}
