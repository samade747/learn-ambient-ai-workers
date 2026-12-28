import { z } from "zod";
import { db } from "../db";
import { workersAI, unified } from "./adapters";
import { createPort, databaseLog } from "./port";

const request = z.strictObject({
  duty: z.enum(["watch-bills", "morning-brief"]),
  input: z.string().trim().min(1).max(16000),
});
export type DutyRequest = z.infer<typeof request>;

// Pinned candidates only. Serving remains disabled during qualification.
const routes = {
  "watch-bills": "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
  "morning-brief": "qwen-2.5-0.5b-instruct-q4-k-m",
} as const;

export function runDuty(env: Env, tenant: string | undefined, raw: DutyRequest) {
  if (tenant !== "sunrise" && tenant !== "crescent")
    throw Error("Unknown tenant");
  const { duty, input } = request.parse(raw);
  const port = createPort(databaseLog(db(env)), {
    "workers-ai": {
      evidence: "live",
      async send(...args) {
        if (!env.AI) throw Error("Workers AI binding required");
        return workersAI(env.AI).send(...args);
      },
    },
    cpu: {
      evidence: "live",
      async send(...args) {
        if (!env.AI) throw Error("AI binding required");
        return unified(env, () => {}).send(...args);
      },
    },
  }, []);
  return port.serve({ tenant, duty, input, model: routes[duty] });
}
