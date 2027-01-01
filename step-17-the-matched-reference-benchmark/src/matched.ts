import { neon } from "@neondatabase/serverless";
import { z } from "zod";
import inputs from "../fixtures/matched/inputs.json";
import { fresh, inspect, packet } from "./engine.js";
import { decide, policy } from "./alert";
import { classify } from "./models/port";

const reply = (x, status = 200) =>
  Response.json(x, { status, headers: { "cache-control": "no-store" } });
const schema = z.strictObject({
  lane: z.enum(["files", "connector"]),
  day: z.enum(Object.keys(inputs)),
  provider: z.enum(["workers-ai", "cpu"]),
  trial: z.int().min(1).max(3),
  batch: z.string().regex(/^[a-z0-9]{4,18}$/),
  files: z
    .array(
      z.strictObject({ at: z.string(), file: z.string(), body: z.string() }),
    )
    .optional(),
});
const number = (body, re) => {
  const n = Number(body.match(re)?.[1]);
  if (!Number.isSafeInteger(n)) throw Error("missing");
  return n;
};
async function run(files, provider, id, env, store) {
  const s = fresh("sunrise", provider, id);
  const result: any = {
    alerts: [],
    actions: [],
    messages: 0,
    files: files.length,
  };
  let pending: any = null;
  const sources = new Map<string, string>();
  for (const { at, file, body } of files) {
    if (sources.has(file)) continue;
    sources.set(file, body);
    const read = (f: string) => {
      if (!sources.has(f)) throw Error("early");
      return sources.get(f)!;
    };
    if (file === "v2.json") {
      for (const item of JSON.parse(body)) inspect(s, item, Date.parse(at));
      const req = packet(s);
      result.receipt = await classify(env, { ...req, id });
      result.held = s.quarantine.length;
      result.warnings = s.warnings.length;
      result.actions = s.receipts;
      continue;
    }
    if (file === "proposal.eml")
      result.question = "Review April pricing question. No agreement.";
    if (file === "gulf.eml")
      result.otherCurrency = { AED: number(body, /AED (\d+)/) };
    if (file === "close.txt") {
      result.brief = {
        at: "07:30",
        balance: number(read("bank-open.csv"), /PKR,(\d+)/),
        payroll: number(read("payroll.ics"), /payroll PKR (\d+)/),
        invoice: number(read("mf-invoice.txt"), /invoice PKR (\d+)/),
        close: body.trim(),
        due: read("mf-invoice.txt").match(/due (\d+ March)/)?.[1],
        sources: [...sources.keys()],
      };
    }
    if (file === "restart.txt") {
      if (!pending) throw Error("missing checkpoint");
      pending = await store(pending);
      result.resumed = pending.task;
      continue;
    }
    const terms = file === "asif.eml" && /4 March.*cash on delivery/.test(body);
    const repair = file === "bank-repair.csv" && pending;
    const risk = terms
      ? "terms-conflict"
      : repair
        ? "reserve-breach"
        : "routine";
    const task = "MF-2291";
    if (
      !decide(
        {
          at,
          source: file.endsWith(".csv") ? "bank" : "message",
          fact: risk,
          task,
        },
        policy("bills"),
        false,
      ).notify
    )
      continue;
    const { invoice, payroll, balance } = result.brief;
    if (terms) {
      const receipt = await classify(env, {
        org: "sunrise",
        provider,
        id,
        stage: "classify",
        seed: 17,
        data: JSON.stringify({ source: read("mf-invoice.txt") }),
      });
      result.receipt = receipt;
      if (receipt.choice !== "invoice") throw Error("classification");
      const cutoff = read("run.txt").match(/cutoff (\d+:\d+)/)?.[1];
      pending = { task, invoice, payroll, balance, revision: 1 };
      result.before = {
        remaining: balance - invoice,
        covered: balance - invoice >= payroll,
        cutoff,
        options: ["4 March", "request 5 March"],
        risk: "cash on delivery",
        sources: [...sources.keys()],
      };
    } else {
      const cash = number(body, /PKR,\d+,(\d+)/);
      const forecast = number(read("forecast.txt"), /PKR (\d+)/);
      const monday = cash - pending.payroll + forecast;
      result.after = {
        balance: cash,
        remainingThisWeek: cash - pending.invoice,
        payroll: pending.payroll,
        covered: cash - pending.invoice >= pending.payroll,
        mondayBefore: monday,
        mondayAfter: monday - pending.invoice,
        withdrawn: result.before.options,
        run: "Friday at risk, unchanged",
        conditional: "Only after settlement",
        sources: [
          "bank-repair.csv",
          "forecast.txt",
          "run.txt",
          "payroll.ics",
          "mf-invoice.txt",
        ],
      };
      result.draft =
        "Dear Asif, could you accept payment of invoice " +
        pending.task +
        " on Monday 8 March? Kind regards, Nadia";
    }
    result.alerts.push({
      at: at.slice(11, 16),
      task,
      revision: result.alerts.length + 1,
    });
  }
  return result;
}
export async function matched(req, env, org) {
  if (
    org !== "sunrise" ||
    req.method !== "POST" ||
    !env.DRILL_KEY ||
    req.headers.get("x-drill") !== env.DRILL_KEY
  )
    return reply({}, 403);
  try {
    const { lane, day, provider, trial, batch, files } = schema.parse(
      await req.json(),
    );
    if (lane === "connector" && files) return reply({}, 400);
    const data =
      lane === "files"
        ? files
        : await env.FEED.fetch(
            "https://ambient-step-17-sources.aiagentixz.workers.dev/feed?day=" +
              day,
            { headers: { "x-source": env.SEAL }, redirect: "error" },
          ).then((r) => r.json());
    const raw = JSON.stringify(data);
    if (raw !== JSON.stringify(inputs[day])) return reply({}, 400);
    const hash = Array.from(
      new Uint8Array(
        await crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw)),
      ),
      (x) => x.toString(16).padStart(2, "0"),
    ).join("");
    const id = [batch, lane, provider, day, trial].join("-");
    const sql = neon(env.DATABASE_URL);
    async function scoped(q, args) {
      return (
        await sql.transaction([
          sql.query("select set_config('app.org_id','sunrise',true)"),
          sql.query(q, [id, ...args]),
        ])
      )[1][0];
    }
    if (
      !(await scoped(
        "insert into isolation17.books(org,scenario,seq,state) values('sunrise',$1,0,'{}') on conflict do nothing returning seq",
        [],
      ))
    )
      return reply({}, 409);
    const output = await run(data, provider, id, env, async (state) => {
      await scoped(
        "update isolation17.books set state=$2::jsonb,seq=1 where org='sunrise' and scenario=$1",
        [JSON.stringify(state)],
      );
      return (
        await scoped(
          "select state from isolation17.books where org='sunrise' and scenario=$1 and seq=1",
          [],
        )
      ).state;
    });
    await scoped(
      "update isolation17.books set state=$2::jsonb,seq=2 where org='sunrise' and scenario=$1",
      [JSON.stringify(output)],
    );
    return reply({ id, hash, output });
  } catch (e) {
    return reply(
      {
        error: [
          "missing",
          "classification",
          "early",
          "missing checkpoint",
        ].includes(e.message)
          ? e.message
          : "trial refused",
      },
      422,
    );
  }
}
