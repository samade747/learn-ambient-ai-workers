import { z } from "zod";
import { fresh, step, halt } from "./engine.js";
import phases from "../evals/cases/interruption/day.json" with { type: "json" };
const file = z
  .strictObject({
    version: z.literal(1),
    org: z.literal("sunrise"),
    duty: z.literal("bills"),
    correction: z.literal("no early offers"),
    invoice: z.literal("MF-2291"),
    revision: z.literal(2),
    amount: z.literal(8400000),
    unit: z.literal("PKR minor"),
    stop: z.enum(["connector", "approver", "cap"]).nullable(),
    remaining: z.int().min(0).max(11),
    modelNano: z.int().min(0).max(300000),
    completed: z.array(z.enum(["send", "remove"])).max(2),
    approvals: z
      .array(
        z.strictObject({
          action: z.enum(["send", "remove"]),
          status: z.literal("void"),
        }),
      )
      .max(2),
  })
  .refine(
    (d) =>
      d.approvals.every((a, i) => a.action === ["send", "remove"][i]) &&
      d.completed.every((a, i) => a === d.approvals[i]?.action) &&
      d.approvals.length <= d.completed.length + 1 &&
      d.remaining <= 11 - d.approvals.length - d.completed.length,
  );
export function pack(s) {
  if (s.archive) return file.parse(s.archive);
  if (
    s.source.org !== s.p.org ||
    s.receipts.some((r) => r.status === "unknown") ||
    s.outbox.length !== s.receipts.length
  )
    throw Error("reconcile");
  return file.parse({
    version: 1,
    org: s.p.org,
    duty: s.source.duty,
    correction: s.corrections[0].preference,
    invoice: "MF-2291",
    revision: s.source.revision,
    amount: s.source.bill,
    unit: "PKR minor",
    stop: s.stops[0]?.reason ?? null,
    remaining: s.budget.remaining,
    modelNano: s.budget.modelNano,
    completed: s.receipts.map((r) => r.action),
    approvals: s.approvals.map((a) => ({ action: a.action, status: "void" })),
  });
}
export async function restore(data, org, provider, name) {
  const d = file.parse(data);
  if (d.org !== org) throw Error("denied");
  const s = fresh(org, provider, name);
  for (const phase of phases.slice(0, 5)) await step(s, phase, Date.now());
  s.budget = { remaining: d.remaining, modelNano: d.modelNano };
  if (d.stop || d.completed.length || !d.remaining) {
    s.archive = d;
    halt(s, d.stop ?? (d.remaining ? "approver" : "cap"), Date.now());
  }
  return s;
}
