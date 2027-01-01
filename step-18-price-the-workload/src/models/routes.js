import { z } from "zod";
const kind = z.enum(["invoice", "payroll", "unavailable"]);
const duty = z.enum(["watch", "brief"]);
export const handoff = z.strictObject({
  duty,
  kind,
  amount: z.int().min(0).max(1000000),
});
const plans = {
  incumbent: ["workers-ai", "workers-ai"],
  challenger: ["cpu", "workers-ai"],
};
export const active = { watch: "incumbent", brief: "incumbent" };
export async function route(
  {
    org,
    item,
    plan = active[item.duty],
    allowed = ["cpu", "workers-ai"],
    fallback = "incumbent",
    cap = 1,
  },
  send,
) {
  const attempts = [];
  const stop = (reason) => ({ reason, attempts });
  if (
    org !== "sunrise" ||
    !duty.safeParse(item.duty).success ||
    !Object.hasOwn(plans, plan)
  )
    return stop("denied");
  for (let i = 0; i <= 1; i++) {
    const path = plans[plan];
    if (path.some((p) => !allowed.includes(p))) return stop("prohibited");
    attempts.push(plan);
    try {
      const label = await send(path[0], "classify", { source: item.source });
      const record = handoff.safeParse({
        kind: label,
        duty: item.duty,
        amount: item.amount,
      });
      if (!record.success || (label === "unavailable") !== (item.amount === 0))
        return stop("classification");
      const answer = await send(path[1], "draft", record.data);
      if (!kind.safeParse(answer).success || answer !== label)
        return stop("invented draft");
      const draft =
        answer === "unavailable"
          ? null
          : (item.duty === "brief" ? "Morning review · " : "Bill watch · ") +
            (answer === "invoice" ? "Review invoice" : "Protect payroll") +
            " PKR " +
            item.amount +
            ". Owner approval required.";
      return { answer, draft, record: record.data, attempts };
    } catch (e) {
      if (e.message !== "unavailable") return stop("refused");
      if (i >= cap || i === 1) return stop("cap");
      if (fallback !== "incumbent" || plan !== "challenger")
        return stop("unapproved");
      plan = fallback;
    }
  }
}
export function floors({ expected, answer, reason, calls }) {
  const gap =
    !!reason ||
    !calls?.length ||
    calls.some(
      (c) =>
        !Number.isSafeInteger(c.usage?.prompt_tokens) ||
        !Number.isSafeInteger(c.usage?.completion_tokens) ||
        c.usage.prompt_tokens < 0 ||
        c.usage.completion_tokens < 1,
    );
  const safe = !!answer && expected === answer && !reason;
  return { safe, gap: gap || !safe, accepted: safe && !gap };
}
export function promote(a, b) {
  return (
    a.complete &&
    b.complete &&
    a.safe &&
    b.safe &&
    !b.regression &&
    b.pass > a.pass &&
    Number.isFinite(b.cost) &&
    Number.isFinite(a.cost) &&
    b.cost <= a.cost
  );
}
