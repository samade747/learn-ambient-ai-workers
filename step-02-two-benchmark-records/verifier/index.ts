import { createRemoteJWKSet, jwtVerify } from "jose";
import { verify } from "../scripts/verify.mjs";
import cases from "../evals/cases/reference-day/level0.json";

const issuer = "https://token.actions.githubusercontent.com";
const keys = createRemoteJWKSet(new URL(issuer + "/.well-known/jwks"));
const repo = "samade747/learn-ambient-ai-workers";
const audience = "https://ambient-step-02-verifier.aiagentixz.workers.dev";
function assert(ok: unknown) {
  if (!ok) throw Error("Verification failed");
}
assert.equal = (a: unknown, b: unknown) => assert(a === b);
assert.deepEqual = (a: unknown, b: unknown) => assert(JSON.stringify(a) === JSON.stringify(b));

export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    if (request.method !== "POST" || !/^\/(?:[0-9]|10)$/.test(path))
      return new Response(null, {status: 404});
    const auth = request.headers.get("authorization") ?? "";
    if (!auth.startsWith("Bearer ")) return new Response(null, {status: 401});
    try {
      const {payload: p} = await jwtVerify(auth.slice(7), keys, {
        issuer, audience, algorithms: ["RS256"], maxTokenAge: "5m",
        requiredClaims: ["exp", "iat", "nbf"],
      });
      assert(typeof p.sub === "string" && p.sub.startsWith("repo:") && p.sub.endsWith(":ref:refs/heads/main"));
      assert(p.repository === repo && p.repository_id === "1507405828");
      assert(p.repository_owner_id === "132301326" && p.ref === "refs/heads/main");
      assert(p.event_name === "push" || p.event_name === "workflow_dispatch");
      assert(p.workflow_ref === repo + "/.github/workflows/ambient-recovery.yml@refs/heads/main");
      assert((p.job_workflow_ref === undefined || p.job_workflow_ref === p.workflow_ref) && p.runner_environment === "github-hosted");
    } catch {
      return new Response(null, {status: 403});
    }
    try {
      const [id] = await verify(assert, "https://ambient-step-02-worker.aiagentixz.workers.dev",
        env.DATABASE_URL, env.SUNRISE_KEY, env.CRESCENT_KEY, cases, Number(path.slice(1)),
        (url, init) => env.TARGET.fetch(url, init));
      return Response.json({id}, {headers: {"Cache-Control": "no-store"}});
    } catch {
      return new Response(null, {status: 502});
    }
  },
};
