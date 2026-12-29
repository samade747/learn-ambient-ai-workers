import { policy } from "../alerts/rules";
import { z } from "zod";
import { discover } from "./discover";
const templates: Record<string, [string, string[], string[]]> = {
  bills: [
    "Watch bills and prepare options",
    ["documents", "mail", "bank"],
    ["invoice", "terms"],
  ],
  brief: [
    "Prepare a private morning brief",
    ["mail", "bank", "calendar", "documents"],
    ["weekday"],
  ],
  missing: [
    "Draft requests for missing evidence",
    ["documents", "mail"],
    ["missing"],
  ],
  close: [
    "Remind before close and resume on review",
    ["calendar", "documents"],
    ["approval", "answer", "reminder"],
  ],
  review: ["Review large bills in payroll week", ["documents"], ["invoice"]],
};
export function template(
  id: string,
  owner: string,
  by: string,
  scope = "all",
  evidence: string[] = [],
) {
  const kind = id.startsWith("review-") ? "review" : id;
  if (!Object.hasOwn(templates, kind)) throw Error("Unknown duty");
  const [action, sources, events] = templates[kind];
  return {
    id,
    owner,
    action,
    scope,
    sources,
    events,
    schedule: id === "brief" ? "07:30" : "on event",
    deadline: id === "close" ? "2027-03-05" : "before due date",
    quiet: "22:00–07:00 PKT",
    interruption: policy(id),
    approval: "Ask before paying or sending",
    stop: "until cancelled",
    level: 1,
    budget: 10,
    version: 1,
    status: "proposed",
    next: "active",
    proposedBy: by,
    evidence,
    token: crypto.randomUUID(),
  };
}
export type Duty = ReturnType<typeof template>;
export type State = {
  disconnected?: string[];
  review?: import("../inbox/policy").Review;
  reviews?: Record<string, import("../inbox/policy").Review>;
  reviewsByStream?: Record<string,Record<string,import("../inbox/policy").Review>>;
  current: Record<string, Duty>;
  pending: Record<string, Duty>;
  declined: Record<string, string>;
  tasks: { id: string; duty: string; version: number; delivery: string }[];
  seen: Record<string, Event>;
  stats: { made: number; accepted: number; declined: number };
  notice: string;
};
export const empty = (): State => ({
  current: {},
  pending: {},
  declined: {},
  tasks: [],
  seen: {},
  stats: { made: 0, accepted: 0, declined: 0 },
  notice: "",
});
export function describeDuty(d: Duty) {
  return [
    d.owner +
      ", " +
      d.action +
      " for " +
      d.scope +
      " (" +
      d.id +
      " v" +
      d.version +
      ").",
    d.status === "proposed"
      ? "Proposed by " +
        d.proposedBy +
        " → " +
        d.next +
        ". Reply yes " +
        d.token +
        "."
      : d.status + ".",
    "Watch " + d.sources.join(", ") + " for " + d.events.join(", ") + ".",
    d.schedule === "on event"
      ? "On event."
      : "Weekdays at " + d.schedule + " PKT.",
    "Deadline " + d.deadline + ". Quiet " + d.quiet + ".",
    d.approval +
      ". Level " +
      d.level +
      ", up to " +
      d.budget +
      " tasks per run, " +
      d.stop +
      ".",
    d.evidence.length ? "Evidence " + d.evidence.join(", ") : "",
  ]
    .join(" ")
    .trim();
}
const name = z
  .string()
  .regex(/^[a-z0-9-]{1,80}$/)
  .refine((x) => !Object.hasOwn(Object.prototype, x));
