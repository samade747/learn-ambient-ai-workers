import { policy } from "../alerts/rules";
import { neon } from "@neondatabase/serverless";
import { empty, type State } from "./index";
export function book(url: string, org: string) {
  const sql = neon(url);
  const scope = () =>
    sql.query("SELECT set_config('app.org_id',$1,true)", [org]);
  async function load(): Promise<{ seq: number; data: State }> {
    const [, rows] = await sql.transaction([
      scope(),
      sql.query("SELECT seq,data FROM duty_versions ORDER BY seq DESC LIMIT 1"),
    ]);
    if (rows.length) {
      const state = rows[0].data as State;
      for (const d of [
        ...Object.values(state.current),
        ...Object.values(state.pending),
      ]) {
        d.interruption ??= policy(d.id);
        d.quiet = d.interruption.quiet;
      }
    }
    return rows.length
      ? { seq: Number(rows[0].seq), data: rows[0].data }
      : { seq: 0, data: empty() };
  }
  async function commit(
    seq: number,
    s: State,
    role: string,
    channel: string,
    input: unknown,
  ) {
    const next = seq + 1;
    const write = (table: string, data: unknown) =>
      sql.query("INSERT INTO " + table + " VALUES($1,$2,$3::jsonb)", [
        org,
        next,
        JSON.stringify(data),
      ]);
    const ids = new Set([...Object.keys(s.current), ...Object.keys(s.pending)]);
    await sql.transaction([
      scope(),
      write("duty_versions", s),
      write("duty_requests", {
        role,
        channel,
        command: role === "feed" ? "incoming events" : input,
      }),
      write("duty_events", Object.values(s.seen)),
      write("duty_tasks", s.tasks),
      sql.query(
        "UPDATE duties SET proposed=NULL WHERE org_id=$1 AND proposed IS NOT NULL",
        [org],
      ),
      ...[...ids]
        .sort()
        .map((id) =>
          sql.query(
            "INSERT INTO duties(org_id,duty,config,proposed) VALUES($1,$2,$3::jsonb,$4::jsonb) ON CONFLICT(org_id,duty) DO UPDATE SET config=excluded.config,proposed=excluded.proposed",
            [
              org,
              id,
              JSON.stringify(s.current[id]) ?? null,
              JSON.stringify(s.pending[id]) ?? null,
            ],
          ),
        ),
    ]);
  }
  return { load, commit };
}
