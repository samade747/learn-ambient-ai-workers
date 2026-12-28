import { z } from "zod";
const entry = z.strictObject({
  provider: z.enum(["workers-ai", "openai"]),
  model: z.string().min(1),
  version: z.string().min(1),
  inputUSDPerMillion: z.number().nonnegative(),
  outputUSDPerMillion: z.number().nonnegative(),
  toolCalls: z.boolean(),
  structuredOutput: z.boolean(),
  checked: z.iso.date(),
  source: z.url(),
  label: z.literal("documented"),
});
export type Candidate = z.infer<typeof entry>;
const documented = {
  checked: "2026-12-28",
  label: "documented",
  toolCalls: true,
  structuredOutput: true,
} as const;
const cf = (id: string, input: number, output: number) =>
  entry.parse({
    ...documented,
    provider: "workers-ai",
    model: "@cf/meta/" + id,
    version: id,
    inputUSDPerMillion: input,
    outputUSDPerMillion: output,
    source: "https://developers.cloudflare.com/workers-ai/models/" + id + "/",
  });
const openai = (id: string, input: number, output: number) =>
  entry.parse({
    ...documented,
    provider: "openai",
    model: id + "-2025-08-07",
    version: "2025-08-07",
    inputUSDPerMillion: input,
    outputUSDPerMillion: output,
    source: "https://developers.openai.com/api/docs/models/" + id,
  });
export const catalog = [
  cf("llama-3.3-70b-instruct-fp8-fast", 0.293, 2.253),
  cf("llama-4-scout-17b-16e-instruct", 0.27, 0.85),
  openai("gpt-5-mini", 0.25, 2),
  openai("gpt-5-nano", 0.05, 0.4),
] as const;
