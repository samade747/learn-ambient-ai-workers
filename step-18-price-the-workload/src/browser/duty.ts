import { meter } from "../meter";
import { DurableObject } from "cloudflare:workers";
import { neon } from "@neondatabase/serverless";
import { z } from "zod";
import { session } from "./session";
import { run, action, approve, review, stop } from "./flow.js";
const input = z.strictObject({
  batch: z.string().regex(/^[a-z0-9-]{1,48}$/),
  mode: z
    .enum([
      "match",
      "difference",
      "injection",
      "bank",
      "otp",
      "redesign",
      "expired",
      "malformed",
      "offsite",
    ])
    .default("match"),
  provider: z.enum(["cpu", "workers-ai"]).default("workers-ai"),
  op: z.enum([
    "start",
    "state",
    "approve",
    "upload",
    "interrupt",
    "view",
    "handback",
    "posted",
  ]),
  approval: z
    .strictObject({ revision: z.number(), hash: z.string() })
    .optional(),
});
const json = (data: any, status = 200) =>
  Response.json(data, {
    status,
    headers: { "cache-control": "no-store", "referrer-policy": "no-referrer" },
  });
export async function route(req: Request, env: any) {
  const auth = req.headers.get("authorization");
  const actor =
    env.IMRAN && auth === "Bearer " + env.IMRAN
      ? "Imran"
      : env.SUNRISE_KEY && auth === "Bearer " + env.SUNRISE_KEY
        ? "Nadia"
        : null;
  if (!actor || req.method !== "POST") return json({}, 403);
  const parsed = input.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({}, 400);
  const args = parsed.data;
  if (
    (actor === "Imran") !== ["view", "handback"].includes(args.op) ||
    (args.op === "interrupt" && req.headers.get("x-drill") !== env.DRILL_KEY)
  )
    return json({}, 403);
  return env.RUNS.getByName("org:sunrise:" + args.batch).handle(args, actor);
}
export class Duty extends DurableObject<any> {
  busy = false;
  async alarm() {
    const batch = await this.ctx.storage.get("batch");
    if (batch) await this.handle({ batch, op: "expire" }, "clock");
  }
  async handle(a: any, actor: string) {
    if (this.busy) {
      if (a.op === "expire") await this.ctx.storage.setAlarm(Date.now() + 3000);
      return json({}, 409);
    }
    this.busy = true;
    let io: any;
    try {
      const sql = neon(this.env.DATABASE_URL);
      const db = async (q: string, args: any[]) =>
        (
          await sql.transaction([
            sql.query("select set_config('app.org_id','sunrise',true)"),
            sql.query(q, args),
          ])
        )[1];
      let s = (
        await db(
          "select state from isolation18.browser_runs where org='sunrise' and batch=$1",
          [a.batch],
        )
      )[0]?.state;
      if (!s) {
        if (!["start", "posted"].includes(a.op)) return json({}, 404);
        s = {
          org: "sunrise",
          revision: 2,
          mode: a.mode,
          batch: a.batch,
          status: "started",
          provider: a.provider,
          events: [],
          simulation: true,
          trigger: a.op,
          attempts: 0,
        };
      }
      const save = async () => {
        await db(
          "insert into isolation18.browser_runs values ('sunrise',$1,$2::jsonb) on conflict(org,batch) do update set state=excluded.state",
          [s.batch, JSON.stringify(s)],
        );
      };
      const result = async () =>
        json({
          ...s,
          action: s.status === "matched" ? await action(s) : undefined,
        });
      if (
        a.op === "state" ||
        (["start", "posted"].includes(a.op) && s.status !== "started")
      )
        return result();
      if (a.op === "approve") {
        await approve(s, actor, a.approval);
        await save();
        return result();
      }
      io = session(this.env, this.ctx.storage, s, save);
      if (a.op === "expire") {
        if (s.status === "waiting" && Date.now() >= s.until) {
          stop(s, "Hand-back expired");
          await save();
        }
        return json({});
      }
      if (a.op === "view") {
        if (s.status !== "waiting" || Date.now() >= s.until)
          return json({}, 409);
        const link = await io.view();
        if (!link)
          return json(
            { error: "Session unavailable. Hand back to restart." },
            409,
          );
        return json({ link });
      }
      if (a.op === "handback") review(s, actor);
      if (["upload", "interrupt"].includes(a.op)) {
        if (!s.approval || s.status === "stopped") return json({}, 403);
        if (s.status === "verified") return result();
        s.submit = true;
        s.interrupt = a.op === "interrupt";
      }
      if (++s.attempts > 9) return json({}, 429);
      await save();
      await run(s, io);
      if (s.status === "waiting") {
        await this.ctx.storage.put("batch", s.batch);
        await this.ctx.storage.setAlarm(s.until);
      }
      await save();
      return result();
    } catch (e: any) {
      const denied = e.message === "denied";
      return json(
        {
          error: denied ? "Denied" : "Browser unavailable",
          reason: [
            "transport",
            "layout",
            "rejected",
            "unfenced",
            "denied",
          ].includes(e.message)
            ? e.message
            : /limit|429|quota/i.test(e.message)
              ? "quota"
              : e.name,
        },
        denied ? 403 : 503,
      );
    } finally {
      try {
        await io?.finish();
      } catch {}
      this.busy = false;
    }
  }
}
export async function posted(message: any, env: any) {
  if (
    message.rawSize > 65536 ||
    message.to !== (env.STATEMENT_ADDRESS || "sunrise@ledger.test") ||
    message.from !== "statements@metro.test" ||
    message.headers.get("subject") !== "Statement posted"
  )
    return message.setReject("Not a supplier statement");
  const id = message.headers.get("message-id");
  if (!id) return message.setReject("Missing event identifier");
  const hash = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(id),
  );
  const batch =
    "mail-" +
    Array.from(new Uint8Array(hash).slice(0, 16), (x) =>
      x.toString(16).padStart(2, "0"),
    ).join("");
  const admission = await meter(env, "sunrise", {
    id: batch,
    kind: "statement",
    provider: "workers-ai",
  });
  if (admission.decision !== "admit") return;
  return env.RUNS.getByName("org:sunrise:" + batch).handle(
    { op: "posted", mode: "match", provider: "workers-ai", batch },
    "email",
  );
}
