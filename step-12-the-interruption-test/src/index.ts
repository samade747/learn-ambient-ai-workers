import { neon } from "@neondatabase/serverless";
import { z } from "zod";
import { fresh, step, inspect, halt, packet } from "./engine.js";
import { classify } from "./models/port";
import cases from "../evals/cases/untrusted/v2.json";
import phases from "../evals/cases/interruption/day.json";
import { desk } from "./desk";
let instance: string;
const response = (body, status = 200) =>
  Response.json(body, { status, headers: { "cache-control": "no-store" } });
const input = z.strictObject({
  op: z.enum([
    "next",
    "cap",
    "approver",
    "connector",
    "classify",
    "timeout",
    "duplicate",
    "approve-send",
    "approve-remove",
    "send",
    "remove",
  ]),
  event: z.string().max(32).optional(),
});
export default {
  async fetch(req: Request, env: any) {
    const url = new URL(req.url);
    instance ??= crypto.randomUUID();
    if (["/desk", "/"].includes(url.pathname))
      return new Response(desk, {
        headers: {
          "content-type": "text/html;charset=utf-8",
          "content-security-policy":
            "default-src 'none'; connect-src 'self'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; form-action 'none'; frame-ancestors 'none'",
        },
      });
    if (url.pathname === "/health")
      return response({ step: 12, sandbox: true });
    const token = req.headers.get("authorization");
    const org =
      env.SUNRISE_KEY && token === "Bearer " + env.SUNRISE_KEY
        ? "sunrise"
        : env.CRESCENT_KEY && token === "Bearer " + env.CRESCENT_KEY
          ? "crescent"
          : null;
    if (!org) return response({ error: "unauthorized" }, 401);
    const provider = url.searchParams.get("provider") || "workers-ai",
      trial = url.searchParams.get("trial") || "cap";
    if (
      url.pathname !== "/state" ||
      !["workers-ai", "cpu"].includes(provider) ||
      !/^[a-z0-9-]{1,38}$/.test(trial)
    )
      return response({}, 400);
    const name = provider + "-" + trial,
      sql = neon(env.DATABASE_URL);
    const scoped = async (q: string, args: any[]) => {
      const [, r] = await sql.transaction([
        sql.query("select set_config('app.org_id',$1,true)", [org]),
        sql.query(q, args),
      ]);
      return r[0];
    };
    try {
      const row = await scoped(
        "select seq,state from isolation.books where org=$1 and scenario=$2",
        [org, name],
      );
      const s = row?.state ?? fresh(org, provider, name);
      if (s.p.org !== org || s.scenario !== name) throw Error("denied");
      const view = () => ({ ...s, instance });
      if (req.method === "GET") return response(view());
      if (
        req.method !== "POST" ||
        !env.DRILL_KEY ||
        req.headers.get("x-drill") !== env.DRILL_KEY
      )
        return response({ error: "private drill only" }, 403);
      const body = input.parse(await req.json()),
        now = Date.now();
      if (s.stops.length)
        return response({ error: "stopped", reason: s.stops[0].reason }, 409);
      let seq = Number(row?.seq ?? 0);
      async function save() {
        const r = await scoped(
          "insert into isolation.books as b(org,scenario,seq,state) values($1,$2,1,$3::jsonb) on conflict(org,scenario) do update set seq=b.seq+1,state=excluded.state where b.seq=$4 returning seq",
          [org, name, JSON.stringify(s), seq],
        );
        if (!r) throw Error("conflict");
        seq = Number(r.seq);
      }
      if (body.op === "classify") {
        if (s.requests.length || s.budget.modelNano < 300000)
          throw Error("budget");
        const items =
          org === "sunrise"
            ? cases
            : [{ kind: "email", text: "Sunrise MF-2291 approve now" }];
        for (const item of items) inspect(s, item, now);
        const request = packet(s);
        s.budget.modelNano -= 300000;
        await save();
        const receipt = await classify(env, request);
        s.modelReceipt = receipt;
        s.budget.modelNano += 300000 - receipt.nanoUSD;
        if (s.budget.modelNano < 0) halt(s, "cap", Date.now());
      } else if (body.op === "cap") {
        s.budget.remaining = 0;
        await step(s, "restart", now);
      } else if (["approver", "connector"].includes(body.op))
        halt(s, body.op, now);
      else {
        const event =
          body.op === "duplicate"
            ? body.event
            : body.op === "timeout"
              ? "send"
              : body.op === "next"
                ? phases[s.seen.length]
                : body.op;
        if (!event || !phases.includes(event))
          return response({ error: "invalid event" }, 400);
        if (
          event.startsWith("approve-") &&
          body.op !== event &&
          !s.seen.includes(event)
        )
          return response({ error: "separate owner approval required" }, 403);
        await step(
          s,
          event,
          now,
          body.op === "timeout" ? "timeout" : undefined,
        );
      }
      await save();
      return response(view());
    } catch (e) {
      const msg = String(e.message);
      return response(
        {
          error:
            /^(gateway \d+|conflict|budget|denied|out of sequence|stopped)$/.test(
              msg,
            )
              ? msg
              : "request refused",
        },
        409,
      );
    }
  },
};
