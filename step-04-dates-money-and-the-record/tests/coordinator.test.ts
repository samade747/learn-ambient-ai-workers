import { it, expect } from "vitest";
import { coordinator } from "./recon-helpers";
import { sleep } from "./helpers";
const winners = async (p: Promise<{ ok: boolean }>[]) =>
  (await Promise.all(p)).filter((x) => x.ok).length;
it("grants exactly fifteen reservations", async () => {
  const c = coordinator();
  await c.setBudget(0.15);
  expect(
    await winners(Array.from({ length: 20 }, () => c.reserve(0.01, "call"))),
  ).toBe(15);
  await c.setBudget(20);
});
it("excludes competing holders and ignores a foreign unlock", async () => {
  const c = coordinator();
  expect(await winners(["a", "b"].map((h) => c.lock("supplier:A", h)))).toBe(1);
  await c.unlock("supplier:A", "third");
  expect((await c.lock("supplier:A", "third")).ok).toBe(false);
});
it("switches a release only once", async () => {
  const c = coordinator(),
    old = await c.activeRelease();
  expect(
    await winners(["v2", "v3"].map((v) => c.activateRelease(v, old))),
  ).toBe(1);
});
it("expires abandoned locks", async () => {
  const c = coordinator();
  await c.lock("supplier:B", "dead", 10);
  await sleep(25);
  expect((await c.lock("supplier:B", "alive")).ok).toBe(true);
});
it("pins old conversations and sends stale memory edits to review", async () => {
  const { conversation } = await import("./helpers");
  const c = coordinator(),
    before = await c.activeRelease();
  expect((await conversation("before").status()).release).toBe(before);
  await c.activateRelease("34.2", before);
  expect((await conversation("after").status()).release).toBe("34.2");
  expect((await conversation("before").status()).release).toBe(before);
  const edits = await Promise.all(
    ["A", "B"].map((v) => c.updateMemory("supplier", v, 0)),
  );
  expect(edits.filter((x) => x.ok)).toHaveLength(1);
  expect(edits.find((x) => !x.ok)).toMatchObject({ review: true });
  expect((await c.memory("supplier")).version).toBe(1);
});
it("refuses a model turn when no funds remain", async () => {
  const { conversation, finish } = await import("./helpers");
  const c = coordinator();
  await c.setBudget(0);
  try {
    await conversation("empty").submit("Pay invoice INV-2106", "no-spend");
    expect((await finish("empty", "no-spend")).text).toContain(
      "budget used up",
    );
    expect(await conversation("empty").usage()).toHaveLength(0);
  } finally {
    await c.setBudget(20);
  }
});
