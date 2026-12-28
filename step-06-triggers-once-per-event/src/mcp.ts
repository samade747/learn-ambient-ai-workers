import { item } from "./contracts/fixtures";
export async function read(
  service: Fetcher,
  auth: string,
  tool: string,
  at: string,
  ids: string[],
  signal?: AbortSignal,
) {
  const response = await service.fetch("https://sources.internal/mcp", {
    method: "POST",
    signal,
    headers: {
      Authorization: auth,
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
      "MCP-Protocol-Version": "2026-07-28",
      "Mcp-Method": "tools/call",
      "Mcp-Name": tool,
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: crypto.randomUUID(),
      method: "tools/call",
      params: {
        name: tool,
        arguments: { at, ids },
        _meta: {
          "io.modelcontextprotocol/protocolVersion": "2026-07-28",
          "io.modelcontextprotocol/clientCapabilities": {},
        },
      },
    }),
  });
  if (!response.ok) throw Error("source denied " + response.status);
  const rpc = await response.json<{
    result?: { structuredContent?: { items: unknown }; isError?: boolean };
  }>();
  if (!rpc.result?.structuredContent || rpc.result.isError)
    throw Error("source rejected");
  const rows = item.array().parse(rpc.result.structuredContent.items);
  if (
    rows.some(
      (r) =>
        r.private || !ids.includes(r.id) || Date.parse(r.at) > Date.parse(at),
    )
  )
    throw Error("source boundary");
  return rows;
}
