import { z } from "zod";
import { db } from "./db";
import { CONTRACT } from "./contract";
const encoder = new TextEncoder();
const claims = z.object({
  processId: z.string(),
  client: z.string(),
  reviewer: z.string(),
  hash: z.string(),
  exp: z.number(),
  tokenId: z.string(),
});
const answer = z
  .object({ approved: z.boolean(), reason: z.string().max(500).default("") })
  .strict();
export type Decision = z.infer<typeof answer> & { token: string };
function key(env: Env) {
  if (!env.APPROVAL_SECRET) throw Error("Missing approval secret");
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(env.APPROVAL_SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}
export const hex = (buf: ArrayBuffer) =>
  Array.from(new Uint8Array(buf), (v) => v.toString(16).padStart(2, "0")).join(
    "",
  );
export async function digest(report: string) {
  return (
    "sha256:" +
    hex(await crypto.subtle.digest("SHA-256", encoder.encode(report)))
  );
}
export async function linkFor(
  env: Env,
  processId: string,
  client: string,
  hash: string,
) {
  const reviewer = CONTRACT.reportReviewers[client]?.[0];
  if (!reviewer) throw Error("Unknown client");
  const body = btoa(
    JSON.stringify({
      processId,
      client,
      hash,
      reviewer,
      tokenId: crypto.randomUUID(),
      exp: Date.now() + CONTRACT.reviewWaitDays * 86400000,
    }),
  )
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
  const sig = hex(
    await crypto.subtle.sign(
      "HMAC",
      await key(env),
      encoder.encode("report." + body),
    ),
  );
  return (
    (env.BASE_URL ?? "http://localhost:8787") +
    "/review?token=" +
    body +
    "." +
    sig
  );
}
export async function verifyReport(env: Env, token: string) {
  if (
    typeof token !== "string" ||
    token.length > 4096 ||
    !/^[-\w]+\.[a-f0-9]{64}$/.test(token)
  )
    return;
  const [body, sig] = token.split(".");
  if (
    !(await crypto.subtle.verify(
      "HMAC",
      await key(env),
      Uint8Array.from(sig.match(/../g)!, (x) => parseInt(x, 16)),
      encoder.encode("report." + body),
    ))
  )
    return;
  const c = claims.parse(
    JSON.parse(atob(body.replaceAll("-", "+").replaceAll("_", "/"))),
  );
  if (
    c.exp > Date.now() &&
    CONTRACT.reportReviewers[c.client]?.includes(c.reviewer)
  )
    return c;
}
export async function reviewEndpoint(req: Request, env: Env, token: string) {
  const c = await verifyReport(env, token);
  if (!c) return Response.json({ error: "invalid review" }, { status: 403 });
  const body = { ...answer.parse(await req.json()), token };
  const q = db(env);
  const [row] = await q.query(
    "INSERT INTO used_review_tokens(token_id,process_id,decision) VALUES($1,$2,$3) ON CONFLICT DO NOTHING RETURNING token_id",
    [c.tokenId, c.processId, JSON.stringify(body)],
  );
  if (!row)
    return Response.json({ error: "link already used" }, { status: 409 });
  await deliver(env, c.tokenId, c.processId, body);
  return Response.json({ accepted: true });
}
async function deliver(env: Env, id: string, pid: string, payload: Decision) {
  const instance = await env.RECONCILE.get(pid);
  await instance.sendEvent({ type: "report-review", payload });
  await db(env).query(
    "UPDATE used_review_tokens SET delivered=1 WHERE token_id=$1",
    [id],
  );
}
export async function retryReviews(env: Env) {
  for (const r of await db(env).query(
    "SELECT * FROM used_review_tokens WHERE delivered=0",
  ))
    await deliver(env, r.token_id, r.process_id, JSON.parse(r.decision));
}
