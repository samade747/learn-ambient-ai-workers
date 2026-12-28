import { it, expect } from "vitest";
import { bindings } from "./bindings";
import { db } from "../src/db";
import { catalog } from "../src/models/catalog";
import { workersAI, gateway } from "../src/models/adapters";
import { createPort, databaseLog, type Adapter } from "../src/models/port";
import { exercise, qualify } from "../src/models/qualify";
import bills from "../evals/cases/qualification/watch-bills.json";
import briefs from "../evals/cases/qualification/morning-brief.json";

const candidate = catalog[0];
const sample = exercise.parse(bills[0]);
const req = {
  tenant: "sunrise",
  duty: sample.duty,
  model: candidate.model,
  input: sample.input,
};
const usage = { input: 10, output: 2 };
const portFor = (a: Adapter, ms = 2000) =>
  createPort(databaseLog(db(bindings)), { "workers-ai": a, openai: a }, [], ms);
it("logs before dispatch and closes the row on invalid output", async () => {
  const database = db(bindings);
  const p = portFor({
    evidence: "recorded",
    async send() {
      const rows = await database.query(
        "SELECT status FROM ambient_step03_requests WHERE status='started'",
      );
      expect(rows.length).toBeGreaterThan(0);
      return { value: { amount: "999" }, usage };
    },
  });
  const r = await p.replay(req);
  expect(r.status).toBe("invalid");
  expect(
    await database.query(
      "SELECT status,cost_usd FROM ambient_step03_requests WHERE request_id=$1",
      [r.id],
    ),
  ).toEqual([{ status: "invalid", cost_usd: 0 }]);
});
it("refuses unqualified routes and denies live traffic in replay", async () => {
  let calls = 0;
  const p = portFor({
    evidence: "live",
    async send() {
      calls++;
      throw Error("unexpected");
    },
  });
  expect((await p.serve(req)).status).toBe("unqualified");
  expect((await p.replay(req)).status).toBe("budget");
  expect(calls).toBe(0);
});
it("logs timeouts even for an adapter that ignores cancellation", async () => {
  const p = portFor(
    { evidence: "recorded", send: () => new Promise(() => {}) },
    10,
  );
  const r = await p.replay(req);
  expect(r.status).toBe("timeout");
  expect(
    await db(bindings).query(
      "SELECT status FROM ambient_step03_requests WHERE request_id=$1",
      [r.id],
    ),
  ).toEqual([{ status: "timeout" }]);
});
it("decodes provider responses with mocked transports and no provider key", async () => {
  const value = sample.expected,
    raw = { prompt_tokens: 10, completion_tokens: 2 },
    signal = new AbortController().signal;
  const first = workersAI({
    async run() {
      return { response: value, usage: raw };
    },
  });
  const second = gateway(
    "0".repeat(32),
    "test",
    crypto.randomUUID(),
    async (_, init) => {
      expect(new Headers(init?.headers).has("Authorization")).toBe(false);
      return Response.json({
        choices: [{ message: { content: JSON.stringify(value) } }],
        usage: raw,
      });
    },
  );
  for (const [adapter, c] of [
    [first, catalog[0]],
    [second, catalog[2]],
  ] as const)
    expect(await adapter.send(c, sample.input, signal)).toEqual({
      value,
      usage,
    });
});
for (const c of catalog)
  for (const data of [bills, briefs]) {
    const suite = exercise.array().parse(data);
    it(
      c.model +
        " / " +
        suite[0].duty +
        " validates the replay harness without promoting",
      async () => {
        const recorded: Adapter = {
          evidence: "recorded",
          async send(_, input) {
            return {
              value: suite.find((item) => item.input === input)?.expected,
              usage,
            };
          },
        };
        const p = portFor(recorded);
        const attempts = [];
        for (const item of suite)
          for (const repeat of [1, 2, 3]) {
            const reply = await p.replay({
              ...req,
              model: c.model,
              duty: item.duty,
              input: item.input,
            });
            if (reply.status !== "accepted") throw Error(reply.status);
            attempts.push({
              provider: c.provider,
              model: c.model,
              version: c.version,
              caseId: item.id,
              duty: item.duty,
              repeat,
              output: reply.value,
              evidence: "recorded" as const,
            });
          }
        const record = qualify(suite, attempts);
        console.log("QUAL03 " + JSON.stringify(record));
        expect(record).toMatchObject({
          runs: 60,
          qualified: false,
          passAll: 1,
        });
      },
      20000,
    );
  }
