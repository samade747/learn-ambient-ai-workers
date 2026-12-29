import { neon } from "@neondatabase/serverless";
export function archive(url: string, org: string) {
  const sql = neon(url);
  const scope = () =>
    sql.query("SELECT set_config('app.org_id',$1,true)", [org]);
  async function save(
    stream: string,
    task: string,
    rev: number,
    body: unknown,
    delivery: string,
    interrupt: boolean,
    crash = 0,
  ) {
    const key = [org, stream, task];
    const fail = () => sql.query("SELECT 1/0");
    await sql.transaction([
      scope(),
      sql.query(
        "INSERT INTO intake.alert_tasks VALUES($1,$2,$3) ON CONFLICT DO NOTHING",
        key,
      ),
      ...(crash === 1 ? [fail()] : []),
      sql.query(
        "INSERT INTO intake.alert_revisions VALUES($1,$2,$3,$4,$5::jsonb) ON CONFLICT DO NOTHING",
        [...key, rev, JSON.stringify(body)],
      ),
      ...(crash === 2 ? [fail()] : []),
      ...(interrupt
        ? [
            sql.query(
              "INSERT INTO intake.alerts VALUES($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING",
              [...key, rev, delivery],
            ),
          ]
        : []),
      ...(crash === 3 ? [fail()] : []),
    ]);
  }
  async function list(stream: string) {
    const [, rows] = await sql.transaction([
      scope(),
      sql.query(
        "SELECT task,rev,delivery,body FROM intake.alerts JOIN intake.alert_revisions USING(org_id,stream,task,rev) WHERE stream=$1 ORDER BY task,rev",
        [stream],
      ),
    ]);
    return rows;
  }
  async function work(stream:string) {
    const [,bills,briefs]=await sql.transaction([scope(),
      sql.query("SELECT task,rev,body FROM intake.alert_revisions WHERE stream=$1 ORDER BY task,rev",[stream]),
      sql.query("SELECT body FROM intake.drafts JOIN intake.inbox USING(org_id,id) WHERE stream=$1 AND task='brief' ORDER BY id DESC LIMIT 1",[stream])
    ]);
    return {bills,brief:briefs[0]?.body};
  }
  return { save, list, work };
}
