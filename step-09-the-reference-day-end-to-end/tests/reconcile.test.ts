import { bindings } from "./bindings";
import { it, expect } from "vitest";
import { env } from "cloudflare:test";
import {
  startRecon,
  runs,
  review,
  reviewLink,
  introspectWorkflowInstance,
  sql,
  conversation,
  coordinator,
} from "./recon-helpers";
import { ledger, finish, untilWaiting, advance, DAY } from "./helpers";

for (const n of [1, 2, 3, 4, 5, 6, 7])
  it("reconciliation failure case " + n, async () => {
    const id = "recon-acme-2026-11-t" + n;
    await using probe = await introspectWorkflowInstance(env.RECONCILE, id);
    await probe.modify(async (m) => {
      await m.disableRetryDelays();
      if (n === 1)
        await m.mockStepError(
          { name: "clean records" },
          new Error("temporary"),
          2,
        );
      if (n === 4) await m.forceEventTimeout({ name: "wait for review" });
    });
    await startRecon("acme", "2026-11", "t" + n, {
      faults: {
        matchInterruptOnce: n === 2,
        publishFailAfterWrite: n === 5 ? 1 : 0,
      },
      budgetUsd: n === 7 ? 0 : 0.5,
    });
    const link = await reviewLink(id);
    if (n === 6) await coordinator().revoke("pause", "owner");
    if (n !== 4) {
      expect(await review(link, n !== 3, "wrong totals")).not.toHaveProperty(
        "error",
      );
      expect(await review(link, true)).toMatchObject({
        error: "link already used",
      });
    }
    await probe.waitForStatus("complete");
    const status =
      (
        { 3: "rejected", 4: "escalated", 6: "stopped" } as Record<
          number,
          string
        >
      )[n] ?? "published";
    expect(await probe.getOutput()).toMatchObject({
      status,
      ...(n === 3 ? { reason: "rejected by ana.morales: wrong totals" } : {}),
    });
    if (n === 6) await coordinator().unrevoke("owner");
    for (const step of [
      "fetch invoices",
      "fetch purchase orders",
      "clean records",
    ])
      expect(await runs(id, step)).toBe(1);
    expect(await runs(id, "match by rule")).toBe(n === 2 ? 2 : 1);
    expect(await runs(id, "publish report")).toBe(
      n === 5 ? 2 : status === "published" ? 1 : 0,
    );
    expect(
      await sql("select key from publications where key=?", [id + ":publish"]),
    ).toHaveLength(status === "published" ? 1 : 0);
    if (n === 7)
      expect(
        await probe.waitForStepResult({ name: "model on unclear cases" }),
      ).toMatchObject({
        costUsd: 0,
        needsPerson: expect.arrayContaining([
          { id: "INV-A1003", why: "model budget used up" },
        ]),
      });
  });

it("claims once across two conversations and reports progress", async () => {
  await using probe = await introspectWorkflowInstance(
    env.RECONCILE,
    "recon-acme-2026-11",
  );
  const ids = ["one", "two"];
  const answers = await Promise.all(
    ids.map(async (id) => {
      await conversation(id).submit("Reconcile Acme for November", id);
      return (await finish(id, id)).text;
    }),
  );
  expect(answers.filter((t) => t.startsWith("started "))).toHaveLength(1);
  const pid = "recon-acme-2026-11";
  const link = await reviewLink(pid);
  for (const id of ids) {
    await conversation(id).submit(
      "Where is November's reconciliation?",
      "query",
    );
    expect((await finish(id, "query")).text).toContain(
      "waiting_review, report sha256:",
    );
  }
  await review(link, false, "missing receipt");
  await probe.waitForStatus("complete");
  const [row] = await sql(
    "select conversation from processes where process_id=?",
    [pid],
  );
  expect((await finish(row.conversation, pid + ":result")).text).toContain(
    "missing receipt",
  );
});
it("recovers the assignment after a create crash", async () => {
  await ledger().armCrash("after-create");
  await conversation("crash").submit(
    "Reconcile Lahore Foods for November",
    "op",
  );
  await finish("crash", "op");
  const id = "recon-lahore-foods-2026-11";
  await reviewLink(id);
  expect(await runs(id, "fetch invoices")).toBe(1);
  expect(await conversation("crash").outbox()).toContainEqual(
    expect.objectContaining({ eventId: id + ":started", sent: 1 }),
  );
});
it("fires a reminder without disturbing another conversation", async () => {
  await conversation("invoice").submit("Pay invoice INV-2118", "pay");
  await untilWaiting("invoice");
  await conversation("timer").submit(
    "Remind me on Friday if INV-2118 is not paid.",
    "rem",
  );
  await finish("timer", "rem");
  await advance("timer", 3 * DAY);
  const [r] = await conversation("timer").reminders();
  expect(r.fired).toBe(1);
  expect((await finish("timer", r.id + ":due")).text).toContain(
    "still not paid",
  );
  expect((await untilWaiting("invoice")).invoice).toBe("INV-2118");
});
it("deduplicates outbox events and reports a missing record without rebuilding it", async () => {
  const { check, event } = await import("../src/handoff");
  const id = "recon-acme-2026-11";
  await Promise.all([1, 2, 3].map(() => event(bindings, id, "started", {})));
  expect(
    await sql("select * from process_events where event_id=?", [
      id + ":started",
    ]),
  ).toHaveLength(1);
  await sql("delete from processes where process_id=?", [id]);
  expect(await check(bindings, ["2026-11"])).toContain(id + ": missing record");
  expect(
    await sql("select * from processes where process_id=?", [id]),
  ).toHaveLength(0);
});
it("refuses a modified review link and a changed report", async () => {
  const id = "recon-acme-2026-11-changed";
  await using probe = await introspectWorkflowInstance(env.RECONCILE, id);
  await startRecon("acme", "2026-11", "changed");
  const link = await reviewLink(id);
  expect(await review(link + "a", true)).toHaveProperty("error");
  await sql("update processes set report=? where process_id=?", [
    "altered",
    id,
  ]);
  await review(link, true);
  await probe.waitForStatus("complete");
  expect(await probe.getOutput()).toMatchObject({ status: "stopped" });
  expect(await runs(id, "publish report")).toBe(0);
});
it("sends the approval result to the assigning conversation exactly once", async () => {
  const id = "recon-acme-2026-11-notify",
    name = "listener";
  await using probe = await introspectWorkflowInstance(env.RECONCILE, id);
  await startRecon("acme", "2026-11", "notify", { conversation: name });
  const link = await reviewLink(id);
  await review(link, true);
  await probe.waitForStatus("complete");
  expect((await finish(name, id + ":result")).text).toContain(
    id + ": published",
  );
  expect((await conversation(name).usage())[0].calls).toBe(1);
});
