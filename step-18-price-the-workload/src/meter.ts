import { neon } from "@neondatabase/serverless";
import { openMonth, reserve, period, watching } from "./allowance.js";
// Compare and swap the tenant ledger before any outbound request.
export async function meter(env, org, event = null, drill = false) {
  const sql = neon(env.DATABASE_URL);
  const key = drill ? "monthly-rehearsal" : "monthly";
  const query = async (q, args = []) =>
    (
      await sql.transaction([
        sql.query("select set_config('app.org_id',$1,true)", [org]),
        sql.query(q, [org, key, ...args]),
      ])
    )[1][0];
  for (let attempt = 0; attempt < 8; attempt++) {
    const row = await query(
      "select state,seq from isolation18.books where org=$1 and scenario=$2",
    );
    const month = period(Date.now());
    const s = row?.state ?? openMonth(org, month);
    const result = event ? reserve(s, event, month, org) : { decision: "view" };
    if (event && result.decision !== "duplicate") {
      const saved = await query(
        "insert into isolation18.books as b(org,scenario,seq,state) values($1,$2,1,$3::jsonb) on conflict(org,scenario) do update set seq=b.seq+1,state=excluded.state where b.seq=$4 returning seq",
        [JSON.stringify(s), row?.seq ?? 0],
      );
      if (!saved) continue;
    }
    return {
      ...result,
      month,
      used: month === s.month ? s.used : 0,
      limit: watching.limit,
      notices: s.notices,
      queue: s.queue,
    };
  }
  throw Error("conflict");
}

// Only an admitted trigger can issue a single-use permit. Other callers
// reserve directly at the model port. A JSON request cannot mint a permit.
const permits = new WeakMap<object, string>();
const identity = (org, id, provider) => JSON.stringify([org, id, provider]);
export async function trigger(env, org, event, drill = false) {
  const status = await meter(env, org, event, drill);
  const permit = {};
  if (status.decision === "admit")
    permits.set(permit, identity(org, event.id, event.provider));
  return { status, permit };
}
export async function checkPort(env, { org, id, provider, permit }) {
  if (permit) {
    if (permits.get(permit) !== identity(org, id, provider))
      throw Error("denied");
    permits.delete(permit);
    return;
  }
  const s = await meter(env, org, { id, provider, kind: "port" });
  if (s.decision !== "admit") throw Error(s.decision);
}
