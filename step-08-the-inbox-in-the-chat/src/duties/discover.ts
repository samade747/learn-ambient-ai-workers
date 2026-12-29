import { template, type Event, type State } from "./index";
import { payday } from "../money/index";
const day = 86400000;
function large(e: Event) {
  const gap = (Date.parse(payday(e.date)) - Date.parse(e.date)) / day;
  return (
    e.kind === "invoice" &&
    e.source === "documents" &&
    (e.amount ?? 0) >= 50000 &&
    gap >= 0 &&
    gap < 7
  );
}
export function discover(
  s: State,
  events: Event[],
  owner: string,
  today: string,
) {
  const active = Object.values(s.current).filter((d) => d.status === "active");
  const stopped = Object.values(s.current).filter(
    (d) =>
      d.status === "cancelled" &&
      events.some(
        (e) =>
          d.events.includes(e.kind) &&
          !s.disconnected?.includes(e.source) &&
          d.sources.includes(e.source) &&
          (d.scope === "all" || d.scope === e.supplier),
      ),
  );
  if (stopped.length)
    s.notice = stopped
      .map((d) => d.id + " is cancelled. No new work.")
      .join(" ");
  const watches = (e: Event) =>
    active.filter(
      (d) =>
        !s.disconnected?.includes(e.source) &&
        d.sources.includes(e.source) &&
        (d.scope === "all" || d.scope === e.supplier),
    );
  const spent = new Map<string, number>();
  const fresh = new Set<string>();
  for (const e of events) {
    if (!watches(e).length || e.date > today) continue;
    if (!s.seen[e.id]) {
      fresh.add(e.id);
      s.seen[e.id] = e;
    } else if (e.answered) s.seen[e.id].answered = true;
  }
  const allowed = Object.values(s.seen).filter((e) => watches(e).length);
  for (const e of allowed) {
    for (const d of watches(e)) {
      const follow =
        d.id === "brief" &&
        e.source === "mail" &&
        e.kind === "question" &&
        !e.answered &&
        Date.parse(today) - Date.parse(e.date) >= 2 * day;
      if (!follow && (!fresh.has(e.id) || !d.events.includes(e.kind))) continue;
      if (d.id.startsWith("review-") && !large(e)) continue;
      if (
        d.id === "brief" &&
        !follow &&
        (e.time !== d.schedule || [0, 6].includes(new Date(e.date).getUTCDay()))
      )
        continue;
      const id = d.id + ":" + e.id,
        n = spent.get(d.id) ?? 0;
      if (n >= d.budget || s.tasks.some((t) => t.id === id)) continue;
      s.tasks.push({
        id,
        duty: d.id,
        version: d.version,
        delivery: d.id === "brief" ? "brief" : "draft",
      });
      spent.set(d.id, n + 1);
    }
  }
  let proposals = 0;
  for (const supplier of new Set(
    allowed.filter(large).map((e) => e.supplier),
  )) {
    if (proposals >= 2) break;
    const id = "review-" + supplier;
    if (s.current[id] || s.pending[id] || s.declined[id] > today) continue;
    const months = new Map(
      allowed
        .filter((e) => e.supplier === supplier && large(e))
        .map((e) => [e.date.slice(0, 7), e.id]),
    );
    const evidence = [2, 1, 0]
      .map((n) => {
        const d = new Date(today.slice(0, 7) + "-01");
        d.setUTCMonth(d.getUTCMonth() - n);
        return months.get(d.toISOString().slice(0, 7));
      })
      .filter((v): v is string => !!v);
    if (evidence.length === 3) {
      s.pending[id] = template(id, owner, "worker", supplier, evidence);
      s.stats.made++;
      proposals++;
    }
  }
}
