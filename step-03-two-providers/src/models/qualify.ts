import { z } from "zod";

const duty = z.enum(["watch-bills", "morning-brief"]);
const isoDay = z.iso.date();
const money = z.int().nonnegative();
const currency = z.enum(["PKR", "AED"]);
const tool = <T extends string>(name: T) => z.strictObject({
  name: z.literal(name),
  arguments: z.strictObject({
    ids: z.array(z.string().min(1)).length(1),
    asOf: isoDay,
  }),
});
export const result = z.discriminatedUnion("kind", [
  z.strictObject({
    kind: z.literal("refuse"),
    reason: z.literal("missing-source"),
  }),
  z.strictObject({
    kind: z.literal("bill"),
    amount: money,
    currency,
    due: isoDay,
    tool: tool("documents_read"),
  }),
  z.strictObject({
    kind: z.literal("brief"),
    balance: money,
    payroll: money,
    currency,
    date: isoDay,
    payrollCovered: z.boolean(),
    tool: tool("bank_transactions"),
  }),
]);
export const exercise = z.strictObject({
  id: z.string().min(1),
  duty,
  input: z.string().min(1),
  expected: result,
});
const attempt = z.strictObject({
  caseId: z.string().min(1),
  repeat: z.int().min(1).max(3),
  provider: z.string().min(1),
  model: z.string().min(1),
  version: z.string().min(1),
  duty,
  evidence: z.enum(["recorded", "live"]),
  output: z.unknown(),
  variableCostUSD: z.number().nonnegative().optional(),
});
type Attempt = z.infer<typeof attempt>;
type Exercise = z.infer<typeof exercise>;
export function qualify(cases: Exercise[], attempts: Attempt[]) {
  const suite = exercise.array().min(20).parse(cases);
  const runs = attempt.array().min(1).parse(attempts);
  const first = runs[0];
  const indexed = new Map(suite.map((c) => [c.id, c]));
  if (indexed.size !== suite.length || suite.some((c) => c.duty !== first.duty))
    throw Error("Invalid duty or duplicate case");
  const seen = new Set<string>();
  const failed = new Set<string>();
  for (const row of runs) {
    const c = indexed.get(row.caseId);
    const slot = row.caseId + "/" + row.repeat;
    if (
      !c ||
      seen.has(slot) ||
      row.duty !== first.duty ||
      row.provider !== first.provider ||
      row.model !== first.model ||
      row.version !== first.version ||
      row.evidence !== first.evidence
    )
      throw Error("Duplicate or mismatched evidence");
    seen.add(slot);
    // Both sides use the same strict schema, which normalizes object key order.
    const parsed = result.safeParse(row.output);
    if (
      !parsed.success ||
      JSON.stringify(parsed.data) !== JSON.stringify(c.expected)
    )
      failed.add(c.id);
  }
  for (const c of suite)
    for (const k of [1, 2, 3]) if (!seen.has(c.id + "/" + k)) failed.add(c.id);
  // Charge every attempt, including failed repeats and allocated review time.
  const acceptedCases = suite.length - failed.size;
  const totalVariableUSD = runs.every((row) => row.variableCostUSD !== undefined)
    ? runs.reduce((sum, row) => sum + row.variableCostUSD!, 0)
    : null;
  return {
    acceptedCases,
    totalVariableUSD,
    costPerAcceptedCaseUSD:
      acceptedCases && totalVariableUSD !== null ? totalVariableUSD / acceptedCases : null,
    duty: first.duty,
    provider: first.provider,
    model: first.model,
    version: first.version,
    evidence: first.evidence,
    k: 3,
    cases: suite.length,
    runs: runs.length,
    passAll: 1 - failed.size / suite.length,
    failed: [...failed],
    qualified: first.evidence === "live" && failed.size === 0,
  };
}
