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
for (const c of pending) it.todo(c.key + " " + c.time + " " + c.expect);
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
