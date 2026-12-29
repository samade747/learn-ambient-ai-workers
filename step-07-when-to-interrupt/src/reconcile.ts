import {matchingRecording} from "./models/provider";
import {
  WorkflowEntrypoint,
  type WorkflowStep,
  type WorkflowEvent,
} from "cloudflare:workers";
import acme from "../fixtures/month/acme-2026-11.json";
import lahore from "../fixtures/month/lahore-foods-2026-11.json";
import { price, shared } from "./coordinator";
import { CONTRACT } from "./contract";
import { db } from "./db";
import { event } from "./handoff";
import { digest, linkFor, verifyReport, type Decision } from "./review";
export type Params = {
  processId: string;
  month: string;
  client: string;
  conversation?: string;
  budgetUsd?: number;
  faults?: { matchInterruptOnce?: boolean; publishFailAfterWrite?: number };
};
const retry = (limit = 3) => ({
  retries: {
    limit,
    delay: "1 second" as const,
    backoff: "exponential" as const,
  },
});
const cents = (s: string) => Math.round(Number(s) * 100);
const supplier = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");
export class Reconcile extends WorkflowEntrypoint<Env, Params> {
  async run(
    { payload: p, instanceId }: WorkflowEvent<Params>,
    step: WorkflowStep,
  ) {
    const { client, month, processId: id, conversation } = p;
    const env = this.env,
      q = db(env),
      co = shared(env);
    const data = [acme, lahore].find(
      (d) => d.client === client && d.month === month,
    );
    const count = async (name: string) => {
      const [r] = await q.query(
        "INSERT INTO step_runs VALUES($1,1) ON CONFLICT(key) DO UPDATE SET n=step_runs.n+1 RETURNING n",
        [id + ":" + name],
      );
      return Number(r.n);
    };
    if (instanceId !== id) throw Error("Assignment mismatch");
    const finish = async (status: string, reason = "") =>
      step.do("tell the worker", retry(5), async () => {
        await count("tell the worker");
        await q.query(
          "UPDATE processes SET status=$1,reason=$2 WHERE process_id=$3",
          [status, reason, id],
        );
        await event(env, id, "result", { status, reason });
        if (conversation)
          await env.AP_WORKER.getByName(conversation).submit(
            `Reconciliation ${id}: ${status}. ${reason}`,
            id + ":result",
          );
        return { status, reason };
      });
    if (!data) return finish("stopped", "Month unavailable");
    const invoices = await step.do("fetch invoices", retry(5), async () => {
      await count("fetch invoices");
      return data.invoices.map((i) => i.id);
    });
    const orders = await step.do(
      "fetch purchase orders",
      retry(5),
      async () => {
        await count("fetch purchase orders");
        return data.orders.map((o) => o.po);
      },
    );
    const clean = await step.do("clean records", retry(), async () => {
      await count("clean records");
      return data.invoices
        .filter(
          (i) =>
            invoices.includes(i.id) &&
            new Date(i.date).toISOString().startsWith(month) &&
            supplier(i.supplier) &&
            Number.isSafeInteger(cents(i.amount)),
        )
        .map((i) => i.id);
    });
    const matched = await step.do("match by rule", retry(), async () => {
      if ((await count("match by rule")) === 1 && p.faults?.matchInterruptOnce)
        throw Error("interrupted match");
      const unclear: string[] = [],
        exceptions: string[] = [];
      let exact = 0;
      for (const i of data.invoices) {
        const po = data.orders.find(
          (o) => o.po === i.po && orders.includes(o.po),
        );
        if (!clean.includes(i.id)) exceptions.push(i.id);
        else if (!po || supplier(i.supplier) !== supplier(po.supplier))
          unclear.push(i.id);
        else {
          const delta = Math.abs(cents(i.amount) - cents(po.amount));
          if (!delta) exact++;
          else (delta < 100 ? unclear : exceptions).push(i.id);
        }
      }
      return { unclear, exceptions, exact };
    });
    const suggestions = await step
      .do("model on unclear cases", retry(2), async () => {
        await count("model on unclear cases");
        const fixture = matchingRecording(env.MODEL);
        const unit = price(env, fixture.usage);
        const cap = Math.min(CONTRACT.modelBudgetUsd, p.budgetUsd ?? Infinity);
        let costUsd = 0;
        const suggested: { id: string; po: string; reason: string }[] = [],
          needsPerson: { id: string; why: string }[] = [];
        for (const invoice of matched.unclear) {
          if (costUsd + unit > cap || (await co.isRevoked())) {
            needsPerson.push({ id: invoice, why: "model budget used up" });
            continue;
          }
          const reservation = await co.reserve(
            unit,
            "match",
            id + ":match:" + invoice,
          );
          if (!reservation.ok || typeof reservation.id !== "string") {
            needsPerson.push({ id: invoice, why: "model budget used up" });
            continue;
          }
          const answer =
            fixture.answers[invoice as keyof typeof fixture.answers];
          costUsd += unit;
          await co.settle(reservation.id!, unit);
          if (answer && orders.includes(answer.po))
            suggested.push({ id: invoice, ...answer });
          else needsPerson.push({ id: invoice, why: "no suggestion" });
        }
        return { suggested, needsPerson, costUsd };
      })
      .catch(() => ({
        suggested: [],
        needsPerson: matched.unclear.map((id) => ({
          id,
          why: "model unavailable",
        })),
        costUsd: 0,
      }));
    const hash = await step.do("write report", retry(), async () => {
      await count("write report");
      const report = JSON.stringify({
        client,
        month,
        exact: matched.exact,
        exceptions: matched.exceptions,
        ...suggestions,
      });
      const hash = await digest(report);
      await q.query(
        "UPDATE processes SET report=$1,report_hash=$2 WHERE process_id=$3",
        [report, hash, id],
      );
      return hash;
    });
    await step.do("ask for review", retry(), async () => {
      await count("ask for review");
      await q.query(
        "UPDATE processes SET status='waiting_review' WHERE process_id=$1",
        [id],
      );
      await event(env, id, "review_requested", {
        link: await linkFor(env, id, client, hash),
      });
      return id;
    });
    let decision: Decision;
    try {
      decision = (
        await step.waitForEvent<Decision>("wait for review", {
          type: "report-review",
          timeout: "7 days",
        })
      ).payload;
    } catch (e) {
      if (!/timeout|timed out/i.test(String(e))) throw e;
      await step.do("escalate", retry(), async () => {
        await count("escalate");
        await event(env, id, "escalated", { to: CONTRACT.escalateTo });
        return id;
      });
      return finish("escalated", CONTRACT.escalateTo);
    }
    const verdict = await step.do("check the review", retry(), async () => {
      await count("check the review");
      const c = await verifyReport(env, decision.token);
      const [r] = await q.query("SELECT * FROM processes WHERE process_id=$1", [
        id,
      ]);
      const [claim] = await q.query(
        "SELECT decision FROM used_review_tokens WHERE token_id=$1 AND process_id=$2",
        [c?.tokenId ?? "", id],
      );
      const saved = claim && JSON.parse(claim.decision);
      if (
        !c ||
        c.processId !== id ||
        c.hash !== hash ||
        c.client !== client ||
        r.client !== client ||
        r.report_hash !== hash ||
        (await digest(r.report)) !== hash ||
        saved?.token !== decision.token ||
        saved.approved !== decision.approved ||
        saved.reason !== decision.reason ||
        (await co.isRevoked())
      )
        return {
          status: "stopped",
          reason: "invalid review or revoked worker",
        };
      return decision.approved
        ? { status: "approved", reason: "" }
        : {
            status: "rejected",
            reason: `rejected by ${c.reviewer}: ${decision.reason}`,
          };
    });
    if (verdict.status !== "approved")
      return finish(verdict.status, verdict.reason);
    const published = await step.do("publish report", retry(), async () => {
      const n = await count("publish report");
      const key = id + ":publish";
      if (
        (await q.query("SELECT key FROM publications WHERE key=$1", [key]))
          .length
      )
        return true;
      const [r] = await q.query(
        "SELECT report FROM processes WHERE process_id=$1",
        [id],
      );
      if ((await digest(r.report)) !== hash || (await co.isRevoked()))
        return false;
      await q.query(
        "INSERT INTO publications VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING",
        [key, id, hash, r.report],
      );
      if (n <= (p.faults?.publishFailAfterWrite ?? 0))
        throw Error("lost publication response");
      return true;
    });
    return finish(published ? "published" : "stopped");
  }
}
