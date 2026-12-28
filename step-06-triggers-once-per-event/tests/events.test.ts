import { bindings } from "./bindings";
import { it, expect } from "vitest";
import {
  env,
  SELF,
  createMessageBatch,
  createExecutionContext,
  getQueueResult,
} from "cloudflare:test";
import {
  signed,
  sql,
  conversation,
  reviewLink,
  coordinator,
} from "./recon-helpers";
import worker from "../src/worker";
import { finish } from "./helpers";
const event = {
  eventId: "e1",
  type: "invoice.created" as const,
  client: "acme" as const,
  invoice: "INV-2104",
};
async function deliver(e = event, crash = false) {
  const batch = createMessageBatch("brightline-invoices", [
    { id: crypto.randomUUID(), timestamp: new Date(), attempts: 1, body: e },
  ]);
  const ctx = createExecutionContext();
  await worker.queue(batch, bindings, ctx, crash);
  return getQueueResult(batch, ctx);
}
it("refuses bad signatures and accepts a valid event", async () => {
  expect((await SELF.fetch(await signed({...event,client:"unknown"}))).status).toBe(400);
  expect((await SELF.fetch(await signed(event, "invalid"))).status).toBe(401);
  expect(
    (
      await SELF.fetch(
        await signed({ ...event, eventId: "valid", invoice: "INV-2103" }),
      )
    ).status,
  ).toBe(202);
});
it("recovers after recording and routes once across three deliveries", async () => {
  expect((await deliver(event, true)).retryMessages.length).toBe(1);
  await deliver();
  await deliver();
  await finish("acme-INV-2104", "e1");
  expect(
    await sql("select status from web_events where event_id='e1'"),
  ).toEqual([{ status: "routed" }]);
  expect((await conversation("acme-INV-2104").usage())[0].calls).toBe(4);
});
it("holds on revoke and drains on restore", async () => {
  await coordinator().revoke("test", "owner");
  await deliver({ ...event, eventId: "held", invoice: "INV-2105" });
  expect(
    (await sql("select status from web_events where event_id='held'"))[0]
      .status,
  ).toBe("held");
  const res = await SELF.fetch("http://localhost/coordinator/unrevoke", {
    method: "POST",
    body: '{"by":"owner"}',
  });
  expect(await res.json()).toMatchObject({ released: ["held: routed"] });
  await finish("acme-INV-2105", "held");
});
it("starts the prior month once at 6am Karachi time", async () => {
  const url = "http://localhost/cron?at=2026-12-01T01:00:00Z";
  for (let i = 0; i < 2; i++) expect((await SELF.fetch(url)).ok).toBe(true);
  await reviewLink("recon-lahore-foods-2026-11");
  expect(await sql("select client from processes")).toEqual([
    { client: "lahore-foods" },
  ]);
});
it("blocks direct posts and new reconciliations while revoked", async () => {
  const c = coordinator();
  await c.revoke("test", "owner");
  try {
    for (const [id, text] of [
      ["pay", "Pay invoice INV-2102"],
      ["recon", "Reconcile Acme for November"],
    ]) {
      await conversation(id).submit(text, id);
      expect((await finish(id, id)).text).toContain("revoked");
    }
    expect(
      (await env.LEDGER.getByName("ledger").report()).posts.some(
        (p) => p.invoice === "INV-2102",
      ),
    ).toBe(false);
    expect(
      await sql("select * from processes where client='acme'"),
    ).toHaveLength(0);
  } finally {
    await c.unrevoke("owner");
  }
});
