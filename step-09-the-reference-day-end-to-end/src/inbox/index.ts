import { McpServer, createMcpHandler } from "@modelcontextprotocol/server";
import { neon } from "@neondatabase/serverless";
import { z } from "zod";
import { archive } from "../records/alerts";
import { identity } from "../contracts/identity";
import { book } from "../duties/store";
import { step, describeDuty } from "../duties/index";
import { pkDay } from "../money/index";
import { action, groupBills, workList, headline, mayWrite, keys } from "./policy";
import { demoView } from "./demo";
import widget from "./app.html?raw";

const uri = "ui://ledger-desk/inbox.html",
  mimeType = "text/html;profile=mcp-app";
const headers = {
  "Cache-Control": "private, no-store",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
};
export function actor(req: Request, env: Env) {
  const org = identity(req, env);
  if (org) return { org, role: "owner" };
  const key = req.headers.get("authorization");
  if (env.ACCOUNTANT_KEY && key === "Bearer " + env.ACCOUNTANT_KEY)
    return { org: "sunrise", role: "accountant" };
  if (env.VIEWER_KEY && key === "Bearer " + env.VIEWER_KEY)
    return { org: "sunrise", role: "viewer" };
}
export async function desk(req: Request, env: Env, principal?: ReturnType<typeof actor>) {
  const path = new URL(req.url).pathname;
  if (path === "/desk")
    return new Response(widget, {
      headers: {
        ...headers,
        "Content-Type": "text/html;charset=UTF-8",
        "Content-Security-Policy":
          "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
      },
    });
  if (path === "/demo/mcp") return serveMcp(req, demoView, "demo", "demo", false);
  const who = principal ?? actor(req, env);
  if (!who) return new Response(null, { status: 401, headers });
  if (!env.DATABASE_URL) return new Response(null, { status: 503 });
  const { org, role } = who;
  const store = book(env.DATABASE_URL, org);
  const selected=new URL(req.url).searchParams.get("stream")??"workers-ai-day";
  if(!/^(workers-ai|cpu)-day(-[0-9a-f-]{36})?$/.test(selected))return new Response(null,{status:400});
  const history = archive(env.DATABASE_URL, org);
  async function call(input?: unknown) {
    const {bills:rows,brief} = await history.work("nine-"+selected);
    let { seq, data } = await store.load();
    const groups = groupBills(rows);
    const legacyReviews=data.reviews;
    data={...data,reviews:data.reviewsByStream?.[selected]??{}};
    if (input !== undefined) {
      if (!mayWrite(role)) throw Error("Forbidden");
      const a = action.parse(input);
      const rev=groups.get(a.task)?.at(-1)?.rev;
      if (!rev || a.seq !== seq || a.rev !== rev) throw Error("Stale");
      const now = pkDay(new Date().toISOString());
      const command = (text: string) =>
        step(data, { text }, role, org === "sunrise" ? "Nadia" : "Bilal", now);
      if (a.op === "pause" || a.op === "resume")
        data = command(a.op + " bills");
      else if (a.op === "narrow") data = command("only bills " + a.supplier);
      else if (a.op === "confirm") {
        if (!data.pending.bills || data.pending.bills.token !== a.token)
          throw Error("Stale");
        data = command("yes " + a.token);
      } else if (a.op === "disconnect" || a.op === "reconnect") {
        const set = new Set(data.disconnected ?? []);
        if (a.op === "disconnect") set.add(a.source);
        else set.delete(a.source);
        data.disconnected = [...set];
      } else {
        data.reviews ??= {};
        const saved=data.reviews[a.task];
        const previous = saved?.rev === rev ? saved : {};
        data.reviews[a.task] = {
          ...previous,
          rev,
          declined: a.op === "decline",
          ...(a.op === "edit" ? { draft: a.text } : {}),
          log: [
            ...(previous?.log ?? []),
            a.op === "edit" ? "Draft edited" : "Declined without sending",
          ],
        };
      }
      data.reviewsByStream={...data.reviewsByStream,[selected]:data.reviews??{}};
      const committed={...data,reviews:legacyReviews};
      await store.commit(seq, committed, role, "inbox", a);
      seq++;
    }
    const off = data.disconnected ?? [];
    let note;
    if (
      role === "owner" &&
      org === "sunrise" &&
      keys(off, "calendar") &&
      rows.length
    ) {
      const sql = neon(env.DATABASE_URL!);
      const [, notes] = await sql.transaction([
        sql.query(
          "SELECT set_config('app.org_id',$1,true),set_config('app.owner','Nadia',true)",
          [org],
        ),
        sql.query("SELECT note FROM intake.private_notes"),
      ]);
      note = notes[0]?.note;
    }
    const bills = data.current.bills,
      pending = data.pending.bills;
    const view = workList(role, groups, data, note, brief);
    return {
      ...view,
      company: org === "sunrise" ? "Sunrise Bakery" : "Crescent Sweets",
      ...(mayWrite(role)
        ? {
            seq,
            off,
            duty: bills?.status,
            scope: bills?.scope,
            pending: pending
              ? { token: pending.token, text: describeDuty(pending) }
              : null,
          }
        : {}),
    };
  }
  if (path === "/whatsapp")
    return role === "owner" &&
      (await history.list("nine-workers-ai-day")).length
      ? Response.json(headline, { headers })
      : new Response(null, { status: 404 });
  if (path === "/review") {
    if (req.method === "POST" && !mayWrite(role))
      return new Response(null, { status: 403 });
    if (!["GET", "POST"].includes(req.method))
      return new Response(null, { status: 405 });
    try {
      return Response.json(
        await call(req.method === "POST" ? await req.json() : undefined),
        { headers },
      );
    } catch (e) {
      return Response.json(
        { error: "Check the current revision and refresh." },
        { status: e instanceof z.ZodError ? 400 : 409, headers },
      );
    }
  }
  return serveMcp(req, call, org + "-" + role, role, mayWrite(role));
}

