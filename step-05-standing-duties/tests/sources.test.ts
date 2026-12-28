import { it, expect } from "vitest";
import { bindings as e } from "./bindings";
import { read } from "../src/mcp";
const now = "2027-03-03T08:29:00+05:00";
const a = "Bearer " + e.SUNRISE_KEY,
  b = "Bearer " + e.CRESCENT_KEY;
it("separates matching invoice numbers in both directions", async () => {
  for (const [key, id] of [
    [a, "mf-invoice"],
    [b, "cs-invoice"],
  ]) {
    const rows = await read(e.SOURCES, key, "documents_read", now, [
      "mf-invoice",
      "cs-invoice",
    ]);
    expect(rows.map((r) => r.id)).toEqual([id]);
    expect(rows[0].invoice).toBe("MF-2291");
  }
});
it("rejects unknown callers, private calendar and future records", async () => {
  await expect(
    read(e.SOURCES, "Bearer invalid", "mail_search", now, ["asif"]),
  ).rejects.toThrow("401");
  expect(
    await read(e.SOURCES, a, "bank_transactions", now, [
      "bank-repair",
      "cs-bank",
    ]),
  ).toEqual([]);
  expect(
    await read(e.SOURCES, a, "calendar_list", now, ["personal", "cs-private"]),
  ).toEqual([]);
  expect(await read(e.SOURCES, a, "mail_search", now, ["cs-mail"])).toEqual([]);
});
it("advertises exactly four read-only tools and never accepts a tenant parameter", async () => {
  const rpc = async (method: string, params: Record<string, unknown>) => {
    const req = await e.SOURCES.fetch("https://sandbox/mcp", {
      method: "POST",
      headers: {
        authorization: a,
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
        "MCP-Protocol-Version": "2026-07-28",
        "Mcp-Method": method,
        ...(method === "tools/call" ? { "Mcp-Name": "documents_read" } : {}),
      },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: "check",
        method,
        params: {
          ...params,
          _meta: {
            "io.modelcontextprotocol/protocolVersion": "2026-07-28",
            "io.modelcontextprotocol/clientCapabilities": {},
          },
        },
      }),
    });
    return req.json<{
      error?: unknown;
      result?: {
        tools?: { name: string; annotations: { readOnlyHint: boolean } }[];
        isError?: boolean;
      };
    }>();
  };
  const list = await rpc("tools/list", {});
  expect(list.result?.tools?.map((x) => x.name).sort()).toEqual([
    "bank_transactions",
    "calendar_list",
    "documents_read",
    "mail_search",
  ]);
  expect(list.result?.tools?.every((x) => x.annotations.readOnlyHint)).toBe(
    true,
  );
  const forged = await rpc("tools/call", {
    name: "documents_read",
    arguments: { tenant: "crescent", at: now, ids: ["cs-invoice"] },
  });
  expect(Boolean(forged.error || forged.result?.isError)).toBe(true);
});
