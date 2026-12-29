import { z } from "zod";
import { neon } from "@neondatabase/serverless";
import { book } from "../duties/store";
import { identity } from "../contracts/identity";
import { archive } from "../records/alerts";
import { db } from "../db";
import { databaseLog, classify } from "../models/port";
import { decide, policy } from "./rules";
const row = z.strictObject({
  tenant: z.enum(["sunrise", "crescent"]),
  id: z.string().max(90),
  task: z.string().min(1).max(90),
  text: z.string().max(240),
  source: z.string().max(20),
  fact: z.string().max(40),
  duty: z.enum(["brief", "bills", "close", "missing"]),
  at: z.iso.datetime({ offset: true }).refine((x) => x.endsWith("+05:00")),
});
const test = z.strictObject({
  provider: z.enum(["cpu", "workers-ai"]),
  run: z.int().min(1).max(3),
  batch: z.int().min(0).max(11),
  events: z.array(row).min(1).max(8),
});
export async function alerts(req: Request, env: Env) {
  const org = identity(req, env);
  if (!org) return new Response(null, { status: 401 });
  const url = new URL(req.url);
  if (!env.DATABASE_URL) return new Response(null, { status: 503 });
  if (req.method === "GET")
    return Response.json(
      await archive(env.DATABASE_URL, org).list(
        "eight-" + (url.searchParams.get("stream") ?? "workers-ai-day"),
      ),
      { headers: { "cache-control": "no-store" } },
    );
  if (
    req.method !== "POST" ||
    !env.REPLAY_KEY ||
    req.headers.get("x-replay") !== env.REPLAY_KEY
  )
    return new Response(null, { status: 403 });
  const parsed = test.safeParse(await req.json().catch(() => null));
  if (!parsed.success || parsed.data.events.some((e) => e.tenant !== org))
    return new Response(null, { status: 400 });
  const { run, batch, events, provider } = parsed.data;
  const sql = neon(env.DATABASE_URL),
    key = [provider, run, batch].join("-");
  const scope = () =>
    sql.query("SELECT set_config('app.org_id',$1,true)", [org]);
  const [, previous] = await sql.transaction([
    scope(),
    sql.query("SELECT body FROM intake.alert_trials WHERE id=$1", [key]),
  ]);
  if (previous.length)
    return JSON.stringify(previous[0].body.ids) ===
      JSON.stringify(events.map((e) => e.id))
      ? Response.json(previous[0].body)
      : new Response(null, { status: 409 });
  const {
    data: { current },
  } = await book(env.DATABASE_URL, org).load();
  const start = Date.now();
  const proposal = await classify(
    env,
    databaseLog(db(env)),
    org,
    provider,
    events.map((e) => e.text),
  );
  const results = events.map((e, i) => ({
    id: e.id,
    ...decide(
      e,
      current[e.duty]?.interruption ?? policy(e.duty),
      proposal.bits[i] === "1",
    ),
  }));
  const body = {
    ids: events.map((e) => e.id),
    proposal,
    results,
    ms: Date.now() - start,
  };
  const [, saved] = await sql.transaction([
    scope(),
    sql.query(
      "INSERT INTO intake.alert_trials VALUES($1,$2,$3::jsonb) ON CONFLICT DO NOTHING RETURNING body",
      [org, key, JSON.stringify(body)],
    ),
  ]);
  return Response.json(saved[0]?.body ?? body);
}
