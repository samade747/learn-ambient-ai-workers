export function quiet(time: string, range: string) {
  const [a, b] = range.split(" ")[0].split("–");
  return a > b ? time >= a || time < b : time >= a && time < b;
}
export const policy = (duty: string) => ({
  quiet: "22:00–07:00 PKT",
  urgent: duty === "bills" ? ["bank/payroll-failed"] : [],
  interrupt:
    (
      {
        bills: ["message/terms-conflict", "bank/reserve-breach"],
        missing: ["document/evidence-blocked"],
        close: ["calendar/close-blocked"],
      } as Record<string, string[]>
    )[duty] ?? [],
  brief: ["question"],
});
export function decide(
  e: { at: string; source: string; fact: string; task: string },
  rule: ReturnType<typeof policy>,
  vote: boolean,
) {
  const risk = e.source + "/" + e.fact;
  const urgent = rule.urgent.includes(risk);
  const verified = urgent || rule.interrupt.includes(risk);
  const overnight = quiet(e.at.slice(11, 16), rule.quiet);
  const notify = !!e.task && verified && (!overnight || urgent);
  const route = notify
    ? "alert"
    : verified
      ? "defer"
      : rule.brief.includes(e.fact) && vote
        ? "brief"
        : "silent";
  return {
    vote,
    notify,
    urgent,
    overnight,
    route,
    task: notify ? e.task : null,
    reason: verified ? risk : "no verified risk",
  };
}
