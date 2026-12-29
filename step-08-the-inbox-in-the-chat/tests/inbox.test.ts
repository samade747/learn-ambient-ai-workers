import { it, expect } from "vitest";
import {
  project,
  action,
  headline,
  allowed,
  mayWrite,
  keys,
} from "../src/inbox/policy";
import html from "../src/inbox/app.html?raw";
const draft = "<img src=x onerror=alert(1)>";
const rev = [
  {
    task: "bill",
    rev: 1,
    body: { options: [], sources: ["mf-invoice"], cash: 21000000 },
  },
  {
    task: "bill",
    rev: 2,
    body: { options: [], sources: ["bank-repair"], cash: 15000000 },
  },
];
const show = (role: string) => project(role, rev, { draft }, "private doctor");
it("one item", () => expect(show("owner").items).toHaveLength(1));
it("owner sees calendar", () =>
  expect(JSON.stringify(show("owner"))).toContain("private doctor"));
it("accountant no calendar", () =>
  expect(JSON.stringify(show("accountant"))).not.toContain("private doctor"));
it("accountant reads draft", () =>
  expect(JSON.stringify(show("accountant"))).toContain(draft));
it("viewer no draft", () =>
  expect(JSON.stringify(show("viewer"))).not.toContain(draft));
it("viewer no amount", () =>
  expect(JSON.stringify(show("viewer"))).not.toContain("15000000"));
it("viewer no evidence", () =>
  expect(JSON.stringify(show("viewer"))).not.toContain("bank-repair"));
it("markup inert", () =>
  expect(html).not.toMatch(
    /innerHTML|outerHTML|document.write|insertAdjacentHTML|eval\(/,
  ));
it("untrusted text rendered literally", () =>
  expect(html).toContain("textContent"));
for (const s of ["PKR 84,000", "Metro Flour", draft, "https://evil.invalid"])
  it("rejects " + s, () =>
    expect(allowed({ ...headline, title: s })).toBe(false),
  );
it("fixed destination", () =>
  expect(allowed({ ...headline, link: "https://evil.invalid" })).toBe(false));
it("viewer read only", () => expect(mayWrite("viewer")).toBe(false));
it("accountant read only", () => expect(mayWrite("accountant")).toBe(false));
it("no tenant override", () =>
  expect(
    action.safeParse({ op: "pause", tenant: "sunrise", seq: 1, rev: 2 })
      .success,
  ).toBe(false));
it("forged source", () =>
  expect(
    action.safeParse({ op: "disconnect", source: "other", seq: 2, rev: 2 })
      .success,
  ).toBe(false));
it("disconnect blocks source", () =>
  expect(keys(["mail"], "mail")).toBe(false));
it("no send", () =>
  expect(action.safeParse({ op: "send", seq: 1, rev: 2 }).success).toBe(false));

import { desk } from "../src/inbox";
it("offers only a synthetic read tool without bindings and keeps private MCP locked", async () => {
  const request = (path: string) => desk(new Request("https://example.org"+path, {
    method:"POST",
    headers:{"content-type":"application/json",accept:"application/json, text/event-stream","mcp-protocol-version":"2025-11-25"},
    body:JSON.stringify({jsonrpc:"2.0",method:"tools/list",id:1,params:{}})
  }), {} as Parameters<typeof desk>[1]);
  expect((await request("/mcp")).status).toBe(401);
  const res = await request("/demo/mcp");
  expect(res.status).toBe(200);
  const body = await res.text();
  expect(body).toContain('"name":"inbox"');
  expect(body).not.toContain("inbox_change");
});
