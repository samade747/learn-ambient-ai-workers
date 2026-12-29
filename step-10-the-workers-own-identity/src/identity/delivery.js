// This adapter requires a verified Cloudflare Email Sending binding.
// Replays never deliver external mail. Only a stored owner alert is eligible.
import { mail, record } from "./core.js";
export async function deliver(s, save, task, revision, send) {
  const alert = s.rows.find(
    (r) =>
      r.task === task && r.revision === revision && r.kind === "sandbox-outbox",
  );
  if (
    !alert ||
    s.rows.some(
      (r) =>
        r.task === task &&
        r.revision === revision &&
        r.kind === "delivery-intent",
    )
  )
    throw Error("ineligible");
  const m = mail(s.p, revision);
  for (const address of [m.from, m.to])
    if (
      !/^[a-z0-9._+-]+@[a-z0-9.-]+$/i.test(address) ||
      address.endsWith(".test")
    )
      throw Error("unverified");
  const ctx = { task, duty: alert.duty, revision };
  record(s, ctx, "delivery-intent", { mail: m });
  await save();
  await send(m);
  record(s, ctx, "sent", { recipient: m.to });
  await save();
}
