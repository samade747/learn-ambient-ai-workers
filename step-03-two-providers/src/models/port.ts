import { z } from "zod";
import type { Db } from "../db";
import { catalog, type Candidate } from "./catalog";
import { result, type qualify } from "./qualify";
type RecordOfRun = ReturnType<typeof qualify>;
type Duty = RecordOfRun["duty"];
type Request = { tenant: string; duty: Duty; input: string; model: string };
const usage = z.strictObject({
  input: z.int().nonnegative(),
  output: z.int().nonnegative(),
});
export type Reply = { value: unknown; usage: z.infer<typeof usage> };
export type Adapter = {
  evidence: "recorded" | "live";
  send: (
    model: Candidate,
    input: string,
    signal: AbortSignal,
  ) => Promise<Reply>;
};
type Status =
  | "accepted"
  | "unqualified"
  | "budget"
  | "invalid"
  | "timeout"
  | "failed";
type Start = {
  id: string;
  tenant: string;
  duty: Duty;
  candidate: Candidate;
  evidence: Adapter["evidence"];
};
type Finish = { status: Status; usage?: Reply["usage"]; cost?: number };
export interface Log {
  start: (row: Start) => Promise<void>;
  finish: (id: string, row: Finish) => Promise<void>;
}
export function databaseLog(db: Db): Log {
  return {
    async start({ id, tenant, duty, candidate: c, evidence }) {
      await db.query(
        "INSERT INTO ambient_step03_requests (request_id,tenant,duty,provider,model_id,model_version,evidence,status) VALUES ($1,$2,$3,$4,$5,$6,$7,'started')",
        [id, tenant, duty, c.provider, c.model, c.version, evidence],
      );
    },
    async finish(id, row) {
      const updated = await db.query(
        "UPDATE ambient_step03_requests SET completed_at=current_timestamp,status=$1,input_tokens=$2,output_tokens=$3,cost_usd=$4 WHERE request_id=$5 AND status='started' RETURNING request_id",
        [
          row.status,
          row.usage?.input ?? null,
          row.usage?.output ?? null,
          row.cost ?? null,
          id,
        ],
      );
      if (updated.length !== 1) throw Error("Missing request record");
    },
  };
}
export type Outcome =
  | { status: "accepted"; id: string; modelPayrollCovered?: boolean; value: z.infer<typeof result> }
  | { status: Exclude<Status, "accepted">; id: string };
export const budgets = { "workers-ai": 0, openai: 0 } as const;
export function createPort(
  log: Log,
  adapters: Record<Candidate["provider"], Adapter>,
  records: RecordOfRun[],
  timeoutMs = 10000,
  reserveTrial?: () => Promise<boolean>,
) {
  async function run(req: Request, mode: "serve" | "replay" | "trial"): Promise<Outcome> {
    const id = crypto.randomUUID();
    const c = catalog.find((m) => m.model === req.model);
    if (!c) return { status: "unqualified", id };
    const adapter = adapters[c.provider],
      evidence = adapter.evidence;
    await log.start({
      id,
      tenant: req.tenant,
      duty: req.duty,
      candidate: c,
      evidence,
    });
    const finish = async (
      row: Finish,
      value?: z.infer<typeof result>,
    ): Promise<Outcome> => {
      await log.finish(id, row);
      if (row.status === "accepted" && value) {
        if (value.kind === "brief") {
          // The model extracts the amounts. The Worker owns the comparison.
          return {
            id, status: "accepted",
            ...(mode === "trial" ? { modelPayrollCovered: value.payrollCovered } : {}),
            value: { ...value, payrollCovered: value.balance >= value.payroll },
          };
        }
        return { id, status: "accepted", value };
      }
      return { id, status: row.status === "accepted" ? "invalid" : row.status };
    };
    if (
      mode === "serve" &&
      (evidence !== "live" ||
        !records.some(
          (r) =>
            r.qualified &&
            r.evidence === "live" &&
            r.model === c.model &&
            r.provider === c.provider &&
            r.version === c.version &&
            r.duty === req.duty &&
            r.k === 3 &&
            r.cases >= 20 &&
            r.runs === 3 * r.cases &&
            r.failed.length === 0 &&
            r.passAll === 1,
        ))
    )
      return finish({ status: "unqualified" });
    if (mode === "trial") {
      if (evidence !== "live" || !reserveTrial || !(await reserveTrial()))
        return finish({ status: "budget" });
    } else if (evidence === "live" && (mode === "replay" || budgets[c.provider] === 0))
      return finish({ status: "budget" });
    const control = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let reply: Reply;
    try {
      const deadline = new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          control.abort();
          reject(Error("timeout"));
        }, timeoutMs);
      });
      reply = await Promise.race([
        adapter.send(c, req.input, control.signal),
        deadline,
      ]);
    } catch {
      return finish({ status: control.signal.aborted ? "timeout" : "failed" });
    } finally {
      clearTimeout(timer);
    }
    const tokens = usage.safeParse(reply?.usage);
    if (!tokens.success) return finish({ status: "invalid" });
    const cost =
      evidence === "recorded"
        ? 0
        : (tokens.data.input * c.inputUSDPerMillion +
            tokens.data.output * c.outputUSDPerMillion) /
          1e6;
    const parsed = result.safeParse(reply.value);
    if (
      !parsed.success ||
      !["refuse", req.duty === "watch-bills" ? "bill" : "brief"].includes(
        parsed.data.kind,
      )
    )
      return finish({ status: "invalid", usage: tokens.data, cost });
    return finish(
      { status: "accepted", usage: tokens.data, cost },
      parsed.data,
    );
  }
  return {
    trial: (req: Request) => run(req, "trial"),
    serve: (req: Request) => run(req, "serve"),
    replay: (req: Request) => run(req, "replay"),
  };
}
