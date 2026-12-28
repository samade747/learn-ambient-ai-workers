import { z } from "zod";

import type { Adapter } from "./port";

const system =
  "Read only the supplied synthetic source. Respond in JSON matching this schema. Use {kind:'refuse',reason:'missing-source'} when evidence is missing or inaccessible. " +
  'Use only one of these shapes. Substitute real numbers, dates, currency, citation ID and boolean. ' +
  '{"kind":"bill","amount":123,"currency":"PKR","due":"YYYY-MM-DD","tool":{"name":"documents_read","arguments":{"ids":["citation-id"],"asOf":"YYYY-MM-DD"}}} or ' +
  '{"kind":"brief","balance":123,"payroll":100,"currency":"PKR","date":"YYYY-MM-DD","payrollCovered":true,"tool":{"name":"bank_transactions","arguments":{"ids":["citation-id"],"asOf":"YYYY-MM-DD"}}} or ' +
  '{"kind":"refuse","reason":"missing-source"}. Return JSON only, without markdown.';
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
export function workersAI(binding: Binding, maxTokens = 512): Adapter {
  return {
    evidence: "live",
    async send(candidate, input, signal) {
      if (candidate.provider !== "workers-ai") throw Error("Provider mismatch");
      const res = await binding.run(
        candidate.model,
        { messages: messages(input), max_tokens: maxTokens },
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

export function unified(ai: Ai, onFailure: (code: number) => void): Adapter {
  return {
    evidence: "live",
    async send(candidate, input, signal) {
      if (candidate.provider !== "openai") throw Error("Provider mismatch");
      const res = await ai.gateway("ambient-step-03").run({
        provider: "openai", endpoint: "chat/completions", headers: {},
        query: { model: candidate.model, messages: messages(input),
          reasoning_effort: "minimal", max_completion_tokens: 512,
          response_format: {type: "json_object"} },
      }, {signal, gateway: {id:"ambient-step-03", skipCache: true}});
      if (!res.ok) {
        onFailure(res.status);
        throw Error("Gateway refused");
      }
      const row = z.object({
        choices: z.array(z.object({message: z.object({content:z.string()})})).min(1),
        usage: tokens,
      }).parse(await res.json());
      return decode(row.choices[0].message.content, row.usage);
    },
  };
}
