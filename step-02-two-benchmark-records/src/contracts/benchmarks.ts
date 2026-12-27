import { z } from "zod";
const name = z.string().trim().min(1),
  count = z.int().nonnegative(),
  amount = z.number().nonnegative();
const common = {
  scenario: name,
  key: name,
  inputs: name,
  permissions: name,
  instruction: name,
  deadline_ms: z.int().positive(),
  date: z.iso.date(),
  version: name,
  access: name,
  notes: name,
  label: z.enum(["measured", "documented", "unavailable"]),
  raw: name.optional(),
  reason: name.optional(),
  source: z.url().optional(),
};
function evidence(x: {
  label: string;
  raw?: string;
  source?: string;
  reason?: string;
}) {
  return x.label === "measured"
    ? !!x.raw
    : x.label === "documented"
      ? !!x.source
      : !!x.reason;
}
export const product = z
  .strictObject({
    ...common,
    system: name,
    expected: name,
    plan: name,
    region: name,
    connectors: z.array(name),
    effort: z.strictObject({
      setup: amount.nullable(),
      prompting: amount.nullable(),
      corrections: amount.nullable(),
      review: amount.nullable(),
    }),
    gap: name,
    owner: name,
    next: name,
    decision: name,
  })
  .refine(evidence, "Missing evidence");
export const model = z
  .strictObject({
    ...common,
    duty: name,
    provider: name,
    model_id: name,
    route: name,
    runs: z.int().positive(),
    tokens: z.strictObject({
      input: count,
      output: count,
      cached_input: count,
    }),
    retries: count,
    latency_ms: z.strictObject({ median: amount, p95: amount }),
    reviewer_minutes: amount.nullable(),
    accepted: count,
    critical_defects: count,
    variable_cost_usd: amount,
    cost_per_accepted_task_usd: amount.nullable(),
  })
  .refine(evidence, "Missing evidence");
export const response = z.strictObject({
  question: name,
  runId: z.uuid(),
  at: name,
  text: name,
  status: z.enum(["answered", "failed", "blocked"]),
  citations: z.array(z.strictObject({ id: name, href: name, arrived: name })),
  trace: z.array(z.strictObject({ tool: name, ids: z.array(name) })),
  model: name,
  costUsd: amount,
  elapsedMs: amount,
  turns: count,
  budget: z.strictObject({ turns: count, seconds: amount, capUsd: amount }),
});
