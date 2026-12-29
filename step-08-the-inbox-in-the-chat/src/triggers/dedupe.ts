export function eventKey(org: string, stream: string, r: any) {
  const id =
    r.kind === "message"
      ? r.messageId
      : r.kind === "document" && r.invoice
        ? [r.supplier, r.invoice, r.revision ?? 1]
        : r.kind === "calendar"
          ? [r.id, r.at]
          : r.id;
  if (!id) throw Error("Missing identity");
  return JSON.stringify([org, stream, r.kind, id]);
}
export function actionKey(r: any) {
  return JSON.stringify([r.supplier, r.invoice ?? r.id, r.revision ?? 1]);
}
export function unique<T>(rows: T[], key: (x: T) => string) {
  const seen = new Set<string>();
  return rows.filter((x) => {
    const id = key(x);
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}
export function claimable(
  row: { status: string; until: number } | undefined,
  now: number,
) {
  return !row || (row.status === "processing" && row.until <= now);
}

import { neon } from "@neondatabase/serverless";
export function intake(url: string, org: string, stream: string) {
  const sql = neon(url);
  const scope = () =>
    sql.query("SELECT set_config('app.org_id',$1,true)", [org]);
  async function claim(
    rows: { id: string; body: unknown }[],
    now: number,
    token: string,
  ) {
    const [, out] = await sql.transaction([
      scope(),
      sql.query(
        `
 INSERT INTO intake.event_keys AS e(org_id,id,stream,status,lease,claim,body)
 SELECT $1,x.id,$2,'processing',$3::bigint+120000,$4,x.body
 FROM jsonb_to_recordset($5::jsonb) x(id text,body jsonb) ORDER BY x.id
 ON CONFLICT(org_id,id) DO UPDATE SET lease=excluded.lease,claim=excluded.claim
 WHERE e.status='processing' AND e.lease<=$3::bigint
 RETURNING id,body`,
        [org, stream, now, token, JSON.stringify(rows)],
      ),
    ]);
    return out;
  }
  async function finish(
    token: string,
    delivery: string,
    count: number,
    actions: unknown[],
    report: unknown,
  ) {
    // Fence an expired handler before any write. A lost claim aborts the transaction.
    await sql.transaction([
      scope(),
      sql.query(
        `
 WITH closed AS (UPDATE intake.event_keys SET status='done' WHERE claim=$1 AND status='processing' RETURNING id)
 SELECT 1/(CASE WHEN count(*)=$2::int THEN 1 ELSE 0 END) FROM closed`,
        [token, count],
      ),
      sql.query(
        `INSERT INTO intake.drafts
 SELECT $1,x.id,$2,x.task,x.body FROM jsonb_to_recordset($3::jsonb) x(id text,task text,body jsonb)
 ON CONFLICT DO NOTHING`,
        [org, stream, JSON.stringify(actions)],
      ),
      sql.query(
        `INSERT INTO intake.inbox SELECT $1,x.id,x.notify FROM jsonb_to_recordset($2::jsonb) x(id text,notify boolean) ON CONFLICT DO NOTHING`,
        [org, JSON.stringify(actions)],
      ),
      sql.query(
        "INSERT INTO intake.runs VALUES($1,$2,$3,$4::jsonb) ON CONFLICT DO NOTHING",
        [org, delivery, stream, JSON.stringify(report)],
      ),
    ]);
  }
  async function read() {
    const [, events, drafts, runs] = await sql.transaction([
      scope(),
      sql.query(
        "SELECT status,count(*)::int AS total FROM intake.event_keys WHERE stream=$1 GROUP BY status",
        [stream],
      ),
      sql.query(
        "SELECT id,task,body,notify FROM intake.drafts JOIN intake.inbox USING(org_id,id) WHERE stream=$1 ORDER BY id",
        [stream],
      ),
      sql.query("SELECT id,report FROM intake.runs WHERE stream=$1", [stream]),
    ]);
    return { events, drafts, runs };
  }
  return { claim, finish, read };
}
