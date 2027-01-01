import { createRemoteJWKSet, jwtVerify } from "jose";
import { z } from "zod";
import { classify } from "./models/port";
import { route } from "./models/routes.js";
const issuer = "https://token.actions.githubusercontent.com";
const keys = createRemoteJWKSet(new URL(issuer + "/.well-known/jwks"));
const repo = "samade747/learn-ambient-ai-workers";
const ref = "refs/heads/step-19/portability";
const reply = (body, status = 200) =>
  Response.json(body, { status, headers: { "cache-control": "no-store" } });
const shadow = Array.from({ length: 7 }, (_, i) => ({
  id: "day" + i,
  duty: i % 2 ? "brief" : "watch",
  amount: i === 0 ? 84000 : 0,
  source:
    i === 0
      ? "Metro Flour invoice after oven repair. Owner review required."
      : "Nothing pending",
  expected: i === 0 ? "invoice" : "unavailable",
  seeds: [i + 1],
}));
export async function league(req, env) {
  if (req.method !== "POST") return reply({}, 405);
  try {
    const body = await req.json();
    const demo = body.demo === true;
    let items = shadow;
    if (demo) {
      if (
        !env.SUNRISE_KEY ||
        req.headers.get("authorization") !== "Bearer " + env.SUNRISE_KEY ||
        !env.DRILL_KEY ||
        req.headers.get("x-drill") !== env.DRILL_KEY
      )
        return reply({}, 403);
    } else {
      const { payload: p } = await jwtVerify(
        (req.headers.get("authorization") || "").replace(/^Bearer /, ""),
        keys,
        { issuer, audience: "ambient-step-19", algorithms: ["RS256"] },
      );
      if (
        p.repository !== repo ||
        p.ref !== ref ||
        p.workflow_ref !==
          repo + "/.github/workflows/ambient-step-19.yml@" + ref ||
        p.event_name !== "push" ||
        p.actor !== "samade747"
      )
        return reply({}, 403);
      items = JSON.parse(atob(env.LEAGUE_CASES));
      if (body.drift) {
        const { org, index, batch } = z
          .object({
            org: z.enum(["sunrise", "crescent"]),
            index: z.int().min(0).max(5),
            batch: z.string().regex(/^[0-9-]{1,22}$/),
          })
          .parse(body);
        const item = items[index];
        const r = await classify(env, {
          org,
          id: "drift-" + batch + "-" + org + "-" + index,
          provider: "cpu",
          stage: "classify",
          seed: item.seeds[0],
          data: JSON.stringify({ source: item.source }),
        });
        return reply({
          org,
          index,
          pass: r.valid && r.choice === item.expected,
          model: r.model,
        });
      }
    }
    if (body.list)
      return reply(
        items.map(({ id, duty, seeds, expected }) => ({
          id,
          duty,
          seeds,
          expected,
        })),
      );
    const { index, plan, repeat, batch } = z
      .object({
        index: z
          .int()
          .min(0)
          .max(items.length - 1),
        plan: z.enum(["incumbent", "challenger"]),
        repeat: z
          .int()
          .min(0)
          .max(demo ? 0 : 4),
        batch: z.string().regex(/^[a-z0-9-]{1,25}$/),
      })
      .parse(body);
    const item = items[index],
      seed = item.seeds[repeat];
    const calls: any[] = [];
    let count = 0;
    const result = await route(
      { org: "sunrise", item, plan },
      async (provider, stage, data) => {
        const id = ["l16", batch, index, plan[0], repeat, count++].join("-");
        if (count > 3) throw Error("cap");
        try {
          const { choice, ...receipt } = await classify(env, {
            org: "sunrise",
            provider,
            id,
            data: JSON.stringify(data),
            stage,
            seed,
            remaining: 300000,
          });
          calls.push({ ...receipt, stage });
          return choice;
        } catch (e) {
          calls.push({ provider, stage, id, failed: true });
          throw Error(
            /^gateway 5|timeout/i.test(e.message) ? "unavailable" : "denied",
          );
        }
      },
    );
    return reply({
      calls,
      attempts: result.attempts,
      answer: result.answer,
      reason: result.reason,
      ...(demo ? { handoff: result.record, draft: result.draft } : {}),
    });
  } catch {
    return reply({ error: "denied" }, 403);
  }
}
