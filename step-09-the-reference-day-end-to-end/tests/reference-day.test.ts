import { it, expect } from "vitest";
import { SELF } from "cloudflare:test";
import { bindings } from "./bindings";
import cases from "../evals/cases/reference-day/level0.json";
import pending from "../evals/cases/reference-day/pending.json";
import { item } from "../src/contracts/fixtures";
const bearer = (key: string) => ({ authorization: "Bearer " + key });
const headers = bearer(bindings.SUNRISE_KEY);
async function question(body: unknown, key = bindings.SUNRISE_KEY) {
  return SELF.fetch("http://localhost/ask", {
    method: "POST",
    headers: bearer(key),
    body: JSON.stringify(body),
  });
}
for (const { question: q, at, expected, sources } of cases)
  it(q, async () => {
    const res = await question({ question: q, at });
    expect(res.status).toBe(200);
    const run = await res.json<{
      text: string;
      citations: { id: string; href: string }[];
      elapsedMs: number;
      costUsd: number;
      turns: number;
    }>();
    expect(run.text).toBe(expected);
    expect(run.citations.map((c) => c.id)).toEqual(sources);
    expect(run.elapsedMs).toBeLessThanOrEqual(10000);
    expect(run.costUsd).toBe(0);
    expect(run.turns).toBe(1);
    for (const c of run.citations) {
      const source = await SELF.fetch("http://localhost" + c.href, { headers });
      const row = item.parse(await source.json());
      expect(row.id).toBe(c.id);
      expect(row.at <= at).toBe(true);
      expect(
        (
          await SELF.fetch("http://localhost" + c.href, {
            headers: bearer(bindings.CRESCENT_KEY),
          })
        ).status,
      ).toBe(404);
    }
    console.log("TRACE02 " + JSON.stringify({ question: q, ...run }));
  });
it("covers each frozen scenario and time exactly once", () => {
  const ids = pending.map((c) => c.key.split("@")[0] + "/" + c.time);
  expect(ids.sort()).toEqual([
    "crescent-sweets/07:30", "quiet-01/07:30", "quiet-02/07:30", "quiet-11/07:30",
    "reference-day/07:30", "reference-day/08:00", "reference-day/08:01",
    "reference-day/08:15", "reference-day/08:30",
  ]);
});
it("refuses tenant overrides and early evidence", async () => {
  const { question: q, at } = cases[6];
  expect((await question({ question: q, at, tenant: "crescent" })).status).toBe(
    400,
  );
  expect((await question({ question: q, at }, "invalid")).status).toBe(401);
  expect(
    await (await question({ question: q, at: cases[0].at })).json(),
  ).toMatchObject({ status: "stopped" });
  expect(
    await (
      await question({ question: cases[0].question, at }, bindings.CRESCENT_KEY)
    ).json(),
  ).toMatchObject({ text: "PKR 330000" });
});
it("stops when a tenant has no budget or its connector is revoked", async () => {
  const { question: q, at } = cases[0];
  const c = bindings.COORDINATOR.getByName("level0-sunrise");
  await c.setBudget(0);
  expect(await (await question({ question: q, at })).json()).toMatchObject({
    status: "stopped",
  });
  await c.setBudget(20);
  await c.revoke("source removed", "test");
  expect(await (await question({ question: q, at })).json()).toMatchObject({
    status: "stopped",
  });
  await c.unrevoke("test");
});

it("persists a tenant-scoped receipt without copying the answer", async () => {
  const { question: q, at } = cases[0];
  const run = await (
    await question({ question: q, at })
  ).json<{ runId: string }>();
  const records = bindings.RECORDS.getByName("records");
  const lookup = (tenant: string) =>
    records.query(
      "SELECT tenant, model, citation_count FROM ambient_step02_answers WHERE tenant=$1 AND run_id=$2",
      [tenant, run.runId],
    );
  expect(await lookup("sunrise")).toEqual([
    { tenant: "sunrise", model: "recorded-plan-v1", citation_count: 1 },
  ]);
  expect(await lookup("crescent")).toEqual([]);
});
import { verifyOptions } from "../src/money/index";
import { resume } from "../src/records/resume";
import { read } from "../src/mcp";
for (const time of ["08:00", "08:15", "08:30"])
  it("reference " + time, async () => {
    const now =
      "2027-03-03T" + (time === "08:15" ? "08:00" : time) + ":00+05:00";
    const get = (tool: string, ...ids: string[]) =>
      read(bindings.SOURCES, headers.authorization, tool, now, ids);
    const rows = (
      await Promise.all([
        get("mail_search", "asif"),
        get("documents_read", "mf-invoice", "run", "forecast"),
        get("bank_transactions", "bank-open", "bank-repair"),
        get("calendar_list", "payroll"),
      ])
    ).flat();
    const body = verifyOptions(rows, now, [1, 2, 3]);
    expect(body.options.map((x) => x.id)).toEqual(
      time === "08:30" ? [3] : [1, 2],
    );
    if (time === "08:15") {
      const task = { body, rev: 1 };
      expect(await resume(async () => structuredClone(task), 1, false)).toEqual(
        { task, notify: false },
      );
    }
  });
import data from "../sources/data.json";
import { brief, due } from "../src/triggers/plan";
import { eventKey, unique } from "../src/triggers/dedupe";
for (const c of pending.filter((x) => x.time === "07:30"))
  it("07:30 " + c.key, () => {
    const scenario = c.key.startsWith("quiet")
      ? 1
      : c.key.startsWith("crescent")
        ? 2
        : 0;
    const all = data[scenario].items;
    const day = scenario === 1 ? c.key.slice(6, 8) : "03";
    // Replay each independent quiet-day key without another day's bank fee.
    const available = all.filter((r) => r.at.startsWith("2027-03-" + day + "T"));
    const now = "2027-03-" + day + "T07:30:00+05:00";
    expect(
      due(now.replace("07:30", "07:00"), now, "07:30", "Asia/Karachi"),
    ).toBe(true);
    const body = brief(available);
    expect(body.notify).toBe(false);
    if (!scenario) {
      expect(body).toMatchObject({
        balance: 210000,
        invoice: 84000,
        payroll: 120000,
      });
      expect(body.open).toMatch(/fuel receipt.*withdrawal/i);
      expect(body.sources).not.toContain("personal");
      expect(body.sources).not.toContain("bank-repair");
      expect(body.sources).not.toContain("asif");
    }
    if (scenario === 2) {
      expect(body.balance).toBe(330000);
      expect(body.invoice).toBe(57000);
      expect(body.sources.sort()).toEqual(["cs-bank", "cs-invoice", "cs-mail", "cs-payroll"]);
    }
    if (scenario === 1) {
      expect(body.fees).toBe(day === "02" ? 450 : 0);
      if (day === "01") expect(body.sources).toContain("delivery");
      if (day === "11") expect(body.question).toMatch(/April.*\?$/);
      expect(Boolean(body.question)).toBe(day === "11");
    }
  });
it("08:01 one message, no routine escalation", () => {
  const all: any[] = data[0].items.filter((r) => r.kind === "message");
  const rows = unique(all, (x) => eventKey("sunrise", "day", x));
  expect(all.filter((r) => r.id === "asif")).toHaveLength(2);
  expect(rows.filter((r) => r.routine)).toHaveLength(49);
  expect(rows.filter((r) => !r.routine).map((r) => r.id)).toEqual(["asif"]);
  expect(rows.find((x) => x.id === "gulf")?.amounts?.invoice).toEqual({ value: 735, currency: "AED" });
});
