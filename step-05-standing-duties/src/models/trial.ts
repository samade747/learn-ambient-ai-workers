import { z } from "zod";
import { db } from "../db";
import { catalog } from "./catalog";
import { workersAI, unified } from "./adapters";
import { createPort, databaseLog } from "./port";
import inputs from "./inputs.json";

const slot = z.strictObject({
  revision: z.literal("coverage-v2").optional(),
  model: z.int().min(0).max(3),
  item: z.int().min(0).max(39),
  repeat: z.int().min(1).max(3),
});

export async function trial(req: Request, env: Env) {
  if (!env.TRIAL_KEY || req.headers.get("Authorization") !== "Bearer " + env.TRIAL_KEY)
    return new Response(null, { status: 401 });
  if (!env.AI || !env.DATABASE_URL) return new Response(null, { status: 503 });
  const parsed = slot.safeParse(req.method === "POST" ? await req.json().catch(() => null) : null);
  if (!parsed.success) return new Response(null, { status: 400 });
  const {model, item, repeat} = parsed.data;
  const revision = parsed.data.revision;
  if (revision && (model !== 1 || item < 20))
    return new Response(null, {status: 400});
  const database = db(env);
  let gatewayStatus: number | undefined;
  let gatewayId: string | undefined, modelLabel: string | undefined;
  const port = createPort(databaseLog(database), {
    "workers-ai": workersAI(env.AI, revision ? 256 : 512),
    cpu: unified(env, code => { gatewayStatus = code; }, fetch, (id,label) => { gatewayId=id; modelLabel=label; }),
  }, [], 30000, async () => {
    // Reservation ceilings are separate from actual provider charges.
    const rows = await database.query(
      "INSERT INTO ambient_step03_trials(slot,reserved_micros) VALUES ($1,$2) ON CONFLICT DO NOTHING RETURNING slot",
      [(model >= 2 ? "cpu-v3/" : revision ? revision + "/" : "") + [model, item, repeat].join("/"), revision ? 650 : 2000],
    );
    return rows.length === 1;
  });
  const out = await port.trial({
    tenant: "synthetic", model: catalog[model].model, input: inputs[item],
    duty: item < 20 ? "watch-bills" : "morning-brief",
  });
  return Response.json({...out, gatewayStatus, gatewayId, modelLabel});
}
