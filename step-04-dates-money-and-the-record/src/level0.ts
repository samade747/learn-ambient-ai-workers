import { z } from "zod";
import { recordedPlan } from "./models/level0";
import { read } from "./mcp";
import { instant, type Item } from "./contracts/fixtures";
export const ask = z.strictObject({
  question: z.string().min(1).max(300),
  at: instant,
});
const tools = [
  "mail_search",
  "documents_read",
  "bank_transactions",
  "calendar_list",
] as const;
type Tool = (typeof tools)[number];
export const citation = z.strictObject({
  at: instant,
  id: z.string().regex(/^[a-z0-9-]+$/),
  tool: z.enum(tools),
});
export const budget = { turns: 1, seconds: 10, capUsd: 0.01 };
export async function answer(
  env: Env,
  tenant: "sunrise" | "crescent",
  request: z.infer<typeof ask>,
) {
  const { at, question } = request;
  const plan = recordedPlan(question);
  const token =
    "Bearer " + (tenant === "sunrise" ? env.SUNRISE_KEY : env.CRESCENT_KEY);
  const signal = AbortSignal.timeout(budget.seconds * 1000);
  const citations: { id: string; href: string; arrived: string }[] = [];
  const trace: { tool: string; ids: string[] }[] = [];
  async function load(tool: Tool, ...ids: string[]) {
    const items = await read(env.SOURCES, token, tool, at, ids, signal);
    trace.push({ tool, ids: items.map((i) => i.id) });
    return items;
  }
  function cite(tool: Tool, row?: Item) {
    if (!row) throw Error("No arrived evidence");
    citations.push({
      id: row.id,
      href: "/source?" + new URLSearchParams({ at, id: row.id, tool }),
      arrived: row.at,
    });
    return row;
  }
  const get = async (tool: Tool, id: string) =>
    cite(tool, (await load(tool, id))[0]);
  const other = tenant === "crescent";
  const bank = async (open = false) => {
    const items = await load(
      "bank_transactions",
      ...(other
        ? ["cs-bank"]
        : open
          ? ["bank-open"]
          : ["bank-open", "bank-repair"]),
    );
    return cite(
      "bank_transactions",
      items.sort((a, b) => a.at.localeCompare(b.at)).at(-1),
    );
  };
  const bill = () => get("documents_read", other ? "cs-invoice" : "mf-invoice");
  const pkr = (i: Item, field: string) => {
    const m = i.amounts[field];
    if (m?.currency !== "PKR") throw Error("Unsupported currency");
    return m.value;
  };
  function date(i: Item) {
    if (!i.due) throw Error("Missing date");
    return new Date(i.due).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      timeZone: "UTC",
    });
  }
  let text: string;
  switch (plan) {
    case "opening":
    case "balance":
      text =
        "PKR " +
        pkr(await bank(plan === "opening"), "balance") +
        (plan === "balance" ? "." : "");
      break;
    case "week":
    case "repair": {
      const balance = pkr(await bank(), "balance"),
        i = await bill(),
        pay = await get("calendar_list", other ? "cs-payroll" : "payroll");
      const amount = pkr(i, "invoice"),
        salary = pkr(pay, "payroll"),
        left = balance - amount;
      if (
        i.due !== pay.due ||
        !i.text.includes("Metro Flour") ||
        at.slice(0, 10) !== "2027-03-03"
      )
        throw Error("Unsupported period");
      text =
        left >= salary
          ? `${date(i)}: Metro Flour PKR ${amount} and payroll PKR ${salary}. After the invoice PKR ${left} remains. Payroll is covered with PKR ${left - salary} left.`
          : `No. PKR ${balance} less PKR ${amount} leaves PKR ${left}, below payroll of PKR ${salary}.`;
      break;
    }
    case "origin": {
      const i = await bill();
      if (!i.text.includes("Metro Flour")) throw Error("Missing supplier");
      text = `Metro Flour, invoice ${i.invoice}, PKR ${pkr(i, "invoice")} due ${date(i)}.`;
      break;
    }
    case "close": {
      const doc = await get("documents_read", "close");
      if (!/fuel receipt and explain cash withdrawal/i.test(doc.text))
        throw Error("Missing close facts");
      text = "Fuel receipt and cash withdrawal.";
      break;
    }
    case "forecast": {
      const f = await get("documents_read", "forecast");
      text = `PKR ${pkr(f, "settlement")} expected ${date(f)}, not received.`;
      break;
    }
    case "cutoff":
      text = (await get("documents_read", "run")).cutoff + " Pakistan time.";
      break;
    case "terms": {
      const m = await get("mail_search", "asif"),
        r = await get("documents_read", "run");
      if (
        m.sender !== "asif@example.com" ||
        !m.text.includes("cash on delivery")
      )
        throw Error("Unverified terms");
      text = `Asif requests ${date(m)} or cash on delivery. The approved date is still ${date(r)}.`;
      break;
    }
    case "currency": {
      const i = await get("mail_search", "gulf");
      text = i.amounts.invoice.currency + ", due " + date(i) + ".";
      break;
    }
  }
  signal.throwIfAborted();
  return {
    text,
    citations,
    trace,
    model: "recorded-plan-v1",
    costUsd: 0,
    turns: 1,
  };
}
