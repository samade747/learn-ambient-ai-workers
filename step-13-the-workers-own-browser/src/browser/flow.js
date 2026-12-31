import { z } from "zod";
import sunrise from "./sunrise.json" with { type: "json" };
import crescent from "./crescent.json" with { type: "json" };
import cpu from "../../fixtures/day/cpu-day.json" with { type: "json" };
import workers from "../../fixtures/day/workers-ai-day.json" with { type: "json" };
const file = z.strictObject({
  org: z.enum(["sunrise", "crescent"]),
  duty: z.literal("fetch-supplier-statement"),
  hosts: z.array(z.literal("ambient-step-13-sources.aiagentixz.workers.dev")),
  vault: z.literal("LOGIN").nullable(),
  reads: z.array(z.enum(["statement", "open", "invoice", "advice"])),
  submits: z.array(z.literal("advice")),
});
export const files = {
  sunrise: file.parse(sunrise),
  crescent: file.parse(crescent),
};
export function allowed(org, url) {
  const u = new URL(url);
  return (
    org === "sunrise" &&
    u.protocol === "https:" &&
    !u.port &&
    !u.username &&
    !u.password &&
    files[org].hosts.includes(u.hostname)
  );
}
const row = z.strictObject({
  invoice: z.literal("MF-2291"),
  currency: z.literal("PKR"),
  amount: z.number().int().positive().max(100000000),
});
const doc = z.strictObject({
  statement: row.extend({ note: z.string().max(512) }),
  invoices: z.tuple([row]),
  document: row,
});
export function fields(s) {
  return [
    s.batch,
    "MF-2291",
    "2027-03-08",
    "advice.txt",
    "Metro Flour MF-2291 PKR 84000 revision " + s.revision,
  ];
}
export async function action(s) {
  const data = JSON.stringify([s.org, s.provider, s.revision, ...fields(s)]);
  return {
    revision: s.revision,
    hash: Array.from(
      new Uint8Array(
        await crypto.subtle.digest("SHA-256", new TextEncoder().encode(data)),
      ),
      (x) => x.toString(16).padStart(2, "0"),
    ).join(""),
  };
}
export async function approve(s, actor, a) {
  const expected = await action(s);
  if (
    actor !== "Nadia" ||
    s.org !== "sunrise" ||
    s.status !== "matched" ||
    s.approval ||
    expected.hash !== a?.hash ||
    a.revision !== s.revision
  )
    throw Error("denied");
  s.approval = { ...expected, actor, payment: true, at: Date.now() };
}
export function review(s, actor) {
  if (actor !== "Imran" || s.status !== "waiting" || Date.now() >= s.until)
    throw Error("denied");
  s.status = "resuming";
}
export function stop(s, item) {
  s.status = "stopped";
  s.item = item;
}
async function authorize(s, io) {
  const a = s.approval;
  if (
    !a?.payment ||
    a.actor !== "Nadia" ||
    a.revision !== s.revision ||
    a.hash !== (await action(s)).hash ||
    !files[s.org].submits.includes("advice") ||
    !["matched", "uploading", "verified"].includes(s.status)
  )
    return stop(s, "Exact approval required");
  s.status = "uploading";
  await io.save();
  if ((await io.count()) === 0) {
    await io.upload(fields(s));
    if (s.interrupt) {
      s.interrupt = false;
      await io.save();
      return;
    }
  }
  if ((await io.count()) !== 1) throw Error("unknown");
  s.status = "verified";
  s.item = null;
}
export async function run(s, io) {
  if (s.org !== "sunrise" || s.status === "stopped") return;
  if (s.status === "waiting") {
    if (Date.now() >= s.until) stop(s, "Hand-back expired");
    return;
  }
  if (s.submit) return authorize(s, io);
  try {
    const raw = await io.read();
    if (raw.challenge) {
      s.until ??= Date.now() + 600000;
      if (Date.now() >= s.until) return stop(s, "Hand-back expired");
      s.status = "waiting";
      s.item =
        "Imran must complete verification" +
        (raw.restarted ? " in a new session" : "");
      return;
    }
    const data = doc.parse(raw);
    const amount = (s.provider === "cpu" ? cpu : workers)[0].brief.invoice;
    if (
      data.invoices[0].amount !== data.statement.amount ||
      data.document.amount !== data.statement.amount
    )
      throw Error("inconsistent");
    if (s.status === "resuming") s.actor = "Imran";
    s.untrusted = data.statement;
    s.document = {
      source: files.sunrise.hosts[0] + "/invoice",
      data: data.document,
    };
    s.item =
      amount === data.statement.amount
        ? null
        : "Record PKR " + amount + " vs portal PKR " + data.statement.amount;
    s.status = s.item ? "difference" : "matched";
  } catch (e) {
    if (
      !["expired", "redesign", "inconsistent"].includes(e.message) &&
      !(e instanceof z.ZodError)
    )
      throw e;
    stop(
      s,
      e.message === "expired"
        ? "Sign-in expired"
        : "Statement layout or values invalid",
    );
  }
}
