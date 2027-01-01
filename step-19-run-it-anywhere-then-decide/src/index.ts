import { pack, restore } from "./portable.js";
import { pricing } from "./pricing";
import { meter } from "./meter";
import { matched } from "./matched";
import { league } from "./league";
import { advance } from "./switch.js";
import { closePage } from "./computer/page";
import { closeDuty, closeRoute } from "./computer/duty";
export { Computer } from "./computer/machine";
import { page } from "./browser/page";
import { route, Duty, posted } from "./browser/duty";
export { Duty };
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
  async email(message: any, env: any) {
    await posted(message, env);
  },
  async scheduled(event: any, env: any) {
    const admission = await meter(env, "sunrise", {
      id: "schedule-" + event.scheduledTime,
      kind: "schedule",
      provider: "workers-ai",
    });
    if (admission.decision !== "admit") return;
    if (event.cron === "0 4 5 * *") {
      if (
        new Date(event.scheduledTime).toISOString().slice(0, 10) ===
        "2027-03-05"
      )
        await closeDuty(env, "workers-ai", "prepare");
      return;
    }
    const batch =
      "thu-" + new Date(event.scheduledTime).toISOString().slice(0, 10);
    await env.RUNS.getByName("org:sunrise:" + batch).handle(
      { op: "start", mode: "match", provider: "workers-ai", batch },
      "schedule",
    );
  },
  async fetch(req: Request, env: any) {
    const url = new URL(req.url);
    if (url.pathname === "/close" && req.method === "GET")
      return new Response(closePage, {
        headers: {
          "content-type": "text/html;charset=utf-8",
          "cache-control": "no-store",
          "content-security-policy":
            "default-src \x27none\x27; script-src \x27unsafe-inline\x27; style-src \x27unsafe-inline\x27; connect-src \x27self\x27; frame-ancestors \x27none\x27",
        },
      });
    if (url.pathname === "/close") return closeRoute(req, env);
    if (["/takeover", "/inbox"].includes(url.pathname))
      return new Response(page, {
        headers: {
          "content-type": "text/html;charset=utf-8",
          "cache-control": "no-store",
          "referrer-policy": "no-referrer",
          "content-security-policy":
            "default-src \x27none\x27; script-src \x27unsafe-inline\x27; style-src \x27unsafe-inline\x27; connect-src \x27self\x27 https://ambient-step-19-sources.aiagentixz.workers.dev; frame-ancestors \x27none\x27",
        },
      });
    if (url.pathname === "/duty") return route(req, env);
    instance ??= crypto.randomUUID();
    if (["/desk", "/"].includes(url.pathname))
      return new Response(desk, {
        headers: {
          "content-type": "text/html;charset=utf-8",
          "content-security-policy":
            "default-src 'none'; connect-src 'self'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; form-action 'none'; frame-ancestors 'none'",
        },
      });
    if (url.pathname === "/league") return league(req, env);
    if (url.pathname === "/health")
      return response({ step: 19, sandbox: true });
    const token = req.headers.get("authorization");
    const org =
      env.SUNRISE_KEY && token === "Bearer " + env.SUNRISE_KEY
        ? "sunrise"
        : env.CRESCENT_KEY && token === "Bearer " + env.CRESCENT_KEY
          ? "crescent"
          : null;
    if (!org) return response({ error: "unauthorized" }, 401);
    if (["/allowance", "/allowance/rehearsal"].includes(url.pathname))
      return pricing(req, env, org, instance);
    if (url.pathname === "/matched") return matched(req, env, org);
    if (url.pathname === "/switch") {
      if (
        req.method !== "POST" ||
        !env.DRILL_KEY ||
        req.headers.get("x-drill") !== env.DRILL_KEY
      )
        return response({ error: "forbidden" }, 403);
      try {
        const { trial, provider, op } = z
          .strictObject({
            trial: z.string().regex(/^[a-z0-9-]{1,38}$/),
            provider: z.enum(["cpu", "workers-ai"]),
            op: z.enum(["draft", "resume", "probe", "state"]),
          })
          .parse(await req.json());
        if (op === "probe") {
          const receipt = await classify(env, {
            id: trial,
            org,
            provider,
            data: "Synthetic bookkeeping classification",
          });
          return response({ receipt, instance });
        }
        if (org !== "sunrise") return response({ error: "forbidden" }, 403);
        const db = neon(env.DATABASE_URL);
        const name = "switch-" + trial;
        const query = async (q: string, args: any[] = []) =>
          (
            await db.transaction([
              db.query("select set_config('app.org_id',$1,true)", [org]),
              db.query(q, [org, name, ...args]),
            ])
          )[1][0];
        const old = await query(
          "select seq,state from isolation19.books where org=$1 and scenario=$2",
        );
        const view = ({
          status,
          checkpoint,
          calls,
          summary,
          notices,
          reason,
          remaining,
          draft,
        }) =>
          response({
            trial,
            instance,
            status,
            checkpoint,
            calls,
            summary,
            notices,
            reason,
            remaining,
            draft,
          });
        if (op === "state")
          return old ? view(old.state) : response({ error: "missing" }, 404);
        if (op === "draft" ? !!old : old?.state.status !== "paused")
          throw Error("conflict");
        const lease = await query(
          op === "draft"
            ? "insert into isolation19.books(org,scenario,seq,state) values($1,$2,0,jsonb_build_object('status','running')) on conflict do nothing returning seq"
            : "update isolation19.books set seq=seq+1,state=jsonb_set(state,'{status}',to_jsonb('running'::text)) where org=$1 and scenario=$2 and seq=$3 and state->>'status'='paused' returning seq",
          old ? [old.seq] : [],
        );
        if (!lease) throw Error("conflict");
        const record = await advance(
          old?.state,
          provider,
          (r) => classify(env, r),
          trial,
        );
        if (
          !(await query(
            "update isolation19.books set seq=seq+1,state=$3::jsonb where org=$1 and scenario=$2 and seq=$4 returning seq",
            [JSON.stringify(record), lease.seq],
          ))
        )
          throw Error("conflict");
        return view(record);
      } catch (e) {
        return response(
          {
            error: [
              "conflict",
              "prohibited",
              "revoked",
              "missing",
              "foreign",
              "does not qualify",
              "checkpoint",
              "day key",
            ].includes(e.message)
              ? e.message
              : "refused",
          },
          409,
        );
      }
    }
    const provider = url.searchParams.get("provider") || "workers-ai",
      trial = url.searchParams.get("trial") || "cap";
    if (
      !["/state", "/portable"].includes(url.pathname) ||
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
        "select seq,state from isolation19.books where org=$1 and scenario=$2",
        [org, name],
      );
      if (url.pathname === "/portable") {
        if (
          org !== "sunrise" ||
          req.method !== "POST" ||
          !env.DRILL_KEY ||
          req.headers.get("x-drill") !== env.DRILL_KEY
        )
          return response({}, 403);
        const cmd = z
          .discriminatedUnion("op", [
            z.strictObject({ op: z.literal("export") }),
            z.strictObject({ op: z.literal("restore"), file: z.unknown() }),
          ])
          .parse(await req.json());
        if (cmd.op === "export") return response(pack(row.state));
        if (row || trial !== "restored") return response({}, 409);
        const state = await restore(cmd.file, org, provider, name);
        const saved = await scoped(
          "insert into isolation19.books(org,scenario,seq,state) values($1,$2,1,$3::jsonb) on conflict do nothing returning seq",
          [org, name, JSON.stringify(state)],
        );
        return response({ restored: !!saved }, saved ? 201 : 409);
      }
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
          "insert into isolation19.books as b(org,scenario,seq,state) values($1,$2,1,$3::jsonb) on conflict(org,scenario) do update set seq=b.seq+1,state=excluded.state where b.seq=$4 returning seq",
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
