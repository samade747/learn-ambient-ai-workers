import {z} from "zod"
const command=z.looseObject({op:z.string().min(1).max(24)})
import { transact } from "./store.js";
import { desk } from "./desk.js";
const json = (value, status = 200) =>
  Response.json(value, { status, headers: { "cache-control": "no-store" } });
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === "/" || url.pathname === "/desk")
      return new Response(desk, {
        headers: {
          "content-type": "text/html;charset=utf-8",
          "content-security-policy":
            "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; form-action 'none'",
        },
      });
    if (url.pathname === "/health") return json({ step: 11, sandbox: true });
    const bearer = req.headers.get("authorization");
    const match = [
      [env.SUNRISE_KEY, "sunrise", "owner", "Nadia"],
      [env.CRESCENT_KEY, "crescent", "owner", "Bilal"],
      [env.ACCOUNTANT_KEY, "sunrise", "accountant", "Accountant"],
      [env.VIEWER_KEY, "sunrise", "viewer", "Viewer"],
    ].find(([key]) => key && bearer === "Bearer " + key);
    if (!match) return json({ error: "unauthorized" }, 401);
    const [, org, role, person] = match;
    const provider = url.searchParams.get("provider") ?? "workers-ai";
    if (
      !["cpu", "workers-ai"].includes(provider) ||
      url.pathname !== "/review" ||
      !["GET", "POST"].includes(req.method)
    )
      return json({ error: "invalid route" }, 400);
    const drill = env.DRILL_KEY && req.headers.get("x-drill") === env.DRILL_KEY;
    const label = url.searchParams.get("trial") ?? "day";
    if (!/^[a-z0-9-]{1,32}$/.test(label) || (!drill && label !== "day"))
      return json({ error: "invalid scenario" }, 403);
    const fault = drill && label !== "day" ? req.headers.get("x-fault") : null;
    try {
      const body = req.method === "POST" ? await req.json() : null;
      if (req.method === "POST" && !command.safeParse(body).success)
        return json({ error: "invalid request" }, 400);
      return json(
        await transact(
          env.DATABASE_URL,
          { org, role, person },
          provider,
          provider + "-" + label,
          body,
          fault,
        ),
      );
    } catch (e) {
      const known =
        /^(denied|stale|expired|invalid sandbox|approval missing|unknown result|simulated crash)/.test(
          e.message,
        );
      return json(
        { error: known ? e.message : "unable to commit review" },
        known ? (e.message.startsWith("denied") ? 403 : 409) : 503,
      );
    }
  },
};
