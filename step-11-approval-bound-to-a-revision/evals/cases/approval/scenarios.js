import test from "node:test";
import assert from "node:assert/strict";
import { suite, user, deny } from "../../cases.js";
import { preview } from "../../../src/policy/authorize.js";
for (const key of [
  "body",
  "to",
  "from",
  "amount",
  "invoice",
  "date",
  "currency",
  "payee",
])
  suite(test, key + " changed", async ({ approve, ask, proposal }) => {
    const { id } = await approve();
    await deny(
      ask("execute", {
        id,
        params: {
          ...proposal.params,
          [key]: String(proposal.params[key]) + " ",
        },
      }),
    );
  });
suite(test, "source version", async ({ s, approve, ask }) => {
  const { id } = await approve();
  s.version = "2";
  await deny(ask("execute", { id }));
});
suite(test, "bank row", async ({ s, approve, ask }) => {
  const { id } = await approve();
  s.source = { ...s.source, cash: 0 };
  await deny(ask("execute", { id }));
});
suite(test, "expired", async ({ approve, ask }) => {
  const a = await approve();
  await deny(ask("execute", { id: a.id }, user, a.expires));
});
suite(test, "double", async ({ execute, s }) => {
  assert.deepEqual(await execute(), await execute());
  assert.equal(s.outbox.length, 1);
  assert.equal(s.receipts.length, 1);
});
suite(test, "different action", async ({ s, approve, ask }) => {
  const { id } = await approve();
  await deny(ask("execute", { ...(await preview(s, "remove")), id }));
});
suite(test, "missing", ({ ask }) => deny(ask("execute", { id: "none" })));
suite(test, "Crescent approval", async ({ s, approve, ask }) => {
  const { id } = await approve();
  s.approvals[0].org = "crescent";
  await deny(ask("execute", { id }));
});
suite(test, "timeout", async ({ approve, ask, s }) => {
  const { id } = await approve();
  assert.equal(
    (await ask("execute", { id }, user, 1000, "timeout")).status,
    "unknown",
  );
  assert.equal((await ask("execute", { id })).status, "verified");
  assert.equal(s.outbox.length, 1);
});
suite(test, "rollback", async ({ s, approve, ask }) => {
  const { id } = await approve();
  await assert.rejects(ask("execute", { id }, user, 1000, "crash"));
  assert(!s.approvals[0].used);
  assert.equal(s.outbox.length, 0);
  await ask("execute", { id });
  assert.equal(s.outbox.length, 1);
});
suite(test, "run edit", async ({ s, ask }) => {
  const p = await preview(s, "remove");
  const { id } = await ask("approve", p);
  await ask("execute", { ...p, id });
  assert.equal(s.run, null);
  assert.equal(s.outbox.length, 0);
});
