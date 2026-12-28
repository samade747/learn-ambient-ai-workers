import { SELF } from "cloudflare:test";
import { expect, it } from "vitest";
import { conversation, finish, restart, untilWaiting } from "./helpers";

function request(path: string, body?: unknown) {
  return SELF.fetch(
    "http://localhost" + path,
    body === undefined
      ? {}
      : {
          method: "POST",
          body: JSON.stringify(body),
          headers: { "Content-Type": "application/json" },
        },
  );
}
it("replays a crashed call twice with a single release-tagged ledger entry", async () => {
  const before = await (await request("/ledger")).json<{ postCalls: number }>();
  expect((await request("/ledger/crash", {})).ok).toBe(true);
  const operationId = "retry";
  const submit = await request("/c/local/submit", {
    operationId,
    text: "Pay invoice INV-1002",
  });
  expect(submit.ok).toBe(true);

  expect((await finish("local", operationId)).text).toContain("already posted");
  const report = await (
    await request("/ledger")
  ).json<{
    postCalls: number;
    posts: { invoice: string; release: string }[];
  }>();
  expect(report.postCalls - before.postCalls).toBe(2);
  expect(report.posts.filter((p) => p.invoice === "INV-1002")).toEqual([
    expect.objectContaining({ release: "33.1" }),
  ]);
});
it("rejects a spoofed reviewer field and keeps separate conversations isolated", async () => {
  const id = "pending";
  await conversation(id).submit("Pay invoice INV-1001", "hold");
  const { link } = await untilWaiting(id);
  const token = new URL(link).search;
  expect(
    (await request("/approve" + token, { approved: true, reviewer: "nobody" }))
      .status,
  ).toBe(400);
  await restart(id);
  expect((await conversation(id).status()).release).toBe("33.1");
  expect((await conversation("other").status()).approvals).toEqual([]);
  expect(
    (await request("/advance?ms=172800000&conversations=pending", {})).ok,
  ).toBe(true);
  expect((await request("/approve" + token, { approved: true })).status).toBe(
    403,
  );
});
