import { it, expect } from "vitest";
import { identity } from "../src/contracts/identity";
import { answer } from "../src/level0";
import routes from "../src/routes";
import cases from "../evals/cases/reference-day/level0.json";

const { at, question } = cases[0];
const keys = { SUNRISE_KEY: crypto.randomUUID(), CRESCENT_KEY: crypto.randomUUID() };
const request = () => new Request("https://test.invalid/ask", {
  method: "POST",
  headers: { Authorization: "Bearer " + keys.SUNRISE_KEY },
  body: JSON.stringify({ at, question }),
});

it("does not assign a tenant for shared credentials", () => {
  expect(identity(request(), { ...keys, CRESCENT_KEY: keys.SUNRISE_KEY })).toBeUndefined();
});

it("fails closed without a database outside LAB_TEST", async () => {
  expect((await routes.fetch(request(), keys as Env)).status).toBe(503);
});

for (const [label, patch] of Object.entries({
  private: { private: true },
  future: { at: "2027-03-03T08:30:00+05:00" },
  unrelated: { id: "cs-bank" },
  wrongCurrency: { amounts: { balance: { currency: "AED", value: 210000 } } },
})) {
  it("rejects " + label + " evidence from a faulty source", async () => {
    const row = { at, id: "bank-open", file: "bank-open.csv", kind: "bank",
      text: "Opening balance", amounts: { balance: { currency: "PKR", value: 210000 } }, ...patch };
    const SOURCES = { fetch: async () => Response.json({
      result: { structuredContent: { items: [row] } }
    }) };
    await expect(answer({ ...keys, SOURCES } as unknown as Env, "sunrise", {question, at}))
      .rejects.toThrow(/source boundary|Unsupported currency/);
  });
}
