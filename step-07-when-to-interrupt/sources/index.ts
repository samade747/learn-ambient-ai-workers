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
    env: Keys & { REPLAY_KEY?: string; TIMELINE?: Queue },
  ) {
    const tenant = identity(req, env);
    if (!tenant) return new Response(null, { status: 401 });
    if (new URL(req.url).pathname === "/replay" && req.method === "POST") {
      if (
        !env.TIMELINE ||
        !env.REPLAY_KEY ||
        req.headers.get("x-replay") !== env.REPLAY_KEY
      )
        return new Response(null, { status: 403 });
      const { provider, mode, copies } = z
        .strictObject({
          provider: z.enum(["cpu", "workers-ai"]),
          mode: z.enum(["day", "outage", "reply", "idle","double"]),
          copies: z.int().min(1).max(2),
        })
        .parse(await req.json());
      const source = sources.find((s) => s.tenant === tenant)!;
      const rows =
        mode === "idle" || mode === "reply"
          ? []
          : source.items.filter((x) => !x.private);
      const id = crypto.randomUUID();
      const payload = JSON.stringify({
        id,
        tenant,
        source: source.tenant,
        provider,
        mode,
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
        name: "ambient-step-07-sources",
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
