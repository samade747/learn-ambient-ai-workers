import { z } from "zod";
import { result } from "./qualify";
import type { Adapter } from "./port";

const system =
  "Read only the supplied synthetic source. Respond in JSON matching this schema. Use {kind:'refuse',reason:'missing-source'} when evidence is missing or inaccessible. " +
  JSON.stringify(z.toJSONSchema(result));
const messages = (input: string) => [
  { role: "system", content: system },
  { role: "user", content: input },
];
const tokens = z.object({
  prompt_tokens: z.int().nonnegative(),
  completion_tokens: z.int().nonnegative(),
});
function decode(content: unknown, usage: unknown) {
  const parsed = tokens.parse(usage);
  let value = content;
  if (typeof content === "string") {
    try {
      value = JSON.parse(content);
    } catch {
      value = null;
    }
  }
  return {
    value,
    usage: { input: parsed.prompt_tokens, output: parsed.completion_tokens },
  };
}
type Binding = {
  run: (
    id: string,
    request: unknown,
    options: { signal: AbortSignal },
  ) => Promise<unknown>;
};
export function workersAI(binding: Binding): Adapter {
  return {
    evidence: "live",
    async send(candidate, input, signal) {
      if (candidate.provider !== "workers-ai") throw Error("Provider mismatch");
      const res = await binding.run(
        candidate.model,
        { messages: messages(input), max_tokens: 512 },
        { signal },
      );
      const row = z.object({ response: z.unknown(), usage: tokens }).parse(res);
      return decode(row.response, row.usage);
    },
  };
}
export function gateway(
  account: string,
  gatewayId: string,
  gatewayToken: string,
  send: typeof fetch = fetch,
): Adapter {
  if (
    !/^[a-f0-9]{32}$/.test(account) ||
    !/^[-a-z0-9]{1,64}$/.test(gatewayId) ||
    !gatewayToken
  )
    throw Error("Gateway configuration required");
  const url =
    "https://gateway.ai.cloudflare.com/v1/" +
    account +
    "/" +
    gatewayId +
    "/openai/chat/completions";
  return {
    evidence: "live",
    async send(candidate, input, signal) {
      if (candidate.provider !== "openai") throw Error("Provider mismatch");
      const response = await send(url, {
        method: "POST",
        redirect: "error",
        signal,
        headers: {
          "cf-aig-authorization": "Bearer " + gatewayToken,
          "Content-Type": "application/json",
          "cf-aig-skip-cache": "true",
        },
        body: JSON.stringify({
          model: candidate.model,
          messages: messages(input),
          max_completion_tokens: 512,
          reasoning_effort: "minimal",
          response_format: { type: "json_object" },
        }),
      });
      if (!response.ok) throw Error("Gateway failed");
      const row = z
        .object({
          choices: z
            .array(z.object({ message: z.object({ content: z.string() }) }))
            .min(1),
          usage: tokens,
        })
        .parse(await response.json());
      return decode(row.choices[0].message.content, row.usage);
    },
  };
}
