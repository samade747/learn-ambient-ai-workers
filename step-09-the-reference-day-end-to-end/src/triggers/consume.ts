import {constrain,memories} from "../memory";
import { z } from "zod";
import { item } from "../contracts/fixtures";
import { eventKey, actionKey, intake, unique } from "./dedupe";
import { valid, due, quiet, brief } from "./plan";
import { sign } from "./envelope";
import { step } from "../duties/index";
import { pkDay } from "../money/index";
import { book } from "../duties/store";
import { verifyOptions } from "../money/index";
import { archive } from "../records/alerts";
import { decide } from "../alerts/rules";
import { databaseLog, propose, classify } from "../models/port";
import { db } from "../db";
import { identity } from "../contracts/identity";
const schema = z.strictObject({
  id: z.uuid(),
  source: z.string(),
  tenant: z.enum(["sunrise", "crescent"]),
  provider: z.enum(["cpu", "workers-ai"]),
  mode: z.enum(["day", "outage", "reply", "idle", "double", "discovery"]),
  rows: z.array(item).max(160),
  batch:z.uuid().optional(),
  feed: z.array(z.unknown()).max(100).optional(),
});
const zones = { sunrise: "Asia/Karachi", crescent: "Asia/Karachi" };
export async function consume(env: Env, raw: unknown, now = Date.now()) {
  const { payload, signature } = z
    .strictObject({ payload: z.string(), signature: z.string() })
    .parse(raw);
  if (!env.REPLAY_KEY || signature !== (await sign(env.REPLAY_KEY, payload)))
    throw Error("Invalid source");
  const packet = schema.parse(JSON.parse(payload));
  if (!valid(packet) || packet.rows.some((x) => x.private))
    throw Error("Scope mismatch");
  const { tenant, mode, provider, rows, id } = packet;
  const stream = "nine-" + provider + "-" + (mode === "reply" ? "day" : mode)+(packet.batch?"-"+packet.batch:"");
  const store = intake(env.DATABASE_URL!, tenant, stream);
  const token = crypto.randomUUID();
  const key = (r: any) => eventKey(tenant, stream, r);
  const events = rows.map((r) => ({ id: key(r), body: r }));
  const tick = (kind: string, id: string) =>
    events.push({ id: key({ kind, id }), body: { kind, id } as any });
  if (mode === "discovery") {
    const batch = packet.feed ?? [];
    const state = book(env.DATABASE_URL!, tenant);
    const jobs = unique(
      batch.map((raw: any) => ({
        id: key({ kind: "feed", id: [raw.source, raw.id, !!raw.answered] }),
        body: raw,
      })),
      (x) => x.id,
    );
    const claim = await store.claim(jobs, now, token);
    if (claim.length) {
      const { seq, data } = await state.load();
      const input = { events: claim.map((r) => r.body) };
      const next = step(
        data,
        input,
        "feed",
        tenant === "sunrise" ? "Nadia" : "Bilal",
        pkDay(new Date(now).toISOString()),
      );
      await state.commit(seq, next, "feed", "queue", input);
    }
    return store.finish(token, id, claim.length, [], {
      calls: 0,
      claimed: claim.length,
    });
  }
  if (mode === "idle") {
    for (let i = 1; i <= 7; i++) tick("idle", "2027-03-0" + i);
  } else if (mode === "reply") tick("reply", "decision");
  else tick("tick", "2027-03-03");
  const claimed = await store.claim(
    unique(events, (x) => x.id),
    now,
    token,
  );
  const report = {
    received: events.length,
    duplicates: events.length - claimed.length,
    claimed: claimed.length,
    calls: 0,
    foreign:claimed.flatMap(({body})=>Object.values(body.amounts??{}).filter((a:any)=>a.currency==="AED")),
    routine: 0,
    scheduledChecks: 0,
    runs: {} as Record<string, number>,
    resume: null as unknown,
  };
  if (!claimed.length) {
    const state = await store.read();
    if (state.events.some((e) => e.status === "processing"))
      throw Error("Live lease");
    return store.finish(token, id, 0, [], report);
  }
  const {
    data: { current, disconnected = [] },
  } = await book(env.DATABASE_URL!, tenant).load();
  const actions: {
    id: string;
    task: string;
    body: unknown;
    notify: boolean;
  }[] = [];
  const add = (
    task: string,
    revision: string,
    body: unknown,
    notify = false,
  ) => {
    const action = stream + ":" + task + ":" + revision;
    if (!actions.some((a) => a.id === action))
      actions.push({ id: action, task, body, notify });
  };
  if (disconnected.length && mode !== "idle")
    return store.finish(token, id, claimed.length, [], {
      ...report,
      blocked: true,
    });
  const zone = zones[tenant],
    morning = current.brief,
    bills = current.bills;
  const wait = env.APPROVAL_WAIT.getByName(tenant + ":" + stream);
  const owned = claimed.map((c) => c.body);
  if(owned.some(r=>r.kind==="restart")) report.resume=await wait.checkpoint();
  report.routine = owned.filter((x) => x.routine).length;
  if (mode === "reply") {
    if (bills?.status === "active") {
      report.resume = await wait.resume();
      const task = (await store.read()).drafts.find((d) => d.notify)?.task;
      if (!task) throw Error("Missing task");
      add(task, "reply", { status: "resumed", payment: false });
    }
  } else if (mode === "idle") {
    for (const day of owned)
      if (
        morning?.status === "active" &&
        due(
          day.id + "T00:00:00+05:00",
          day.id + "T23:59:00+05:00",
          morning.schedule,
          zone,
        )
      )
        report.scheduledChecks++;
  } else {
    const date = rows[0].at.slice(0, 10);
    const start = date + "T00:00:00+05:00",
      end = date + "T23:59:00+05:00";
    if (
      morning?.status === "active" &&
      owned.some((r) => r.kind === "tick") &&
      due(start, end, morning.schedule, zone)
    ) {
      report.runs.brief = 1;
      add("brief", start, brief(unique(rows, key), morning.schedule));
    }
    const snapshot=unique(rows,key);
    const invoice = snapshot.find((r) => r.invoice && r.supplier);
    const change = snapshot.find(
      (r) =>
        !r.routine &&
        r.kind === "message" &&
        r.due &&
        r.supplier === invoice?.supplier,
    );
    if (
      change && (owned.some(r=>r.id===change.id)||owned.some(r=>r.kind==="bank" && r.amounts?.debit && r.amounts.balance)) &&
      invoice &&
      bills?.status === "active" &&
      ["all", change.supplier].includes(bills.scope)
    ) {
      const repair = owned.find(
        (x) => x.kind === "bank" && x.amounts?.debit && x.amounts.balance,
      );
      const triggers = repair
        ? mode === "outage" || !owned.some(r=>r.id===change.id)
          ? [repair]
          : [change, repair]
        : [change];
      report.runs.bills = mode === "outage" ? 1 : triggers.length;
      const excluded=await memories(env.DATABASE_URL!,tenant).active(invoice.supplier!);
      const classifier = await classify(
        env,
        databaseLog(db(env)),
        tenant,
        provider,
        triggers.map((t) => t.text),
      );
      report.calls++;
      for (const [index, trigger] of triggers.entries()) {
        if (report.calls >= Math.min(3, bills.budget)) throw Error("Budget");
        const evidence = snapshot.filter(
          (r) => r.at <= trigger.at && !r.routine && r.kind !== "restart",
        );
        const checked = verifyOptions(evidence, trigger.at, [1, 2, 3]);
        report.calls++;
        const p = await propose(
          env,
          databaseLog(db(env)),
          tenant,
          provider,
          JSON.stringify({
            cash: checked.cash,
            reserve: checked.reserve,
            bill: checked.bill,
            terms: change.text,
            ...(excluded?{constraint:"Exclude early payment. Option 1 cannot be offered."}:{}),
          }),
        );
        const { rejected, ...draft } = verifyOptions(
          evidence,
          trigger.at,
          p.order,
        );
        const task = actionKey(invoice);
        const fact =
          trigger.kind === "bank" && checked.reviewApprovedRun
            ? "reserve-breach"
            : trigger.kind === "message" && trigger.due < invoice.due
              ? "terms-conflict"
              : "routine";
        const decision = decide(
          { at: trigger.at, source: trigger.kind, task, fact },
          bills.interruption,
          classifier.bits[index] === "1",
        );
        const body = {
          ...draft,
          options:constrain(draft.options,excluded).map(o=>o.id===3?{...o,action:"Draft: Could we pay on "+o.due+"?"}:o),
          excludedEarly:excluded,at:trigger.at,
          receipts:[classifier.receipt,p.receipt],
          supplier: invoice.supplier, invoice: invoice.invoice,
          request: p.id,
          version: bills.version,
          decision,
          classification: classifier.id,
          rejected,
        };
        await archive(env.DATABASE_URL!, tenant).save(
          stream,
          task,
          trigger.kind==="bank" && mode!=="outage"?2:index+1,
          body,
          trigger.id,
          decision.notify,
        );
        add(task, trigger.id, body, decision.notify);
      }
      await wait.begin();
    }
  }
  await store.finish(token, id, claimed.length, actions, report);
}
export async function inbox(req: Request, env: Env) {
  const org = identity(req, env);
  if (!org) return new Response(null, { status: 401 });
  const stream =
    new URL(req.url).searchParams.get("stream") ?? "workers-ai-day";
  return Response.json(
    await intake(env.DATABASE_URL!, org, "nine-" + stream).read(),
    {
      headers: { "Cache-Control": "no-store" },
    },
  );
}
