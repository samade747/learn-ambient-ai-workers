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
    action.safeParse({ op: "pause", task:"bill", tenant: "sunrise", seq: 1, rev: 2 })
      .success,
  ).toBe(false));
it("forged source", () =>
  expect(
    action.safeParse({ op: "disconnect", task:"bill", source: "other", seq: 2, rev: 2 })
      .success,
  ).toBe(false));
it("disconnect blocks source", () =>
  expect(keys(["mail"], "mail")).toBe(false));
it("no send", () =>
  expect(action.safeParse({ op: "send", task:"bill", seq: 1, rev: 2 }).success).toBe(false));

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

import { callback } from "../src/inbox/oauth";
import { empty } from "../src/duties";
import { groupBills,workList } from "../src/inbox/policy";
const second = JSON.stringify(["rice-mill","RM-17",1]);
const groups = groupBills([rev[1],{...rev[0],task:second},rev[0]]);
const sample = {...empty(),reviews:{bill:{rev:2,draft},[second]:{rev:1,draft:"Independent"}}};
it("groups interleaved invoices in revision order",()=>{
 expect(groups.get("bill")?.map(r=>r.rev)).toEqual([1,2]);
});
it("renders each supplier and keeps edits separate",()=>{
 const {items}=workList("owner",groups,sample);
 expect(items.map(i=>i.draft)).toEqual([draft,"Independent"]);
 expect(items[1].title).toBe("rice-mill · RM-17");
});
it("does not reuse a prior revision draft",()=>{
 expect(workList("owner",groups,{...sample,reviews:{bill:{rev:1,draft}}}).items[0].draft).toBe("");
});
it("viewer summaries have no task IDs, invoice numbers, drafts or amounts",()=>{
 for(const i of workList("viewer",groups,sample).items)
 expect(Object.keys(i).sort()).toEqual(["rev","state","title"]);
});
it("keeps the personal brief and calendar out of accountant results",()=>{
 const view=workList("accountant",groups,sample,"personal",{open:"secret"});
 expect(view.items.length).toBe(2);
 expect(JSON.stringify(view)).not.toMatch(/personal|secret/);
});
it("includes quiet morning work without creating an interruption",()=>{
 expect(workList("owner",new Map(),empty(),undefined,{open:"review",sources:[]}).items[0].kind).toBe("brief");
});
it("rejects missing item identity even on a valid revision",()=>{
 expect(action.safeParse({op:"edit",text:"hello",seq:1,rev:2}).success).toBe(false);
 expect(action.safeParse({op:"edit",text:"hello",seq:1,rev:2,task:second}).success).toBe(true);
});
it("keeps the private UI independent of the sample invoice",()=>{
 expect(html).not.toMatch(/MF-2291|Metro Flour|items\[0\]/);
});
it("accepts only exact supported OAuth callbacks",()=>{
 expect(callback("https://chatgpt.com/connector_platform_oauth_redirect")).toBe(true);
 expect(callback("https://claude.ai/api/mcp/auth_callback")).toBe(true);
 expect(callback("https://claude.ai.example.org/api/mcp/auth_callback")).toBe(false);
 expect(callback("https://chatgpt.com/connector_platform_oauth_redirect?next=x")).toBe(false);
});

import roleCases from "../evals/cases/inbox/roles.json";
for (const {role,field,visible} of roleCases)
 it(role+" projection of "+field,()=>{
  for(const item of workList(role,groups,sample,"private note").items)
    expect(Object.hasOwn(item,field)).toBe(visible);
 });
