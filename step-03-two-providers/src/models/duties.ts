import { z } from "zod";
import { db } from "../db";
import { workersAI, gateway } from "./adapters";
import { createPort, databaseLog } from "./port";

const request = z.strictObject({
  duty: z.enum(["watch-bills", "morning-brief"]),
  input: z.string().trim().min(1).max(16000),
});
export type DutyRequest = z.infer<typeof request>;

// Pinned candidates only. Neither route has qualified live evidence yet.
const routes = {
  "watch-bills": "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
  "morning-brief": "gpt-5-mini-2025-08-07",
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
    openai: {
      evidence: "live",
      async send(...args) {
        return gateway(
          env.AI_ACCOUNT ?? "",
          env.AI_GATEWAY_ID ?? "",
          env.AI_GATEWAY_TOKEN ?? "",
        ).send(...args);
      },
    },
  }, []);
  return port.serve({ tenant, duty, input, model: routes[duty] });
}
