import {
  defineSignal,
  type TaskId,
  type ToolRegistration,
} from "@earendil-works/pi-durable";
import { obj, str } from "@earendil-works/pi-schema";
import type { PiHarness } from "agents/harness/pi";
import { z } from "zod";
import { Approval, matched, reply } from "./tools";

const reviewer = "ana.morales";
const decision = defineSignal({
  name: "brightline.review",
  version: 1,
  schema: obj({ status: str(), reason: str() }),
});
const claims = z.object({
  conversation: z.string().min(1),
  taskId: z.number().int(),
  reviewer: z.string(),
  exp: z.number().int(),
  tokenId: z.string(),
});
const utf8 = new TextEncoder();
function encode(data: Uint8Array) {
  return btoa(String.fromCharCode(...data))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
}
function decode(s: string) {
  const bytes = Uint8Array.from(
    atob(s.replaceAll("-", "+").replaceAll("_", "/")),
    (c) => c.charCodeAt(0),
  );
  if (encode(bytes) !== s) throw new Error("Invalid encoding");
  return bytes;
}
function signingKey(secret: string) {
  if (!secret) throw new Error("Missing APPROVAL_SECRET");
  return crypto.subtle.importKey(
    "raw",
    utf8.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}
export async function verify(token: string, secret: string) {
  try {
    const parts = token.split(".");
    if (parts.length !== 2 || token.length > 4096) return;
    const [body, sig] = parts;
    if (
      !(await crypto.subtle.verify(
        "HMAC",
        await signingKey(secret),
        decode(sig),
        utf8.encode(body),
      ))
    )
      return;
    return claims.parse(JSON.parse(new TextDecoder().decode(decode(body))));
  } catch {
    return;
  }
}

export class Reviews {
  constructor(
    private sql: SqlStorage,
    private env: Env,
    private name: string,
  ) {
    sql.exec(`CREATE TABLE IF NOT EXISTS approvals(
      taskId INTEGER PRIMARY KEY, invoice TEXT, amount TEXT, reviewer TEXT, link TEXT,
      exp INTEGER, status TEXT, reason TEXT)`);
  }
  list() {
    return this.sql
      .exec<{
        taskId: number;
        invoice: string;
        amount: string;
        reviewer: string;
        link: string;
        status: string;
      }>("SELECT taskId,invoice,amount,reviewer,link,status FROM approvals")
      .toArray();
  }
  approved(invoice: string, amount: string) {
    return (
      this.sql
        .exec(
          "SELECT 1 FROM approvals WHERE invoice=? AND amount=? AND status='approved'",
          invoice,
          amount,
        )
        .toArray().length > 0
    );
  }
  tool: ToolRegistration<typeof Approval> = {
    name: "request_approval",
    description: "Wait up to 48 hours for Ana Morales.",
    parameters: Approval,
    replay: "safe",
    execute: async ({ invoice, amount }, api, context) => {
      if (matched(invoice)?.amount !== amount)
        return reply("not approved: amount mismatch");
      const taskId = api.taskId;
      const exp = await api.memo("deadline", api.now() + 48 * 3600000, context);
      const answer = await api.readSignal(decision, "answer", context);
      if (answer?.kind === "value") {
        const { status, reason } = answer.value;
        this.sql.exec(
          "UPDATE approvals SET status=?,reason=? WHERE taskId=?",
          status,
          reason,
          taskId,
        );
        return reply(
          status === "approved"
            ? "approved by " + reviewer
            : "rejected by " + reviewer + ": " + reason,
        );
      }
      if (api.now() >= exp) {
        this.sql.exec(
          "UPDATE approvals SET status='expired; flagged for a person' WHERE taskId=?",
          taskId,
        );
        return reply("not approved: deadline expired");
      }
      const tokenId = await api.memo("nonce", crypto.randomUUID(), context);
      const body = encode(
        utf8.encode(
          JSON.stringify({
            conversation: this.name,
            taskId,
            reviewer,
            exp,
            tokenId,
          }),
        ),
      );
      const sig = await crypto.subtle.sign(
        "HMAC",
        await signingKey(this.env.APPROVAL_SECRET),
        utf8.encode(body),
      );
      const link = new URL(
        "/approve",
        this.env.BASE_URL ?? "http://localhost:8787",
      );
      link.searchParams.set("token", body + "." + encode(new Uint8Array(sig)));
      this.sql.exec(
        "INSERT OR IGNORE INTO approvals VALUES(?,?,?,?,?,?,'waiting','')",
        taskId,
        invoice,
        amount,
        reviewer,
        link.href,
        exp,
      );
      return { kind: "sleep", signals: [decision.key("answer")], until: exp };
    },
  };
  async answer(
    token: string,
    approved: boolean,
    reason: string,
    harness: PiHarness,
    now: () => number,
  ) {
    const c = await verify(token, this.env.APPROVAL_SECRET);
    if (
      !c ||
      c.conversation !== this.name ||
      c.reviewer !== reviewer ||
      c.exp <= now() ||
      typeof approved !== "boolean" ||
      typeof reason !== "string" ||
      reason.length > 500
    )
      return { error: "invalid or expired approval" };
    const row = this.list().find((a) => a.taskId === c.taskId);
    if (!row || new URL(row.link).searchParams.get("token") !== token)
      return { error: "invalid approval" };
    if (row.status !== "waiting") return { error: "link already used" };
    const status = approved ? "approved" : "rejected";
    const result = await harness.signal(
      c.taskId as TaskId,
      decision,
      "answer",
      { status, reason },
    );
    if (result !== "delivered") return { error: "link already used" };
    return { result, message: status };
  }
}
