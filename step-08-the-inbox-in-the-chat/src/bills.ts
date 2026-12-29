import { book } from "./duties/store";
import { resume } from "./records/resume";
import { identity } from "./contracts/identity";
import { read } from "./mcp";
import { db } from "./db";
import { databaseLog, propose } from "./models/port";
import { records } from "./records/index";
import { verifyOptions } from "./money/index";
export async function bills(req: Request, env: Env) {
  const org = identity(req, env);
  if (!org) return new Response(null, { status: 401 });
  if (!env.DATABASE_URL) return new Response(null, { status: 503 });
  const q = new URL(req.url).searchParams;
  const provider = q.get("provider") ?? "workers-ai";
  const time = q.get("time") ?? "08:00";
  if (
    (provider !== "cpu" && provider !== "workers-ai") ||
    !["08:00", "08:01", "08:15", "08:30"].includes(time)
  )
    return new Response(null, { status: 400 });
  // A fixed second namespace for release verification, never arbitrary caller IDs.
  const key =
    "step06-" + (q.get("release") === "1" ? "release-MF-2291-" : "MF-2291-");
  const record = records(env.DATABASE_URL, org, key + provider);
  const rev = time === "08:30" ? 2 : 1;
  const existing = await resume(
    record.load,
    rev,
    req.method === "GET" || org !== "sunrise",
  );
  if (existing)
    return Response.json(existing, { status: existing.missing ? 409 : 200 });
  if (req.method !== "POST" || time === "08:15" || time === "08:01")
    return new Response(null, { status: 409 });
  const duty = (await book(env.DATABASE_URL, org).load()).data.current.bills;
  if (
    !duty ||
    duty.status !== "active" ||
    !["all", "metro-lahore"].includes(duty.scope)
  )
    return Response.json({
      notify: false,
      notice: duty?.status ?? "inactive",
      task: null,
    });
  if (provider === "cpu" && !env.AI_GATEWAY_TOKEN)
    return new Response(null, { status: 503 });
  const now = "2027-03-03T" + time + ":00+05:00";
  const get = (tool: string, ...ids: string[]) =>
    read(env.SOURCES, req.headers.get("authorization")!, tool, now, ids);
  const rows = (
    await Promise.all([
      get("mail_search", "asif"),
      get("documents_read", "mf-invoice", "run", "forecast"),
      get("bank_transactions", "bank-open", "bank-repair"),
      get("calendar_list", "payroll"),
    ])
  ).flat();
  let checked;
  try {
    checked = verifyOptions(rows, now, [1, 2, 3]);
  } catch (e) {
    return Response.json(
      {
        hold:
          e instanceof Error && e.message.startsWith("Nadia")
            ? e.message
            : "Check source data",
        options: [],
      },
      { status: 422 },
    );
  }
  const rank = () =>
    propose(
      env,
      databaseLog(db(env)),
      org,
      provider,
      JSON.stringify({
        cash: checked.cash,
        reserve: checked.reserve,
        bill: checked.bill,
        terms:
          "Thursday or cash on delivery, Friday approved, Monday forecast only",
      }),
    );
  // On a transient failure reuse the last model ranking, never the old figures.
  const p = await rank().catch(async (error) => {
    if (rev !== 2) throw error;
    return record.previousProposal();
  });
  const detail = verifyOptions(rows, now, p.order);
  return Response.json(
    await record.save(
      rev,
      rev === 1 ? rows.find((r) => r.id === "asif")!.messageId! : "bank-repair",
      detail,
      p,
    ),
  );
}
