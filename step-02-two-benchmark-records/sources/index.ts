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
  async fetch(req: Request, env: Keys) {
    const tenant = identity(req, env);
    if (!tenant) return new Response(null, { status: 401 });
    if (new URL(req.url).pathname !== "/mcp" || req.method !== "POST")
      return new Response(null, { status: 405 });
    const handler = createMcpHandler(() => {
      const server = new McpServer({
        name: "ambient-step-02-sources",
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
