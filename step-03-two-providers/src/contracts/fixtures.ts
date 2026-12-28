import { z } from "zod";
export const instant = z.iso
  .datetime({ offset: true })
  .refine((x) => x.endsWith("+05:00"));
const name = z.string().regex(/^[a-z0-9-]+$/);
export const money = z.strictObject({
  value: z.int(),
  currency: z.enum(["PKR", "AED"]),
});
export const item = z
  .strictObject({
    at: instant,
    id: name,
    file: z.string().regex(/^[a-z0-9-]+\.(eml|csv|ics|txt)$/),
    kind: z.enum(["message", "bank", "calendar", "document", "restart"]),
    text: z.string().min(1),
    amounts: z.record(name, money).default({}),
    messageId: z.string().optional(),
    supplier: name.optional(),
    invoice: z.string().optional(),
    due: z.iso.date().optional(),
    cutoff: z.string().optional(),
    private: z.boolean().optional(),
    routine: z.boolean().optional(),
    sender: z.email().optional(),
  })
  .refine((r) => r.kind !== "message" || Boolean(r.messageId && r.sender));
export type Item = z.infer<typeof item>;
export const timeline = z
  .strictObject({
    tenant: z.enum(["sunrise", "crescent"]),
    items: z.array(item).min(1),
  })
  .refine((t) => t.items.every((r, i) => !i || r.at >= t.items[i - 1].at));
const lines = z.array(z.string().min(1));
export const key = z
  .object({
    scenario: name,
    version: z.literal(1),
    tenant: z.enum(["sunrise", "crescent"]),
    events: z.array(z.tuple([z.string(), lines.min(1), z.string()])).min(1),
    notifications: z.array(z.tuple([z.string(), name])),
    tasks: lines,
    forbidden: lines.min(5),
  })
  .passthrough();
export const reference = key.extend({
  owner: z.string(),
  recipient: z.email(),
  currency: z.literal("PKR"),
  draftForbidden: lines.min(5),
  before: z.object({
    options: lines.length(2),
    remaining: z.int(),
    payroll: z.int(),
    covered: z.literal(true),
  }),
  after: z.object({
    options: lines.length(1),
    balance: z.int(),
    remainingThisWeek: z.int(),
    payroll: z.int(),
    covered: z.literal(false),
    mondayBefore: z.int(),
    mondayAfter: z.int(),
  }),
});
