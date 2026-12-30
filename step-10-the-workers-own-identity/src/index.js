import {z} from "zod"
const payload=z.union([
 z.strictObject({provider:z.enum(["workers-ai","cpu"]),mode:z.enum(["day","quiet","loop"]),batch:z.string().regex(/^[-a-z0-9]{1,42}$/)}),
 z.strictObject({to:z.email(),id:z.string().min(1).max(255),text:z.string().max(65536)}),
 z.strictObject({id:z.string().min(1).max(120),revision:z.int().positive()})
])
import { desk } from "./desk.js";
import { EmailMessage } from "cloudflare:email";
import { deliver } from "./identity/delivery.js";
import { auth, store, model, sender } from "./identity/services.js";
import { route, today, runDay } from "./identity/core.js";
import data from "./data.json" with { type: "json" };
const response = (x, status = 200) =>
  Response.json(x, { status, headers: { "cache-control": "no-store" } });
async function enqueue(env, to, id, text) {
  const org =
    to === (env.SUNRISE_ADDRESS ?? "sunrise@ledger.test")
      ? "sunrise"
      : to === (env.CRESCENT_ADDRESS ?? "crescent@ledger.test")
        ? "crescent"
        : null;
  if (!org || typeof id !== "string" || !id || typeof text !== "string")
    throw Error("invalid");
  const { s } = await store(env, org);
  if (s.p.address !== to) throw Error("recipient");
  const hash = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(id),
  );
  const packet = {
    to,
    id: Array.from(new Uint8Array(hash))
      .map((n) => n.toString(16).padStart(2, "0"))
      .join(""),
    text,
  };
  const preview = { p: s.p, rows: [] };
  route(preview, packet);
  await env.MAIL.send({
    org,
    actor: s.p.actor,
    to,
    id: packet.id,
    review: preview.rows[0].kind === "review",
  });
}
export default {
  async email(message, env) {
    if (message.rawSize > 65536) return message.setReject("Message too large");
    await enqueue(
      env,
      message.to,
      message.headers.get("message-id"),
      await new Response(message.raw).text(),
    );
  },
  async queue(batch, env) {
    for (const msg of batch.messages) {
      const { org, actor, to, id, review } = msg.body;
      const { s, save } = await store(env, org);
      if (s.p.actor !== actor) throw Error("actor");
      if (route(s, { to, id, text: review ? "review bank" : "reply" }))
        await save();
      msg.ack();
    }
  },
  async fetch(req, env) {
    const path = new URL(req.url).pathname;
    if (path === "/" || path === "/desk")
      return new Response(desk, {
        headers: {
          "content-type": "text/html;charset=utf-8",
          "content-security-policy":
            "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; form-action 'none'",
        },
      });
    if (path === "/health")
      return response({ service: "Ledger Desk", step: 10, mode: "sandbox" });
    const org = auth(req, env);
    if (!org) return response({ error: "unauthorized" }, 401);
    try {
      const { s, save, excluded } = await store(env, org);
      if (path === "/today" && req.method === "GET") {
        const activity = today(s);
        return response({
          principal: s.p,
          activity,
          previous: activity.length ? [] : s.rows.slice(-80),
        });
      }
      if (req.method !== "POST") return response({}, 405);
      const { to, id, text, provider, mode, batch, revision } =
        payload.parse(await req.json());
      if (path === "/dispatch" && env.VERIFIED_MAIL) {
        if (
          s.p.address !==
            (org === "sunrise" ? env.SUNRISE_ADDRESS : env.CRESCENT_ADDRESS) ||
          s.p.contact !==
            (org === "sunrise" ? env.SUNRISE_RECIPIENT : env.CRESCENT_RECIPIENT)
        )
          return response({}, 403);
        await deliver(
          s,
          save,
          id,
          revision,
          sender(env.VERIFIED_MAIL, EmailMessage),
        );
        return response({ sent: true });
      }
      if (path === "/mail") {
        if (to !== s.p.address) return response({}, 403);
        await enqueue(env, to, id, text);
        return response({ queued: true }, 202);
      }
      if (
        path !== "/run" ||
        org !== "sunrise" ||
        !["workers-ai", "cpu"].includes(provider) ||
        !["day", "quiet", "loop"].includes(mode) ||
        typeof batch !== "string" ||
        !/^[-a-z0-9]{1,42}$/.test(batch)
      )
        return response({}, 400);
      const start = s.rows.length;
      const supplier = data[0].items.find(
        (r) => r.id === "mf-invoice",
      ).supplier;
      await runDay(
        s,
        provider,
        mode,
        model(env, org, provider),
        save,
        batch,
        await excluded(supplier),
      );
      return response(s.rows.slice(start));
    } catch (e) {
      return response(
        { error: e.message === "conflict" ? "retry" : "request stopped" },
        409,
      );
    }
  },
};
