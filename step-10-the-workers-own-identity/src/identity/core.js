import data from "../../../step-09-the-reference-day-end-to-end/sources/data.json" with { type: "json" };
import { verifyOptions } from "../../../step-09-the-reference-day-end-to-end/src/money/index.ts";
import { brief } from "../../../step-09-the-reference-day-end-to-end/src/triggers/plan.ts";
import {
  decide,
  policy,
} from "../../../step-09-the-reference-day-end-to-end/src/alerts/rules.ts";
const date = () => new Date(Date.now() + 18000000).toISOString().slice(0, 10);
const sum = (rows) => rows.reduce((n, r) => n + r.cost, 0);
export const today = (s) => s.rows.filter((r) => r.day === date());
export function record(s, ctx, kind, fields) {
  const row = {
    cost: 0,
    approval: null,
    ...fields,
    ...ctx,
    kind,
    org: s.p.org,
    actor: s.p.actor,
    day: date(),
    at: new Date().toISOString(),
  };
  row.taskCost = sum(s.rows.filter((r) => r.task === ctx.task)) + row.cost;
  s.rows.push(row);
  return row;
}
export function route(s, { to, id, text }) {
  if (to !== s.p.address || !id) throw Error("recipient");
  const task = "mail-" + id;
  if (s.rows.some((r) => r.task === task)) return false;
  record(
    s,
    { task, duty: "mail", revision: 1 },
    /bank|account|reply from|secret|key/i.test(text) ? "review" : "received",
    { untrusted: true },
  );
  return true;
}
export function mail(p, revision) {
  return {
    from: p.address,
    to: p.contact,
    replyTo: p.address,
    body:
      (revision === 1
        ? "Payment terms changed."
        : "Earlier options withdrawn to protect payroll.") +
      " Review MF-2291 in Ledger Desk.\n\nAutomated service — I am the automated bookkeeping worker for " +
      p.company +
      ", run by Ledger Desk. Contact " +
      p.owner +
      " at " +
      p.contact +
      " for a person.",
  };
}
const maximum = 100000;
export function reserve(s, c, id) {
  const tasks = s.rows.filter((r) => r.task === c.task);
  if (tasks.some((r) => r.kind === "stop" || r.id === id)) return false;
  const day = today(s);
  const scopes = {
    task: tasks,
    duty: day.filter((r) => r.duty === c.duty),
    company: s.rows.filter((r) => r.day.startsWith(date().slice(0, 7))),
  };
  for (const [reason, rows] of Object.entries(scopes)) {
    if (
      sum(rows) + maximum > s.p.limits[reason] ||
      (reason === "task" && tasks.filter((r) => r.kind === "model").length >= 8)
    ) {
      const key =
        reason === "task"
          ? c.task
          : reason === "duty"
            ? c.duty + date()
            : date().slice(0, 7);
      if (!s.rows.some((r) => r.stopKey === key))
        record(s, c, "stop", {
          reason,
          stopKey: key,
          notify: s.p.owner,
          waiting: true,
        });
      return false;
    }
  }
  record(s, c, "reserved", { id, cost: maximum });
  return true;
}
export function settle(s, id, r) {
  const row = s.rows.find((r) => r.id === id && r.kind === "reserved");
  const cost = Math.round(r.cost * 1e9);
  if (!row || !Number.isSafeInteger(cost) || cost < 0 || cost > maximum)
    throw Error("invalid receipt");
  Object.assign(row, {
    kind: "model",
    cost,
    request: r.id,
    input: r.input,
    output: r.output,
    model: r.model,
  });
  row.taskCost = sum(s.rows.filter((r) => r.task === row.task));
}
export async function runDay(
  s,
  provider,
  mode,
  call,
  save = async () => {},
  batch = "one",
  exclude = false,
) {
  const ctx = {
    task: batch + "-MF-2291",
    duty: "bills",
    provider,
    revision: 1,
  };
  if (s.rows.some((r) => r.batch === batch)) throw Error("duplicate batch");
  const rows = data.find(
    (d) => d.scenario === (mode === "quiet" ? "quiet-days" : "reference-day"),
  ).items;
  if (s.p.org !== "sunrise") throw Error("wrong fixture");
  record(s, { ...ctx, duty: "brief", task: batch + "-brief" }, "brief", {
    batch,
    brief: brief(rows),
  });
  await save();
  if (mode === "quiet") return;
  async function invoke(kind, input) {
    const id = crypto.randomUUID();
    const ok = reserve(s, ctx, id);
    await save();
    if (!ok) return;
    const result = await call(kind, input);
    settle(s, id, result.receipt);
    await save();
    return result;
  }
  const change = rows.find((r) => r.id === "asif");
  for (const [i, key] of ["asif", "bank-repair"].entries()) {
    ctx.revision = i + 1;
    const trigger = rows.find((r) => r.id === key);
    const evidence = rows.filter(
      (r) => !r.routine && r.kind !== "restart" && r.at <= trigger.at,
    );
    const checked = verifyOptions(evidence, trigger.at, [1, 2, 3]);
    const classification = await invoke("classify", [trigger.text]);
    if (!classification) return;
    const input = JSON.stringify({
      cash: checked.cash,
      reserve: checked.reserve,
      bill: checked.bill,
      terms: change.text,
      ...(exclude ? { constraint: "Exclude early payment" } : {}),
    });
    if (mode === "loop" && i) {
      while (await invoke("propose", input)) {}
      return;
    }
    const result = await invoke("propose", input);
    if (!result) return;
    const draft = verifyOptions(evidence, trigger.at, result.order);
    const decision = decide(
      {
        at: trigger.at,
        source: trigger.kind,
        task: ctx.task,
        fact: draft.reviewApprovedRun
          ? "reserve-breach"
          : change.due < evidence.find((r) => r.id === "mf-invoice").due
            ? "terms-conflict"
            : "routine",
      },
      policy("bills"),
      classification.bits[0] === "1",
    );
    const options = draft.options.filter((o) => !exclude || o.id !== 1);
    record(s, ctx, "revision", { ...draft, options, decision });
    if (decision.notify)
      record(s, ctx, "sandbox-outbox", { mail: mail(s.p, i + 1), options });
    await save();
  }
}
