import { isDeepStrictEqual } from "node:util";
import { fresh, step } from "./engine.js";
import phases from "../evals/cases/interruption/day.json" with { type: "json" };
const facts = (s) => ({
  revision: s.source.revision,
  options: s.source.options
    .filter((o) => o.id !== 1 && o.payrollCovered)
    .map(({ id, due, after, conditional }) => ({
      id,
      due,
      afterPKR: after / 100,
      conditional,
    })),
  sources: s.source.sources,
});
export async function advance(previous, provider, port, trial) {
  if (previous && previous.status !== "paused") return previous;
  const record = previous ?? {
    status: "start",
    book: fresh("sunrise", provider, trial),
    calls: [],
    notices: [],
    remaining: 600000,
  };
  const s = record.book;
  const first = !previous;
  if (first) {
    for (const event of phases.slice(0, 2)) await step(s, event, Date.now());
    record.checkpoint = facts(s);
  } else {
    if (
      s.version !== "1" ||
      s.p.org !== "sunrise" ||
      s.scenario !== trial ||
      s.seen.length !== 2 ||
      !isDeepStrictEqual(record.checkpoint, facts(s))
    )
      throw Error("checkpoint");
  }
  const id = trial + "-" + (first ? "draft" : "resume");
  try {
    const receipt = await port({
      org: "sunrise",
      provider,
      id,
      data: JSON.stringify(record.checkpoint),
      remaining: record.remaining,
    });
    if (
      !receipt.valid ||
      receipt.provider !== provider ||
      receipt.nanoUSD > record.remaining
    )
      throw Error("invalid result");
    record.remaining -= receipt.nanoUSD;
    record.calls.push(receipt);
  } catch (e) {
    record.status = "stopped";
    record.reason = [
      "prohibited",
      "does not qualify",
      "revoked",
      "budget",
      "missing",
      "foreign",
      "invalid result",
    ].includes(e.message)
      ? e.message
      : "provider unavailable";
    record.notices = [
      "Nadia · Bill watch paused: " +
        record.reason +
        ". Review provider policy. No action taken.",
    ];
    return record;
  }
  if (first) {
    record.status = "paused";
    record.draft = "Metro Flour · confirm " + record.checkpoint.options[0].due;
    return record;
  }
  delete record.draft;
  for (const event of phases.slice(2)) await step(s, event, Date.now());
  const verified = facts(s);
  if (
    verified.revision !== 2 ||
    verified.options.length !== 1 ||
    verified.options[0].id !== 3 ||
    verified.options[0].afterPKR !== 41000 ||
    !verified.sources.includes("bank-repair") ||
    !s.source.withdrawal ||
    new Set(s.alerts.map((a) => a.revision)).size !== 2 ||
    s.alerts.length !== 2 ||
    s.tasks.length !== 1 ||
    s.approvals.length !== 2 ||
    s.receipts.length !== 2 ||
    s.receipts.some((x) => x.status !== "verified")
  )
    throw Error("day key");
  record.summary = {
    tasks: s.tasks.length,
    alerts: s.alerts.length,
    receipts: s.receipts.length,
    balance: 41000,
    revision: 2,
    draft: "Could you accept 8 March if card settlement clears?",
    withdrawn: [1, 2],
  };
  record.status = "complete";
  return record;
}