function serveMcp(req: Request, call: (input?: unknown) => {company:string,items:unknown[]} | Promise<{company:string,items:unknown[]}>, clientId: string, role: string, writable: boolean) {
  const demo = clientId === "demo";
  const handler = createMcpHandler(() => {
    const server = new McpServer({
      name: "ledger-desk-inbox",
      version: "9.0.0",
    });
    server.registerResource("inbox", uri, { mimeType }, async () => ({
      contents: [
        {
          uri,
          mimeType,
          text: demo ? widget.replace("opened=false","opened=true").replaceAll("Private workspace","Sample workspace").replace("Private inbox","Demo inbox") : widget,
          _meta: { ui: { csp: { connectDomains: [], resourceDomains: [] } } },
        },
      ],
    }));
    const meta = { "openai/outputTemplate": uri, ui: { resourceUri: uri } };
    async function result(input?: unknown) {
      try {
        const view = await call(input);
        return {
          content: [
            {
              type: "text" as const,
              text:
                view.company +
                " · " +
                view.items.length +
                (demo ? " sample item. MF-2291 · Review the proposed Monday deferral." : " work item(s). Open the private inbox."),
            },
          ],
          structuredContent: view,
        };
      } catch {
        return {
          content: [
            {
              type: "text" as const,
              text: "Request refused. Refresh and check the current revision.",
            },
          ],
          isError: true,
        };
      }
    }
    server.registerTool(
      "inbox",
      {
        description: demo ? "Open the read-only sample inbox for Metro Flour invoice MF-2291." :
          "Read the signed-in person’s work list, current decision and revision history.",
        inputSchema: z.strictObject({}),
        annotations: { readOnlyHint: true },
        _meta: meta,
      },
      () => result(),
    );
    if (writable)
      server.registerTool(
        "inbox_change",
        {
          description: "Update a draft or duty. Never pays or sends.",
          inputSchema: z.strictObject({ change: action }),
          _meta: { ui: { resourceUri: uri, visibility: ["app"] } },
        },
        ({ change }) => result(change),
      );
    return server;
  });
  return handler.fetch(req, {
    authInfo: { clientId, token: "scoped", scopes: [role] },
  });
}
