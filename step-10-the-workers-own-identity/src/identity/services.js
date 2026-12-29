import { neon } from "@neondatabase/serverless";
import { identity } from "../../../step-09-the-reference-day-end-to-end/src/contracts/identity.ts";
import { memories } from "../../../step-09-the-reference-day-end-to-end/src/memory/index.ts";
import {
  classify,
  propose,
} from "../../../step-09-the-reference-day-end-to-end/src/models/port.ts";
export const auth = (req, env) => identity(req, env);
export async function store(env, org) {
  const sql = neon(env.DATABASE_URL);
  async function query(q, args) {
    const [, rows] = await sql.transaction([
      sql.query("select set_config('app.org_id',$1,true)", [org]),
      sql.query(q, args),
    ]);
    if (rows.length !== 1) throw Error("conflict");
    return rows[0];
  }
  const s = await query(
    "select principal p,rows,version from identity10.workers where org=$1",
    [org],
  );
  if (s.p.org !== org) throw Error("wrong principal");
  return {
    s,
    save: async () => {
      const row = await query(
        "update identity10.workers set rows=$1::jsonb,version=version+1 where org=$2 and version=$3 returning version",
        [JSON.stringify(s.rows), org, s.version],
      );
      s.version = row.version;
    },
    excluded: (id) => memories(env.DATABASE_URL, org).active(id),
  };
}
export function model(env, org, provider) {
  const log = { async start() {}, async finish() {} };
  return (kind, input) => {
    const bindings =
      provider === "cpu"
        ? {
            AI_ACCOUNT: env.AI_ACCOUNT,
            AI_GATEWAY_TOKEN:
              org === "sunrise"
                ? env.SUNRISE_CPU_TOKEN
                : env.CRESCENT_CPU_TOKEN,
          }
        : { AI: env.AI };
    return (kind === "classify" ? classify : propose)(
      bindings,
      log,
      org,
      provider,
      input,
    );
  };
}

export function sender(binding, EmailMessage) {
  return async ({ from, to, replyTo, body }) => {
    const raw = [
      "From: " + from,
      "To: " + to,
      "Reply-To: " + replyTo,
      "Subject: Ledger Desk review",
      "MIME-Version: 1.0",
      "Content-Type: text/plain; charset=UTF-8",
      "Content-Transfer-Encoding: 8bit",
      "",
      body.replaceAll("\n", "\r\n"),
    ].join("\r\n");
    await binding.send(new EmailMessage(from, to, raw));
  };
}
