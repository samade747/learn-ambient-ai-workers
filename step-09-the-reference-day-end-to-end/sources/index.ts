import { neon } from "@neondatabase/serverless";
import { sign } from "../src/triggers/envelope";
import { McpServer, createMcpHandler } from "@modelcontextprotocol/server";
import { z } from "zod";
import data from "./data.json";
import { instant, timeline } from "../src/contracts/fixtures";
import { identity, type Keys } from "../src/contracts/identity";
const sources = data.map(({ tenant, items }) =>
  timeline.parse({ tenant, items }),
);
const kinds = {
  mail_search: "message",
  bank_transactions: "bank",
  calendar_list: "calendar",
  documents_read: "document",
};
const input = z.strictObject({
  at: instant,
  ids: z.array(z.string()).max(80).optional(),
});
export default {
  async fetch(
    req: Request,
    env: Keys & {
      REPLAY_KEY?: string;
      TIMELINE?: Queue;
      DATABASE_URL?: string;
    },
  ) {
    const tenant = identity(req, env);
    if (!tenant) return new Response(null, { status: 401 });
    let off: string[] = [];
    if (env.DATABASE_URL) {
      const sql = neon(env.DATABASE_URL);
      const [, rows] = await sql.transaction([
        sql.query("SELECT set_config('app.org_id',$1,true)", [tenant]),
        sql.query(
          "SELECT data->'disconnected' AS off FROM duty_versions ORDER BY seq DESC LIMIT 1",
        ),
      ]);
      off = rows[0]?.off ?? [];
    }
    const connected = (kind: string) =>
      !off.includes(
        ({ message: "mail", document: "documents" } as Record<string, string>)[
          kind
        ] ?? kind,
      );
    if (new URL(req.url).pathname === "/replay" && req.method === "POST") {
      if (
        !env.TIMELINE ||
        !env.REPLAY_KEY ||
        req.headers.get("x-replay") !== env.REPLAY_KEY
      )
        return new Response(null, { status: 403 });
      const { provider, mode, copies, batch, through } = z
        .strictObject({
          provider: z.enum(["cpu", "workers-ai"]),
          mode: z.enum(["day", "outage", "reply", "idle", "double"]),
          batch:z.uuid().optional(), through:z.enum(["07:30","08:00","08:01","08:15","08:30"]).optional(),
          copies: z.int().min(1).max(2),
        })
        .parse(await req.json());
      const source = sources.find((s) => s.tenant === tenant)!;
      const rows =
        mode === "idle" || mode === "reply"
          ? []
          : source.items.filter((x) => !x.private && connected(x.kind) && (!through || x.at.slice(11,16)<=through));
      const id = crypto.randomUUID();
      const payload = JSON.stringify({
        id,
        tenant,
        source: source.tenant,
        provider,
        mode,
        batch,
        rows: copies === 2 ? [...rows, ...rows] : rows,
      });
      await env.TIMELINE.send({
        payload,
        signature: await sign(env.REPLAY_KEY, payload),
      });
      return Response.json(
        { id, received: rows.length * copies },
        { status: 202 },
      );
    }
    if (new URL(req.url).pathname !== "/mcp" || req.method !== "POST")
      return new Response(null, { status: 405 });
    const handler = createMcpHandler(() => {
      const server = new McpServer({
        name: "ambient-step-09-sources",
        version: "1.0.0",
      });
      for (const [name, kind] of Object.entries(kinds)) {
        server.registerTool(
          name,
          {
            description:
              "Read arrived " +
              kind +
              " items for the authenticated organization",
            annotations: {
              readOnlyHint: true,
              destructiveHint: false,
              openWorldHint: false,
            },
            inputSchema: input,
          },
          async ({ at, ids }) => {
            const items = sources
              .filter((t) => t.tenant === tenant)
              .flatMap((t) => t.items)
              .filter(
                (i) =>
                  !i.private &&
                  i.kind === kind &&
                  connected(kind) &&
                  Date.parse(i.at) <= Date.parse(at) &&
                  (!ids || ids.includes(i.id)),
              );
            return {
              structuredContent: { items },
              content: [
                { type: "text" as const, text: JSON.stringify({ items }) },
              ],
            };
          },
        );
      }
      return server;
    });
    return handler.fetch(req, {
      authInfo: { clientId: tenant, token: "scoped", scopes: ["read"] },
    });
  },
};
