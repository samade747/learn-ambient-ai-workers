import { neon } from "@neondatabase/serverless";
import { z } from "zod";
import { execute } from "./control.js";
import { machine } from "./machine";
const request = z.strictObject({
  op: z.enum(["prepare", "review", "download", "analysis", "quiet", "balance"]),
  provider: z.enum(["workers-ai", "cpu"]).default("workers-ai"),
  query: z.string().min(1).max(250).optional(),
});
const reply = (value: any, status = 200) =>
  Response.json(value, { status, headers: { "Cache-Control": "no-store" } });
export async function closeDuty(
  env: any,
  provider: string,
  op: string,
  query?: string,
) {
  const sql = neon(env.DATABASE_URL),
    name = "close-2027-02-" + provider;
  const scoped = async (q: string, args: any[]) =>
    (
      await sql.transaction([
        sql.query("select set_config('app.org_id','sunrise',true)"),
        sql.query(q, args),
      ])
    )[1][0]?.state;
  const get = () =>
    scoped(
      "select state from isolation16.books where org='sunrise' and scenario=$1",
      [name],
    );
  const m = machine(env, "sunrise", provider);
  if (op === "review") return reply((await get()) || { status: "pending" });
  if (op === "download") {
    if ((await get())?.status !== "review")
      return reply({ error: "No verified workbook" }, 409);
    const xml = await m.download();
    return xml
      ? new Response(xml, {
          headers: {
            "content-type": "application/xml",
            "content-disposition": 'attachment; filename="close.xml"',
            "cache-control": "no-store",
          },
        })
      : reply({}, 410);
  }
  if (op === "balance")
    return reply({
      route: "record tool",
      balancePKR: 150000,
      source: "bank-repair.csv",
      starts: 0,
    });
  if (op === "quiet") return reply({ status: "quiet", starts: 0 });
  if (op === "analysis" && !query) return reply({}, 400);
  const prior = await get();
  const retry =
    op === "prepare" &&
    prior &&
    ((prior.status === "running" && Date.now() - prior.at > 180000) ||
      (prior.status === "held" &&
        prior.meter?.starts === 0 &&
        env.COMPUTER &&
        env.FOLDERS));
  if (op === "prepare" && prior && !retry) return reply(prior);
  if (op === "analysis" && prior?.status !== "review")
    return reply({ error: "No verified close" }, 409);
  const reserve = op === "analysis" ? name + "-analysis" : name;
  const running = JSON.stringify({ status: "running", at: Date.now() });
  const claimed = retry
    ? await scoped(
        "update isolation16.books set state=$2::jsonb,seq=seq+1 where org='sunrise' and scenario=$1 and state=$3::jsonb returning state",
        [reserve, running, JSON.stringify(prior)],
      )
    : await scoped(
        "insert into isolation16.books values('sunrise',$1,0,$2::jsonb) on conflict do nothing returning state",
        [reserve, running],
      );
  if (!claimed) return reply({ status: "already requested" }, 409);
  let result;
  try {
    result = await execute(
      {
        org: "sunrise",
        provider,
        task: "close",
        query: op === "analysis" ? query : undefined,
      },
      m,
    );
  } catch {
    result = { status: "held", item: "Imran · close failed. No release." };
  }
  const state = {
    ...result,
    provider,
    task: "prepare-close-workbook",
    org: "sunrise",
    period: "2027-02",
    at: Date.now(),
  };
  return reply(
    await scoped(
      "update isolation16.books set state=$2::jsonb,seq=seq+1 where org='sunrise' and scenario=$1 and state=$3::jsonb returning state",
      [reserve, JSON.stringify(state), running],
    ),
  );
}
export async function closeRoute(req: Request, env: any) {
  const key = req.headers.get("authorization");
  if (
    req.method !== "POST" ||
    !env.IMRAN_REVIEW_KEY ||
    key !== "Bearer " + env.IMRAN_REVIEW_KEY
  )
    return reply({}, 403);
  const a = request.safeParse(await req.json().catch(() => null));
  if (!a.success) return reply({}, 400);
  return closeDuty(env, a.data.provider, a.data.op, a.data.query);
}
