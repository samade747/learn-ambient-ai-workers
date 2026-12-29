import { z } from "zod";
export const headline = {
  title: "A decision is waiting in your private inbox",
  link: "https://ambient-step-08-worker.aiagentixz.workers.dev/desk",
};
export const allowed = (v: unknown) =>
  z
    .strictObject({
      title: z.literal(headline.title),
      link: z.literal(headline.link),
    })
    .safeParse(v).success;
export const mayWrite = (r: string) => r === "owner";
export const keys = (off: string[], source: string) => !off.includes(source);
const version = { task: z.string().min(1).max(512), seq: z.int().nonnegative(), rev: z.int().positive() };
export const action = z.union([
  z.strictObject({
    ...version,
    op: z.literal("edit"),
    text: z.string().trim().min(1).max(800),
  }),
  z.strictObject({
    ...version,
    op: z.enum(["disconnect", "reconnect"]),
    source: z.enum(["mail", "documents", "calendar", "bank"]),
  }),
  z.strictObject({
    ...version,
    op: z.literal("narrow"),
    supplier: z
      .string()
      .regex(/^[a-z0-9-]{1,60}$/)
      .refine((s) => s !== "all"),
  }),
  z.strictObject({ ...version, op: z.literal("confirm"), token: z.uuid() }),
  z.strictObject({ ...version, op: z.enum(["pause", "resume", "decline"]) }),
]);
export type Review = {
  draft?: string;
  declined?: boolean;
  rev?: number;
  log?: string[];
};
export function project(
  role: string,
  rows: any[],
  review: Review,
  note?: string,
  blocked = false,
) {
  if (!rows.length) return { role, items: [] };
  const last = rows.at(-1),
    current = review.rev === undefined || review.rev === last.rev ? review : {};
  const summary = {
    state: current.declined ? "done" : blocked ? "blocked" : "waiting",
    rev: last.rev,
    title: "Supplier payment review",
  };
  if (!["owner", "accountant"].includes(role))
    return { role, items: [summary] };
  const history = rows.map(({ rev, body }) => ({
    rev,
    cash: body.cash,
    reserve: body.reserve,
    sources: body.sources,
    options: body.options,
    withdrawal: body.withdrawal,
    bill: body.bill,
    approvedRun: body.approvedRun, currency: body.currency, risk: body.risk,
  }));
  return {
    role,
    items: [
      {
        ...summary,
        history,
        draft:
          current.draft ??
          last.body.options
            .find((x: any) => x.action?.startsWith("Draft:"))
            ?.action.slice(7) ??
          "",
        log: review.log ?? [],
        ...(role === "owner" && note ? { personal: note } : {}),
      },
    ],
  };
}

import type { State } from "../duties/index";
export function groupBills(rows: any[]) {
  const groups = new Map<string,any[]>();
  for (const row of rows) {
    if (!groups.has(row.task)) groups.set(row.task, []);
    groups.get(row.task)!.push(row);
  }
  for (const revisions of groups.values()) revisions.sort((a,b)=>a.rev-b.rev);
  return groups;
}
export function workList(role:string, groups:ReturnType<typeof groupBills>, data:State, note?:string, brief?:any) {
  const items: any[] = [];
  const blocked = !!data.disconnected?.length || data.current.bills?.status !== "active";
  const visible = role==="owner" || role==="accountant";
  function add(id:string,item:any) {
    items.push(visible ? {...item,id} : {state:item.state,rev:item.rev,title:"Work item"});
  }
  for (const [task,rows] of groups) {
    const last=rows.at(-1).body;
    let parts:string[]=[];
    try {const key=JSON.parse(task);if(Array.isArray(key))parts=key;}catch{/* non-invoice key */}
    const supplier=last.supplier ?? parts[0], invoice=last.invoice ?? parts[1];
    const title=[supplier,invoice].filter(Boolean).join(" · ") || "Supplier payment review";
    const item=project(role,rows,data.reviews?.[task] ?? {},note,blocked).items[0];
    add(task,{...item,title,kind:"bill"});
  }
  if (brief && role==="owner") add("brief",{kind:"brief",title:"Morning brief",state:"done",rev:1,
    detail:brief.open, sources:brief.sources, figures:[
      ["Opening balance",brief.balance],["Payroll",brief.payroll],["Invoice due "+brief.due,brief.invoice]
    ],currency:brief.currency});
  for(const t of data.tasks){
    const e=data.seen[t.id.slice(t.duty.length+1)];
    if(!e || e.source==="private" || (role!=="owner" && (e.source==="calendar" || t.duty==="brief")))continue;
    const paused=data.current[t.duty]?.status!=="active" || data.disconnected?.includes(e.source);
    add("event:"+t.id,{kind:"event",title:e.supplier+" · "+e.kind+" · "+e.id,rev:t.version,
      state:e.answered?"done":paused?"blocked":t.delivery==="brief"?"running":"waiting",
      detail:[e.date,e.text].filter(Boolean).join(" · "),sources:[e.source,e.id],
      figures:e.amount===undefined?[]:[["Amount",e.amount]],currency:"PKR"});
  }
  return {role,items};
}
