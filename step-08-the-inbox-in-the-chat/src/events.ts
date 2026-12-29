import { z } from "zod";
import { db } from "./db";
import { shared } from "./coordinator";
const schema = z
  .object({
    eventId: z.string().regex(/^[\w-]{1,128}$/),
    type: z.literal("invoice.created"),
    client: z.enum(["acme", "lahore-foods"]),
    invoice: z.string().regex(/^INV-\d+$/),
  })
  .strict();
export type InvoiceEvent = z.infer<typeof schema>;
export async function receive(req: Request, env: Env) {
  const sig = req.headers
    .get("x-brightline-signature")
    ?.match(/^sha256=([a-f0-9]{64})$/i);
  if (!sig || !env.WEBHOOK_SECRET) return new Response(null, { status: 401 });
  const raw = await req.arrayBuffer();
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(env.WEBHOOK_SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["verify"],
  );
  if (
    !(await crypto.subtle.verify(
      "HMAC",
      key,
      Uint8Array.from(sig[1].match(/../g)!, (x) => parseInt(x, 16)),
      raw,
    ))
  )
    return new Response(null, { status: 401 });
  const body = schema.parse(JSON.parse(new TextDecoder().decode(raw)));
  await env.INVOICES.send(body);
  return Response.json({ accepted: true }, { status: 202 });
}
async function route(env: Env, body: InvoiceEvent, interrupt = false) {
  const q = db(env),
    id = body.eventId;
  const [row] = await q.query(
    `INSERT INTO web_events VALUES($1,'seen',1,$2) ON CONFLICT(event_id) DO UPDATE SET attempts=web_events.attempts+1 RETURNING status,body`,
    [id, JSON.stringify(body)],
  );
  if (row.status === "routed") return id + ": duplicate";
  if (interrupt) throw Error("interrupted after persistence");
  const e = schema.parse(JSON.parse(row.body));
  const status = (await shared(env).isRevoked()) ? "held" : "routed";
  if (status === "routed")
    await env.AP_WORKER.getByName(e.client + "-" + e.invoice).submit(
      "Pay invoice " + e.invoice,
      id,
    );
  await q.query(
    "UPDATE web_events SET status=$1 WHERE event_id=$2 AND status<>'routed'",
    [status, id],
  );
  return id + ": " + status;
}
export async function queue(
  batch: MessageBatch<InvoiceEvent>,
  env: Env,
  _ctx: ExecutionContext,
  interrupt = false,
) {
  for (const msg of batch.messages) {
    try {
      await route(env, schema.parse(msg.body), interrupt);
      msg.ack();
    } catch {
      msg.retry();
    }
  }
}
export async function drain(env: Env) {
  const held = await db(env).query(
    "SELECT body FROM web_events WHERE status='held'",
  );
  const released = [];
  for (const row of held) released.push(await route(env, JSON.parse(row.body)));
  return { revoked: false, released };
}
