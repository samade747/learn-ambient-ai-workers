import { db } from "./db";
import { shared } from "./coordinator";
import { CLIENTS } from "./contract";
import type { Params } from "./reconcile";

export const pid = (client: string, month: string) =>
  `recon-${client}-${month}`;
export async function startOnce(env: Env, params: Params) {
  try {
    return await env.RECONCILE.create({ id: params.processId, params });
  } catch (e) {
    if (!/instance[. _-]already[ _-]exists/i.test(String(e))) throw e;
    return env.RECONCILE.get(params.processId);
  }
}
export function event(env: Env, id: string, kind: string, body: object) {
  return db(env).query(
    "INSERT INTO process_events VALUES($1,$2,$3,$4) ON CONFLICT(event_id) DO NOTHING RETURNING event_id",
    [id + ":" + kind, id, kind, JSON.stringify(body)],
  );
}
export async function delegate(env: Env, p: Params, ctx?: DurableObjectState) {
  const { processId: id, client, month, conversation } = p;
  if (
    !CLIENTS.some((c) => c.id === client) ||
    !/^\d{4}-(0[1-9]|1[0-2])$/.test(month) ||
    id !== pid(client, month)
  )
    throw Error("Invalid assignment");
  if (await shared(env).isRevoked()) return "refused: the worker is revoked";
  const q = db(env);
  const by = conversation ? "ana.morales" : "schedule";
  await q.query(
    `INSERT INTO processes(process_id,client,month,worker_id,definition,conversation,authorized_by,status)
 VALUES($1,$2,$3,'brightline-ap','reconcile@34.1',$4,$5,'started') ON CONFLICT(process_id) DO NOTHING`,
    [id, client, month, conversation ?? null, by],
  );
  const [record] = await q.query(
    "SELECT conversation,status FROM processes WHERE process_id=$1",
    [id],
  );
  const owner = record.conversation ?? undefined;
  const claimed =
    owner === conversation
      ? await event(env, id, "claimed", { conversation: owner })
      : [];
  if (record.status === "started") {
    if (await shared(env).isRevoked()) return "refused: the worker is revoked";
    await startOnce(env, { client, month, processId: id, conversation: owner });
    if (ctx && (await env.LEDGER.getByName("ledger").takeCrash("after-create")))
      ctx.abort("crash after create");
  }
  if (ctx && conversation === owner) {
    const s = ctx.storage.sql;
    ctx.storage.transactionSync(() => {
      s.exec("INSERT OR IGNORE INTO assignments VALUES(?,?)", id, by);
      s.exec(
        "INSERT OR IGNORE INTO outbox VALUES(?,'started',0)",
        id + ":started",
      );
    });
    await event(env, id, "started", { conversation: owner });
    s.exec("UPDATE outbox SET sent=1 WHERE eventId=?", id + ":started");
  } else if (!owner) await event(env, id, "started", {});
  return claimed.length
    ? "started " + id
    : id + " is already running; I did not start a second one";
}

export async function inspect(env: Env, id: string) {
  const q = db(env);
  const [record] = await q.query(
    "SELECT * FROM processes WHERE process_id=$1",
    [id],
  );
  if (!record) return { error: "unknown process" };
  const [review] = await q.query(
    "SELECT body FROM process_events WHERE event_id=$1",
    [id + ":review_requested"],
  );
  const [publication] = await q.query(
    "SELECT * FROM publications WHERE process_id=$1",
    [id],
  );
  const workflow = await (await env.RECONCILE.get(id)).status();
  return {
    record,
    workflow,
    publication,
    reviewLink: review ? JSON.parse(review.body).link : undefined,
  };
}
export async function check(env: Env, months: string[]) {
  const drift: string[] = [];
  for (const m of months)
    for (const c of CLIENTS) {
      const id = pid(c.id, m);
      try {
        const x = await inspect(env, id);
        if (!x.record) {
          drift.push(id + ": missing record");
          continue;
        }
        const started = await db(env).query(
          "SELECT event_id FROM process_events WHERE event_id=$1",
          [id + ":started"],
        );
        if (!started.length) drift.push(id + ": missing start event");
        if ((x.record.status === "published") !== Boolean(x.publication))
          drift.push(id + ": publication mismatch");
        if (
          x.workflow?.status === "errored" ||
          x.workflow?.status === "unknown" ||
          (x.workflow?.status === "complete" &&
            ["started", "waiting_review"].includes(x.record.status))
        )
          drift.push(id + ": workflow mismatch");
      } catch {
        drift.push(id + ": unavailable workflow");
      }
    }
  return drift;
}
export async function cron(env: Env, now: Date) {
  const started: string[] = [];
  for (const c of CLIENTS) {
    const parts = Object.fromEntries(
      new Intl.DateTimeFormat("en-US", {
        timeZone: c.timeZone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        hourCycle: "h23",
      })
        .formatToParts(now)
        .map((x) => [x.type, x.value]),
    );
    if (parts.day !== "01" || parts.hour !== "06") continue;
    const month = new Date(Date.UTC(+parts.year, +parts.month - 2, 1))
      .toISOString()
      .slice(0, 7);
    started.push(
      await delegate(env, { client: c.id, month, processId: pid(c.id, month) }),
    );
  }
  const prev = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1),
  )
    .toISOString()
    .slice(0, 7);
  return { started, drift: await check(env, [prev]) };
}
