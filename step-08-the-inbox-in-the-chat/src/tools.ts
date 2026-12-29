import { obj, str } from "@earendil-works/pi-schema";
import type { ToolRegistration } from "@earendil-works/pi-durable";
import { accounting } from "./accounting";
import type { Ledger } from "./ledger";

const Invoice = obj({ invoice: str() });
export const Approval = obj({ invoice: str(), amount: str() });
type Tool = ToolRegistration<typeof Invoice>;
export const reply = (text: string) => ({
  output: [{ type: "text" as const, text }],
});

export function matched(id: string) {
  const i = accounting.invoice(id);
  const po = i && accounting.purchaseOrder(i.po);
  return po?.open && po.supplier === i?.supplier && i?.amount === po.amount
    ? i
    : undefined;
}

export function tools(
  ledger: DurableObjectStub<Ledger>,
  ctx: DurableObjectState,
  release: () => string,
  reviews: import("./approvals").Reviews,
  co: ReturnType<typeof import("./coordinator").shared>,
) {
  const lookup: Tool = {
    name: "lookup_invoice",
    description: "Read an invoice and check the ledger.",
    parameters: Invoice,
    replay: "safe",
    async execute({ invoice }) {
      const i = accounting.invoice(invoice);
      if (!i) return reply("not found: " + invoice);
      if (await ledger.isPosted(invoice))
        return reply("already posted: " + invoice);
      return reply(`${invoice}: ${i.supplier}, $${i.amount}, ${i.po}`);
    },
  };
  const match: Tool = {
    name: "match_po",
    description: "Compare supplier and amount against the open PO.",
    parameters: Invoice,
    replay: "safe",
    async execute({ invoice }) {
      const i = matched(invoice);
      if (!i) return reply("mismatch: " + invoice);
      return reply(
        Number(i.amount) > 500
          ? "matched; approval needed (over $500)"
          : `matched to ${i.po}; no approval needed`,
      );
    },
  };
  const post: Tool = {
    name: "post_invoice",
    description: "Post one eligible invoice to Brightline's test ledger.",
    parameters: Invoice,
    replay: "safe",
    async execute({ invoice }, api, context) {
      const i = matched(invoice);
      if (
        !i ||
        (Number(i.amount) > 500 && !reviews.approved(invoice, i.amount))
      )
        return reply("blocked");
      const key = await api.memo("post.key", "brightline:" + invoice, context);
      const holder = await api.memo("holder", crypto.randomUUID(), context);
      const resource = "supplier:" + i.supplier;
      if (!(await co.lock(resource, holder)).ok)
        return { kind: "sleep", until: api.now() + 2000 };
      if (await co.isRevoked()) {
        await co.unlock(resource, holder);
        return reply("refused: the worker is revoked; nothing was posted");
      }
      const result = await ledger.post(key, invoice, release());
      if (await ledger.takeCrash())
        ctx.abort("crash after post (npm run crash)");
      await co.unlock(resource, holder);
      return reply(result.posted ? "posted" : "already posted");
    },
  };
  return [lookup, match, reviews.tool, post];
}
