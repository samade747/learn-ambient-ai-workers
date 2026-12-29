import { env } from "cloudflare:test";
import { expect, it } from "vitest";
import { advance, answer, armCrash, conversation, DAY, finish, ledger,
  postsFor, restart, untilWaiting } from "./helpers";

async function start(invoice: string) {
  const id = crypto.randomUUID();
  const before = (await postsFor(invoice)).length;
  const op = crypto.randomUUID();
  await conversation(id).submit(`Pay invoice ${invoice}`, op);
  return { id, before, op };
}

it("1. recovers from a crash immediately after posting without paying twice", async () => {
  const invoice = "INV-1002";
  await armCrash();
  const { id, before, op } = await start(invoice);
  await finish(id, op);
  expect(await postsFor(invoice)).toHaveLength(before + 1);
  expect(await ledger().takeCrash()).toBe(false);
});

it("2. preserves the original pending link across eviction", async () => {
  const invoice = "INV-1001";
  const { id, before, op } = await start(invoice);
  const request = await untilWaiting(id);
  await restart(id);
  expect(await untilWaiting(id)).toMatchObject({ taskId: request.taskId, invoice });
  expect(await postsFor(invoice)).toHaveLength(before);
  expect(await answer(request.link, true)).not.toHaveProperty("error");
  await finish(id, op);
  expect(await postsFor(invoice)).toHaveLength(before + 1);
});

it("3. returns the rejection reason to the model without posting", async () => {
  const invoice = "INV-1003";
  const { id, before, op } = await start(invoice);
  const { link } = await untilWaiting(id);
  await answer(link, false, "Delivery incomplete");
  expect((await finish(id, op)).text).toContain("rejected by ana.morales: Delivery incomplete");
  expect(await postsFor(invoice)).toHaveLength(before);
});

function encode(bytes: Uint8Array) {
  return btoa(String.fromCharCode(...bytes)).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

// Sign a different reviewer with the lab binding to test authorization independently.
async function otherReviewer(link: string) {
  const url = new URL(link);
  const body = url.searchParams.get("token")!.split(".")[0];
  const claims = JSON.parse(atob(body.replaceAll("-", "+").replaceAll("_", "/")));
  const utf8 = new TextEncoder();
  const encoded = encode(utf8.encode(JSON.stringify({ ...claims, reviewer: "other.reviewer" })));
  const key = await crypto.subtle.importKey("raw", utf8.encode((env as typeof env & { APPROVAL_SECRET: string }).APPROVAL_SECRET),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, utf8.encode(encoded));
  url.searchParams.set("token", encoded + "." + encode(new Uint8Array(sig)));
  return url.href;
}

it("4. refuses altered, unauthorized and replayed approvals", async () => {
  const invoice = "INV-2111";
  const { id, before, op } = await start(invoice);
  const { link } = await untilWaiting(id);
  const bad = new URL(link);
  const [body, sig] = bad.searchParams.get("token")!.split(".");
  bad.searchParams.set("token", body + "." + (sig[0] === "A" ? "B" : "A") + sig.slice(1));
  for (const invalid of [bad.href, await otherReviewer(link)]) {
    expect(await answer(invalid, true)).toHaveProperty("error");
    expect(await untilWaiting(id)).toMatchObject({ invoice });
  }
  expect(await postsFor(invoice)).toHaveLength(before);
  expect(await answer(link, true)).not.toHaveProperty("error");
  await finish(id, op);
  expect(await answer(link, true)).toMatchObject({ error: "link already used" });
  expect(await postsFor(invoice)).toHaveLength(before + 1);
});

it("5. expires at 48 hours and refuses a late answer", async () => {
  const invoice = "INV-2115";
  const { id, before, op } = await start(invoice);
  const { link } = await untilWaiting(id);
  await advance(id, 47 * DAY / 24);
  expect(await untilWaiting(id)).toMatchObject({ invoice });
  await advance(id, DAY / 24);
  expect((await finish(id, op)).text).toMatch(/flagged/i);
  expect((await conversation(id).status()).approvals).toContainEqual(
    expect.objectContaining({ invoice, status: "expired; flagged for a person" }));
  expect(await answer(link, true)).toHaveProperty("error");
  expect(await postsFor(invoice)).toHaveLength(before);
});

it("6. processes concurrent messages in submission order", async () => {
  const id = crypto.randomUUID();
  const worker = conversation(id);
  const invoices = ["INV-2101", "INV-2102"];
  const before = await Promise.all(invoices.map(postsFor));
  const completed: string[] = [];
  await Promise.all(invoices.map(async invoice => {
    await worker.submit(`Pay invoice ${invoice}`, invoice);
    const result = await finish(id, invoice);
    completed.push(invoice);
    expect(result.text).toContain(invoice);
  }));
  expect(completed).toEqual(invoices);
  for (const [i, invoice] of invoices.entries())
    expect(await postsFor(invoice)).toHaveLength(before[i].length + 1);
});

it("7. handles a mismatch with recorded answers and no model API key", async () => {
  expect(["haiku", "economy"]).toContain((env as typeof env & { MODEL: string }).MODEL);
  for (const key of ["ANTHROPIC_API_KEY", "OPENAI_API_KEY", "DASHSCOPE_API_KEY"])
    expect(env).not.toHaveProperty(key);
  const invoice = "INV-1004";
  const { id, before, op } = await start(invoice);
  expect((await finish(id, op)).text).toMatch(/does not match|mismatch/i);
  expect(await postsFor(invoice)).toHaveLength(before);
});

it("resumes a pending Pi approval after 24 simulated hours",async()=>{
 const {id,op}=await start("INV-2115")
 const {link}=await untilWaiting(id)
 await advance(id,DAY)
 expect(await answer(link,true)).not.toHaveProperty("error")
 await finish(id,op)
})
