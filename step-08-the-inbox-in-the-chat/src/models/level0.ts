// Recorded language-to-tool plans. Only the plan is replayed. The figures
// and decision are recomputed each time from the authenticated MCP results.
const plans = [
  [/opening balance/i, "opening"],
  [/what is due this week|what do i owe this week/i, "week"],
  [/where did mf-2291/i, "origin"],
  [/close items/i, "close"],
  [/card settlement/i, "forecast"],
  [/cut-off/i, "cutoff"],
  [/changed at metro flour/i, "terms"],
  [/currency.*gulf pack/i, "currency"],
  [/payroll.*repair/i, "repair"],
  [/current balance/i, "balance"],
] as const;
export function recordedPlan(question: string) {
  const match = plans.find(([pattern]) => pattern.test(question));
  if (!match) throw Error("Unsupported recorded question");
  return match[1];
}