export const event = z.strictObject({
  id: name,
  source: z.enum(["documents", "mail", "bank", "calendar", "private"]),
  kind: name,
  supplier: name.refine((x) => x.length <= 60),
  date: z.iso.date(),
  amount: z.int().nonnegative().optional(),
  answered: z.boolean().optional(),
  text: z.string().max(500).optional(),
  time: z.iso.time({ precision: -1 }).optional(),
});
export type Event = z.infer<typeof event>;
export function step(
  previous: State,
  input: unknown,
  role: string,
  owner: string,
  today: string,
) {
  const s = structuredClone(previous);
  for (const d of [...Object.values(s.current), ...Object.values(s.pending)]) {
    d.interruption ??= policy(d.id);
    d.quiet = d.interruption.quiet;
  }
  s.notice = "";
  if (role === "feed") {
    const { events } = z
      .strictObject({ events: z.array(event).max(100) })
      .parse(input);
    discover(s, events, owner, today);
    return s;
  }
  if (!["owner", "accountant"].includes(role))
    throw Error("Owner identity required");
  const raw = z
    .strictObject({ text: z.string().max(150) })
    .parse(input)
    .text.trim()
    .toLowerCase();
  const phrases: Record<string, string> = {
    "watch my bills": "start bills",
    "prepare my morning brief": "start brief",
    "chase missing receipts": "start missing",
    "keep the close moving": "start close",
  };
  const text = Object.hasOwn(phrases, raw)
    ? phrases[raw]
    : raw
        .replace(/^move my morning brief to (\d\d:\d\d)$/, "time brief $1")
        .replace(/^watch only ([a-z0-9-]+) bills$/, "only bills $1")
        .replace(/^(pause|resume|cancel) my (bills|brief|close)$/, "$1 $2");
  const [op, id, arg] = text.split(" ");
  const reply =
    /^(yes|decline) ([a-f0-9-]+)(?: until (\d{4}-\d\d-\d\d))?$/.exec(text);
  if (reply) {
    const d = Object.values(s.pending).find((x) => x.token === id);
    if (!d || role !== "owner" || owner !== d.owner)
      throw Error("Owner and current proposal required");
    if (op === "yes" && !reply[3]) {
      d.status = d.next;
      s.current[d.id] = d;
      if (d.evidence.length && !previous.current[d.id]) s.stats.accepted++;
      s.notice = d.id + " is " + d.status;
    } else if (
      op === "decline" &&
      reply[3] &&
      z.iso.date().parse(reply[3]) > today
    ) {
      s.declined[d.id] = reply[3];
      if (d.evidence.length && !previous.current[d.id]) s.stats.declined++;
      s.notice = "Declined until " + reply[3];
    } else throw Error("Use yes TOKEN or decline TOKEN until YYYY-MM-DD");
    delete s.pending[d.id];
    return s;
  }
  name.parse(id);
  const current = s.current[id],
    base = s.pending[id] ?? current;
  if (!base && /^start (brief|bills|missing|close)$/.test(text)) {
    s.pending[id] = template(id, owner, role);
  } else {
    if (
      (s.pending[id] && current) ||
      !base ||
      current?.status === "cancelled" ||
      base.owner !== owner
    )
      throw Error("Unknown or cancelled duty");
    const d = {
      ...base,
      token: crypto.randomUUID(),
      version: (current?.version ?? 0) + 1,
      status: "proposed",
      proposedBy: role,
    };
    if (/^(pause|resume|cancel) [a-z0-9-]+$/.test(text) && current) {
      if (
        (op === "resume" && current.status !== "paused") ||
        (op === "pause" && current.status !== "active")
      )
        throw Error("Invalid status");
      d.next =
        op === "pause" ? "paused" : op === "resume" ? "active" : "cancelled";
    } else if (/^only [a-z0-9-]+ [a-z0-9-]+$/.test(text))
      d.scope = name.parse(arg);
    else if (/^time brief (0[7-9]|1\d|20):[0-5]\d$/.test(text))
      d.schedule = arg;
    else if (
      /^deadline close \S+$/.test(text) &&
      role === "accountant" &&
      z.iso.date().parse(arg) >= today
    )
      d.deadline = arg;
    else throw Error("Clarify scope, time or status");
    s.pending[id] = d;
  }
  s.notice = describeDuty(s.pending[id]);
  return s;
}
