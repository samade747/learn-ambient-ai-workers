import { memory } from "./memory";
import { oauthRoute } from "./inbox/oauth";
import { actor } from "./inbox/index";
import { desk } from "./inbox/index";
import { alerts } from "./alerts/http";
import { event } from "./duties/index";
import { consume, inbox } from "./triggers/consume";
import { duties } from "./duties/http";
import { sign } from "./triggers/envelope";
import { trial } from "./models/trial";
import { ask, citation } from "./level0";
import { identity } from "./contracts/identity";
import { read } from "./mcp";
import { queue, receive, drain } from "./events";
import { inspect, check, cron } from "./handoff";
import { retryReviews, reviewEndpoint } from "./review";
import { shared } from "./coordinator";
import { db } from "./db";
import { verify } from "./approvals";
import { z } from "zod";

const id = z.string().regex(/^[\w-]{1,128}$/);
const submit = z.object({ text: z.string().min(1).max(4096), operationId: id });
const json = Response.json.bind(Response);
export default {
  async queue(
    batch: MessageBatch<any>,
    env: Env,
    ctx: ExecutionContext,
    interrupt = false,
  ) {
    if (batch.queue !== "ambient-step-09-timeline")
      return queue(batch, env, ctx, interrupt);
    for (const msg of batch.messages) {
      try {
        await consume(env, msg.body);
        msg.ack();
      } catch (e) {
        console.warn("timeline failed", e instanceof Error ? e.name : "error");
        msg.retry({ delaySeconds: 125 });
      }
    }
  },
  async scheduled(controller: ScheduledController, env: Env) {
    console.log(await cron(env, new Date(controller.scheduledTime)));
    await retryReviews(env);
  },
  async fetch(req: Request, env: Env, ctx?: ExecutionContext): Promise<Response> {
    const url = new URL(req.url);
    if(url.pathname==="/memory") return memory(req,env).catch(()=>new Response(null,{status:503}));
    if(ctx && ((url.pathname==="/mcp" && !actor(req,env)) || ["/authorize","/token","/register"].includes(url.pathname) || url.pathname.startsWith("/.well-known/oauth-")))return oauthRoute(req,env,ctx);
    if (!(url.pathname === "/review" && url.searchParams.has("token")) && ["/demo/mcp", "/desk", "/review", "/whatsapp", "/mcp"].includes(url.pathname))
      return desk(req, env).catch(() => new Response(null, { status: 503 }));
    if (url.pathname === "/alerts")
      return alerts(req, env).catch((e) =>
        Response.json(
          {
            error:
              e instanceof z.ZodError ? "classifier-format" : "unavailable",
          },
          { status: 503 },
        ),
      );
    if (url.pathname === "/inbox") return inbox(req, env);
    if (url.pathname === "/duties/events") {
      if (
        req.method !== "POST" ||
        !env.EVENT_KEY ||
        !env.REPLAY_KEY ||
        req.headers.get("authorization") !== "Bearer " + env.EVENT_KEY
      )
        return new Response(null, { status: 403 });
      const input = z
        .strictObject({ events: z.array(event).min(1).max(100) })
        .safeParse(await req.json().catch(() => null));
      if (!input.success) return new Response(null, { status: 422 });
      const id = crypto.randomUUID();
      const payload = JSON.stringify({
        id,
        tenant: "sunrise",
        source: "sunrise",
        provider: "workers-ai",
        mode: "discovery",
        rows: [],
        feed: input.data.events,
      });
      await env.TIMELINE.send({
        payload,
        signature: await sign(env.REPLAY_KEY, payload),
      });
      return Response.json({ id }, { status: 202 });
    }
    if (url.pathname.startsWith("/duties"))
      return duties(req, env).catch(() =>
        Response.json({ error: "Duty store unavailable" }, { status: 503 }),
      );
    if (url.pathname === "/bills")
      return req.method === "GET"
        ? inbox(req, env)
        : new Response(null, { status: 405 });
    if (url.pathname === "/qualification") return trial(req, env);
    if (url.pathname === "/ask" || url.pathname === "/source") {
      const tenant = identity(req, env);
      if (!tenant) return new Response(null, { status: 401 });
      try {
        if (url.pathname === "/ask" && req.method === "POST") {
          if (!env.DATABASE_URL && env.LAB_TEST !== "yes")
            return new Response(null, { status: 503 });
          const input = ask.parse(await req.json());
          return Response.json(
            await env.AP_WORKER.getByName(tenant).respond(input),
          );
        }
        if (url.pathname === "/source" && req.method === "GET") {
          const { id, tool, at } = citation.parse(
            Object.fromEntries(url.searchParams),
          );
          const [source] = await read(
            env.SOURCES,
            req.headers.get("authorization")!,
            tool,
            at,
            [id],
          );
          return source
            ? Response.json(source)
            : new Response(null, { status: 404 });
        }
        return new Response(null, { status: 405 });
      } catch {
        return new Response(null, { status: 400 });
      }
    }
    if (env.LAB_TEST !== "yes") return new Response(null, { status: 404 });
    // The lab exposes debug controls and sensitive approval links. Keep them local.
    if (!["localhost", "127.0.0.1", "[::1]"].includes(url.hostname))
      return new Response(null, { status: 403 });
    const post = req.method === "POST";
    const get = req.method === "GET";
    const params = url.searchParams;
    try {
      const path34 = url.pathname,
        c = shared(env);
      if (post && path34 === "/events") return await receive(req, env);
      if (post && path34 === "/review")
        return await reviewEndpoint(req, env, params.get("token") ?? "");
      if (get && path34.startsWith("/process/"))
        return json(await inspect(env, id.parse(path34.slice(9))));
      if (get && path34 === "/web-events")
        return json(await db(env).query("SELECT * FROM web_events"));
      if (get && path34 === "/coordinator")
        return json({
          revoked: await c.isRevoked(),
          budget: await c.budget(),
          release: await c.activeRelease(),
        });
      if (post && path34 === "/coordinator/revoke") {
        const { reason, by } = z
          .object({ reason: z.string(), by: z.string() })
          .parse(await req.json());
        await c.revoke(reason, by);
        return json({ revoked: true });
      }
      if (post && path34 === "/coordinator/unrevoke") {
        await c.unrevoke(
          z.object({ by: z.string() }).parse(await req.json()).by,
        );
        return json(await drain(env));
      }
      if (path34 === "/cron")
        return json(await cron(env, new Date(params.get("at") ?? Date.now())));
      if (get && path34 === "/check")
        return json(
          await check(env, (params.get("months") ?? "2026-11").split(",")),
        );
      const extra = /^\/c\/([\w-]+)\/(outbox|reminders)$/.exec(path34);
      if (get && extra) {
        const w = env.AP_WORKER.getByName(extra[1]);
        return json(
          extra[2] === "outbox" ? await w.outbox() : await w.reminders(),
        );
      }
      const ledger = env.LEDGER.getByName("ledger");
      if (get && url.pathname === "/ledger") return json(await ledger.report());
      if (post && url.pathname === "/ledger/crash") {
        await ledger.armCrash(
          params.get("at") === "after-create" ? "after-create" : "post",
        );
        return json({ armed: true });
      }
      if (post && url.pathname === "/advance") {
        const ms = z.coerce.number().int().positive().parse(params.get("ms"));
        const names = z
          .array(id)
          .max(100)
          .parse(params.get("conversations")?.split(","));
        return json(
          await Promise.all(
            names.map((name) => env.AP_WORKER.getByName(name).advance(ms)),
          ),
        );
      }
      if (post && url.pathname === "/approve") {
        const token = params.get("token") ?? "";
        const claims = await verify(token, env.APPROVAL_SECRET);
        if (!claims) return json({ error: "Invalid token" }, { status: 403 });
        const body = z
          .object({
            approved: z.boolean(),
            reason: z.string().max(500).default(""),
          })
          .strict()
          .parse(await req.json());
        const result = await env.AP_WORKER.getByName(
          claims.conversation,
        ).approve(token, body.approved, body.reason);
        return json(result, { status: "error" in result ? 403 : 200 });
      }
      const path = /^\/c\/([^/]+)\/(status|usage|submit|wait)$/.exec(
        url.pathname,
      );
      if (path) {
        const worker = env.AP_WORKER.getByName(id.parse(path[1]));
        if (get && path[2] === "status") return json(await worker.status());
        if (get && path[2] === "usage") return json(await worker.usage());
        if (post && path[2] === "wait")
          return json(
            await worker.wait(
              submit.pick({ operationId: true }).parse(await req.json())
                .operationId,
            ),
          );
        if (post && path[2] === "submit") {
          const body = submit.parse(await req.json());
          return json(await worker.submit(body.text, body.operationId));
        }
      }
      return new Response(null, { status: 404 });
    } catch (e) {
      if (e instanceof z.ZodError || e instanceof SyntaxError)
        return json({ error: "Invalid request" }, { status: 400 });
      return json({ error: "Worker unavailable" }, { status: 500 });
    }
  },
};
