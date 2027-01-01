import { z } from "zod";
import { watching, quote } from "./allowance.js";
import { meter, trigger } from "./meter";
import { classify } from "./models/port";
const input = z.strictObject({
  event: z.enum(["brief", "watch", "payroll-failed"]),
  provider: z.enum(["workers-ai", "cpu"]),
  id: z.string().regex(/^[a-z0-9-]{1,36}$/),
});
const reply = (body, status = 200) =>
  Response.json(body, { status, headers: { "cache-control": "no-store" } });
export async function pricing(req, env, org, instance) {
  const drill = new URL(req.url).pathname === "/allowance/rehearsal";
  const allowed = env.DRILL_KEY && req.headers.get("x-drill") === env.DRILL_KEY;
  if ((drill || req.method !== "GET") && !allowed) return reply({}, 403);
  if (req.method === "GET")
    return reply({
      instance,
      plan: {
        ...watching,
        acceptedClosePKR: quote("accepted"),
        rejectedClosePKR: quote("rejected"),
      },
      status: await meter(env, org, null, drill),
    });
  if (req.method !== "POST") return reply({}, 405);
  const parsed = input.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return reply({}, 400);
  const { event: kind, provider, id: local } = parsed.data;
  if (org === "crescent" && provider !== "cpu") return reply({}, 403);
  const id = (drill ? "test18-" : "shop18-") + org + "-" + local;
  const { status, permit } = await trigger(
    env,
    org,
    { id, kind, provider },
    drill,
  );
  if (status.decision !== "admit")
    return reply({ instance, status }, status.decision === "defer" ? 202 : 409);
  const source =
    kind === "brief"
      ? "Nothing pending"
      : kind === "watch"
        ? "Supplier invoice due"
        : "Payroll reserve required";
  try {
    const receipt = await classify(env, {
      org,
      provider,
      id,
      permit,
      stage: "classify",
      data: JSON.stringify({ source }),
      seed: 18,
    });
    const expected = {
      brief: "unavailable",
      watch: "invoice",
      "payroll-failed": "payroll",
    }[kind];
    const correct = receipt.valid && receipt.choice === expected;
    return reply({
      instance,
      status,
      receipt,
      classification: correct ? "verified" : "needs review",
      handled:
        kind === "payroll-failed"
          ? "owner alerted"
          : correct
            ? "classified"
            : "needs review",
    });
  } catch {
    return reply(
      {
        instance,
        status,
        handled: kind === "payroll-failed" ? "owner alerted" : "needs review",
        error: "model unavailable",
      },
      503,
    );
  }
}
