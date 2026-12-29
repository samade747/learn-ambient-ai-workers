import { z } from "zod";
const entry = z.strictObject({
  provider: z.enum(["workers-ai", "cpu"]),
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
const cpu = (model: string, version: string, source: string) =>
  entry.parse({
    ...documented, provider: "cpu", model, version, source,
    inputUSDPerMillion: 0, outputUSDPerMillion: 0, toolCalls: false,
  });
export const catalog = [
  cf("llama-3.3-70b-instruct-fp8-fast", 0.293, 2.253),
  cf("llama-4-scout-17b-16e-instruct", 0.27, 0.85),
  cpu("qwen-2.5-0.5b-instruct-q4-k-m", "9217f5db79a29953eb74d5343926648285ec7e67",
    "https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF"),
  cpu("smol-lm2-360m-instruct-q4-k-m", "7be6f65f1db715fe5dc5a4634c0d459b4eed42ec",
    "https://huggingface.co/bartowski/SmolLM2-360M-Instruct-GGUF"),
] as const;
