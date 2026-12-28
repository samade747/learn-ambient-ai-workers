import { runDuty, type DutyRequest } from "./models/duties";
import { ask, answer, budget } from "./level0";
import type { z } from "zod";
import { shared, price } from "./coordinator";
import { delegation } from "./delegation";
import type { LifecycleJobContext } from "agents/lifecycle";
export { Coordinator } from "./coordinator";
export { Reconcile } from "./reconcile";
import { turnLimit } from "./budget";
import { Reviews } from "./approvals";
import { db } from "./db";
import { tools } from "./tools";
import { DurableObject } from "cloudflare:workers";
export { Ledger } from "./ledger";
export { Records } from "./db";

import { createModels } from "./models/provider";
import { createRegistry, Harness } from "@earendil-works/pi-durable";
import { PiHarness } from "agents/harness/pi";
import { Lifecycle } from "agents/lifecycle";
import { recordedProvider } from "./models/recorded";
import { TestClock } from "./test-clock";

type Bindings = Env;
declare global {
  namespace Cloudflare {
    interface Env extends Partial<Bindings> {}
  }
}

export class ApWorker extends DurableObject<Env> {
  private sql = this.ctx.storage.sql;
  private clock = new TestClock(this.sql);
  private release: string;
  private reviews = new Reviews(this.sql, this.env, this.ctx.id.name!);
  private tools = tools(
    this.env.LEDGER.getByName("ledger"),
    this.ctx,
    () => this.release,
    this.reviews,
    shared(this.env),
  );
  private registry = createRegistry();
  private fixture = this.ctx.id.name?.startsWith("golden-") ? "golden" : "ap";
  private model = recordedProvider(
    this.env.MODEL,
    this.fixture,
    (u, model) => {
      this.sql.exec(
        "INSERT INTO usage VALUES (?, ?, ?)",
        model,
        u.input,
        u.output,
      );
    },
    async (u) => {
      const c = shared(this.env);
      const amount = price(this.env, u);
      const r = await c.reserve(amount, "conversation");
      if (!r.ok || typeof r.id !== "string")
        return "Worker model budget used up";
      await c.settle(r.id!, amount);
      return null;
    },
  );
  private harness = new PiHarness({
    harness: ({ storage, context, instrument }) => {
      const models = createModels();
      models.setProvider(this.model.provider);
      return Harness.open(
        storage,
        instrument({
          models,
          registry: this.registry,
          ...(this.env.LAB_TEST === "yes" ? { now: this.clock.now } : {}),
        }),
        context,
      );
    },
    defaults: {
      model: this.model.models[0],
      maxTurns: turnLimit(this.env.MODEL, this.fixture),
    },
  });
  private lifecycle = Lifecycle.install(this).use(this.harness);
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      this.sql.exec(
        "CREATE TABLE IF NOT EXISTS pin(id INTEGER PRIMARY KEY, version TEXT NOT NULL)",
      );
      const saved = this.sql
        .exec<{ version: string }>("SELECT version FROM pin WHERE id=1")
        .toArray()[0];
      if (saved) {
        this.release = saved.version;
        return;
      }
      const [row] = await db(env).query<{ version: string }>(
        "SELECT r.version FROM workers w JOIN releases r ON w.id=r.worker_id AND w.current_release=r.version WHERE w.id=$1",
        ["brightline-ap"],
      );
      if (!row) throw new Error("Missing Brightline release");
      this.release = await shared(env).activeRelease();
      this.sql.exec("INSERT INTO pin VALUES(1,?)", this.release);
    });
    this.sql.exec(
      "CREATE TABLE IF NOT EXISTS assignments(id TEXT PRIMARY KEY,actor TEXT); CREATE TABLE IF NOT EXISTS outbox(eventId TEXT PRIMARY KEY,kind TEXT,sent INTEGER); CREATE TABLE IF NOT EXISTS reminders(id TEXT PRIMARY KEY,about TEXT,due INTEGER,fired INTEGER);",
    );
    this.registry.install({
      name: "brightline",
      tools: [
        ...this.tools,
        ...delegation(env, ctx, async (id, time) => {
          await this.lifecycle.jobs.push({ id, fn: "remind", time });
        }),
      ],
    });
    this.sql.exec(
      "CREATE TABLE IF NOT EXISTS usage(model TEXT, input INTEGER, output INTEGER)",
    );
  }
  async evaluateDuty(input: DutyRequest) {
    return runDuty(this.env, this.ctx.id.name, input);
  }
  async respond(input: z.infer<typeof ask>) {
    const tenant = this.ctx.id.name;
    if (tenant !== "sunrise" && tenant !== "crescent")
      throw Error("Unknown tenant");
    const started = Date.now(),
      runId = crypto.randomUUID();
    this.sql.exec(
      "CREATE TABLE IF NOT EXISTS answers(id TEXT PRIMARY KEY,run TEXT)",
    );
    const save = (run: object) =>
      this.sql.exec(
        "INSERT OR REPLACE INTO answers VALUES(?,?)",
        runId,
        JSON.stringify(run),
      );
    const base = { runId, at: input.at, budget };
    save({ ...base, status: "started" });
    try {
      const c = this.env.COORDINATOR.getByName("level0-" + tenant);
      if (await c.isRevoked()) throw Error("revoked");
      const reserve = await c.reserve(budget.capUsd, "question", runId);
      if (!reserve.ok) throw Error("cap");
      try {
        const result = await answer(this.env, tenant, input);
        const elapsedMs = Date.now() - started;
        if (
          result.costUsd > budget.capUsd ||
          result.turns > budget.turns ||
          elapsedMs > budget.seconds * 1000 ||
          (await c.isRevoked())
        )
          throw Error("stop");
        // A successful reply requires a persisted receipt. Keep the answer
        // and underlying financial data inside the tenant Durable Object.
        if (!this.env.DATABASE_URL && this.env.LAB_TEST !== "yes")
          throw Error("Missing Neon binding");
        await db(this.env).query(
          "INSERT INTO ambient_step02_answers (tenant,run_id,scenario_time,model,citation_count) VALUES ($1,$2,$3,$4,$5)",
          [tenant, runId, input.at, result.model, result.citations.length],
        );
        if (
          (await c.isRevoked()) ||
          Date.now() - started > budget.seconds * 1000
        )
          throw Error("stop");
        const run = {
          ...base,
          ...result,
          elapsedMs: Date.now() - started,
          status: "answered",
        };
        save(run);
        return run;
      } finally {
        await c.settle(runId, 0);
      }
    } catch {
      const stopped = {
        ...base,
        status: "stopped",
        elapsedMs: Date.now() - started,
        costUsd: 0,
      };
      save(stopped);
      return stopped;
    }
  }
  async submit(text: string, operationId: string) {
    const r = await this.harness.submit(text, { operationId });
    return { accepted: r.accepted, operationId };
  }
  async wait(operationId: string) {
    const r = await this.harness.wait(operationId);
    return { status: r.status, text: r.text };
  }
  async status() {
    return {
      release: this.release,
      pending: await this.harness.pending(),
      approvals: this.reviews.list(),
    };
  }
  approve(token: string, approved: boolean, reason = "") {
    return this.reviews.answer(
      token,
      approved,
      reason,
      this.harness,
      this.clock.now,
    );
  }
  usage() {
    return this.sql
      .exec(
        "SELECT model,count(*) calls,sum(input) input,sum(output) output FROM usage GROUP BY model",
      )
      .toArray();
  }
  outbox() {
    return this.sql.exec("SELECT * FROM outbox").toArray();
  }
  reminders() {
    return this.sql.exec("SELECT * FROM reminders").toArray();
  }
  async onJob({ job }: LifecycleJobContext) {
    if (job.fn === "remind") await this.fireDue();
  }
  private async fireDue() {
    const rows = this.sql
      .exec<{
        id: string;
        about: string;
      }>(
        "SELECT id,about FROM reminders WHERE fired=0 AND due<=?",
        this.clock.now(),
      )
      .toArray();
    for (const r of rows) {
      if (!(await this.env.LEDGER.getByName("ledger").isPosted(r.about)))
        await this.submit(
          "Reminder: " + r.about + " is still not paid. Ana has not answered.",
          r.id + ":due",
        );
      this.sql.exec("UPDATE reminders SET fired=1 WHERE id=?", r.id);
    }
  }
  async advance(ms: number) {
    const result = await this.clock.advance(ms, {
      lifecycle: this.lifecycle,
      harness: this.harness,
    });
    await this.fireDue();
    return result;
  }
}
export { default } from "./routes";
export { ApprovalWait } from "./triggers/wait";
