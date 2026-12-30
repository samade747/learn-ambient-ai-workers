import { neon } from "@neondatabase/serverless";
import { record } from "../../step-10-the-workers-own-identity/src/identity/core.js";
import { preview, authorize } from "./policy/authorize.js";
export async function transact(url, user, provider, scenario, request, fault) {
  const sql = neon(url),
    org = user.org;
  const task = (provider === "cpu" ? "finalcpu" : "finalai") + "-day-MF-2291";
  const scope = () =>
    sql.query("select set_config('app.org_id',$1,true)", [org]);
  for (let i = 0; i < 5; i++) {
    const [, result] = await sql.transaction([
      scope(),
      sql.query(
        `select w.principal,w.version::text source_version,b.version::text seq,b.state,
 (select x from jsonb_array_elements(w.rows) x where x->>'kind'='revision' and x->>'task'=$3 order by (x->>'revision')::int desc limit 1) as source,
 floor(extract(epoch from clock_timestamp())*1000)::bigint as ms
 from identity10.workers w left join approval11.books b on b.org=w.org and b.scenario=$2 where w.org=$1`,
        [org, scenario, task],
      ),
    ]);
    const row = result[0];
    if (!row || !row.source || row.source.provider !== provider)
      throw Error("denied: no task for this company");
    const state = row.state ?? {
      run: row.source.approvedRun,
      approvals: [],
      rows: [],
      outbox: [],
      receipts: [],
    };
    const s = {
      ...state,
      p: row.principal,
      source: row.source,
      version: row.source_version,
      scenario,
    };
    if (!request) {
      return {
        actor: s.p.actor,
        role: user.role,
        provider,
        run: s.run,
        changed: !!s.changed,
        proposals:
          s.changed || user.role === "viewer"
            ? []
            : await Promise.all(["send", "remove"].map((a) => preview(s, a))),
        receipts:
          user.role === "viewer"
            ? s.receipts.map(({ action, status }) => ({ action, status }))
            : s.receipts,
        activity: s.rows.map(({ kind, at }) => ({ kind, at })),
        outboxCount: s.outbox.length,
      };
    }
    const before = JSON.stringify(state);
    let answer;
    if (fault === "bank") {
      s.changed = true;
      answer = { status: "review required" };
    } else answer = await authorize(s, user, request, Number(row.ms), fault);
    const { p, source, version, scenario: unused, ...updated } = s;
    if (JSON.stringify(updated) === before) return answer;
    record(
      s,
      { duty: "bills", task, revision: source.revision, provider },
      fault === "bank"
        ? "source changed"
        : request.op === "approve"
          ? "approved"
          : answer.status,
      {
        approval: answer.id ?? request.id ?? null,
        action: request.action ?? null,
        key: answer.key ?? null,
      },
    );
    const expires =
      request.op === "execute" && answer.status && !answer.reconciled
        ? s.approvals.find((a) => a.id === request.id)?.expires
        : null;
    const [, saved] = await sql.transaction([
      scope(),
      sql.query(
        `with current_source as (select org from identity10.workers where org=$1 and version=$4::bigint for share)
 insert into approval11.books as b(org,scenario,state,version)
 select org,$2,$3::jsonb,1 from current_source where ($6::bigint is null or extract(epoch from clock_timestamp())*1000<$6::bigint)
 on conflict(org,scenario) do update set state=excluded.state,version=b.version+1 where b.version=$5::bigint returning version`,
        [
          org,
          scenario,
          JSON.stringify(updated),
          version,
          row.seq ?? 0,
          expires,
        ],
      ),
    ]);
    if (saved.length) return answer;
  }
  throw Error("stale or busy, reload the current review");
}
