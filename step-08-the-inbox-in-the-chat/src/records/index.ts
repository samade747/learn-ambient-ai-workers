import { neon } from "@neondatabase/serverless";
import type { verifyOptions } from "../money/index.ts";
export function records(url: string, org: string, id: string) {
  const sql = neon(url);
  const scope = () =>
    sql.query("SELECT set_config('app.org_id',$1,true)", [org]);
  async function load() {
    const [, rows] = await sql.transaction([
      scope(),
      sql.query(
        "SELECT rev,body FROM tasks JOIN drafts USING(org_id,id,rev) WHERE id=$1",
        [id],
      ),
    ]);
    return rows[0] ?? null;
  }
  async function save(
    rev: number,
    event: string,
    detail: ReturnType<typeof verifyOptions>,
    proposal: unknown,
  ) {
    const { rejected, ...draft } = detail;
    const params = [org, id, rev];
    const [, changed] = await sql.transaction([
      scope(),
      sql.query(
        "INSERT INTO tasks(org_id,id,rev,duty,duty_version) SELECT $1,$2,$3,duty,(config->>'version')::int FROM duties WHERE org_id=$1 AND duty='bills' AND config->>'status'='active' AND config->>'scope' IN ('all','metro-lahore') ON CONFLICT(org_id,id) DO UPDATE SET rev=excluded.rev WHERE tasks.rev<excluded.rev RETURNING rev",
        params,
      ),
      sql.query(
        "INSERT INTO event_keys SELECT org_id,id,$4 FROM tasks WHERE org_id=$1 AND id=$2 AND rev=$3 ON CONFLICT DO NOTHING",
        [...params, event],
      ),
      sql.query(
        "INSERT INTO task_revisions SELECT org_id,id,rev,$4::jsonb FROM tasks WHERE org_id=$1 AND id=$2 AND rev=$3 ON CONFLICT DO NOTHING",
        [...params, JSON.stringify({ proposal, rejected })],
      ),
      sql.query(
        "INSERT INTO drafts SELECT org_id,id,rev,$4::jsonb FROM tasks WHERE org_id=$1 AND id=$2 AND rev=$3 ON CONFLICT DO NOTHING",
        [...params, JSON.stringify(draft)],
      ),
    ]);
    return { task: await load(), notify: changed.length === 1 };
  }
  async function previousProposal() {
    const [, rows] = await sql.transaction([
      scope(),
      sql.query("SELECT detail FROM task_revisions WHERE id=$1 AND rev=1", [
        id,
      ]),
    ]);
    return { ...rows[0].detail.proposal, reused: true };
  }
  return { load, save, previousProposal };
}
