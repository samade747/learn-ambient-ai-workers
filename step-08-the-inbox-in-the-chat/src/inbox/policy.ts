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
const version = { seq: z.int().nonnegative(), rev: z.int().positive() };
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
