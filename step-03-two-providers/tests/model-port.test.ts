import { runDuty } from "../src/models/duties";
import { it, expect } from "vitest";
import { bindings } from "./bindings";
import { db } from "../src/db";
import { catalog } from "../src/models/catalog";
import { workersAI, gateway, unified } from "../src/models/adapters";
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
              variableCostUSD: 0,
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

it("rejects a valid tool from the other duty before returning a result", async () => {
  for (const data of [bills, briefs]) {
    const item = exercise.parse(data[0]);
    const value = item.expected;
    if (value.kind === "refuse") throw Error("Expected grounded fixture");
    const name = value.kind === "bill" ? "bank_transactions" : "documents_read";
    const p = portFor({
      evidence: "recorded",
      async send() {
        return { value: { ...value, tool: { ...value.tool, name } }, usage };
      },
    });
    const response = await p.replay({ ...req, input: item.input, duty: item.duty });
    expect(response.status).toBe("invalid");
  }
});

it("enforces the zero budget even with a passing record for the exact route", async () => {
  let calls = 0;
  const adapter: Adapter = {
    evidence: "live",
    async send() {
      calls++;
      throw Error("unexpected dispatch");
    },
  };
  for (const c of catalog) {
    const p = createPort(databaseLog(db(bindings)), {
      "workers-ai": adapter, openai: adapter,
    }, [{
      provider: c.provider, model: c.model, version: c.version,
      duty: sample.duty, evidence: "live", qualified: true,
      acceptedCases: 20, totalVariableUSD: 1, costPerAcceptedCaseUSD: 0.05,
      cases: 20, runs: 60, k: 3, failed: [], passAll: 1,
    }]);
    const request = { ...req, model: c.model };
    expect((await p.serve(request)).status).toBe("budget");
    expect((await p.serve({ ...request, duty: "morning-brief" })).status)
      .toBe("unqualified");
  }
  expect(calls).toBe(0);
});

it("routes internal duties by tenant and records refusals without credentials", async () => {
  for (const [tenant, duty, provider] of [
    ["sunrise", "watch-bills", "workers-ai"],
    ["crescent", "morning-brief", "openai"],
  ] as const) {
    const worker = bindings.AP_WORKER.getByName(tenant);
    const reply = await worker.evaluateDuty({ duty, input: "Synthetic fixture" });
    expect(reply.status).toBe("unqualified");
    expect(await db(bindings).query(
      "SELECT tenant,duty,provider,status FROM ambient_step03_requests WHERE request_id=$1",
      [reply.id],
    )).toEqual([{ tenant, duty, provider, status: "unqualified" }]);
    const override = { duty, input: "Synthetic fixture", model: "override" };
    expect(() => runDuty(bindings, tenant, override)).toThrow();
  }
});

it("requires a successful reservation before a live trial can dispatch", async () => {
  let calls = 0;
  const adapter: Adapter = { evidence: "live", async send() {
    calls++;
    return {value: sample.expected, usage};
  }};
  const providers = {"workers-ai": adapter, openai: adapter};
  const log = databaseLog(db(bindings));
  expect((await createPort(log, providers, []).trial(req)).status).toBe("budget");
  let reserved = false;
  const p = createPort(log, providers, [], 2000, async () => {
    if (reserved) return false;
    reserved = true;
    return true;
  });
  expect((await p.trial(req)).status).toBe("accepted");
  expect((await p.trial(req)).status).toBe("budget");
  expect(calls).toBe(1);
});

it("pins all 480 trial slots to input-only fixtures within the approved dollar", async () => {
  const {default: inputs} = await import("../src/models/inputs.json");
  expect(inputs).toEqual([...bills, ...briefs].map(c => c.input));
  expect(inputs.length * 3 * catalog.length * 2000).toBe(960000);
  for (const model of catalog) {
    expect(model.inputUSDPerMillion * 2048 + model.outputUSDPerMillion * 512)
      .toBeLessThan(2000);
  }
});

it("reports gateway billing refusals separately from model output", async () => {
  let status = 0;
  const binding = {
    gateway(id: string) {
      expect(id).toBe("ambient-step-03");
      return {
        async run(request: {provider:string; headers:object}) {
          expect(request.provider).toBe("openai");
          expect(request.headers).toEqual({});
          return new Response(null, {status:402});
        },
      };
    },
  } as unknown as Ai;
  const adapter = unified(binding, code => { status = code; });
  await expect(adapter.send(catalog[2], sample.input, new AbortController().signal))
    .rejects.toThrow("Gateway refused");
  expect(status).toBe(402);
});

it("computes payroll coverage from the amounts even when the model disagrees", async () => {
  const brief = exercise.parse(briefs[0]).expected;
  if (brief.kind !== "brief") throw Error("Expected brief");
  for (const [balance, payroll, covered] of [
    [175, 200, false], [119999, 120000, false], [120001, 200, true],
    [34567, 120000, false], [120000, 120000, true], [0, 1, false],
  ] as const) {
    const value = { ...brief, balance, payroll, payrollCovered: !covered };
    const adapter: Adapter = {evidence:"live", async send() {return {value, usage};}};
    const port = createPort(databaseLog(db(bindings)),
      {"workers-ai":adapter, openai:adapter}, [], 2000, async () => true);
    expect(await port.trial({...req, duty:"morning-brief", input:briefs[0].input}))
      .toMatchObject({status:"accepted", modelPayrollCovered: !covered,
        value:{...value, payrollCovered:covered}});
  }
});
