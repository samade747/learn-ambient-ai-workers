import { identity } from "../contracts/identity";
import { book } from "./store";
import { describeDuty, step } from "./index";
import { pkDay } from "../money/index";
export async function duties(req: Request, env: Env) {
  const path = new URL(req.url).pathname;
  const auth = req.headers.get("authorization");
  const org = identity(req, env);
  const role = org
    ? "owner"
    : env.ACCOUNTANT_KEY && auth === "Bearer " + env.ACCOUNTANT_KEY
      ? "accountant"
      : env.EVENT_KEY && auth === "Bearer " + env.EVENT_KEY
        ? "feed"
        : null;
  if (!role) return new Response(null, { status: 401 });
  if (!env.DATABASE_URL) return new Response(null, { status: 503 });
  const tenant = org ?? "sunrise";
  if (path !== "/duties" && !path.startsWith("/duties/"))
    return new Response(null, { status: 404 });
  const channel = path.slice(8);
  if (
    !["", "chat", "whatsapp", "events"].includes(channel) ||
    (channel === "events") !== (role === "feed")
  )
    return new Response(null, { status: 403 });
  const store = book(env.DATABASE_URL, tenant);
  const { seq, data } = await store.load();
  let s = data;
  if (req.method === "POST" && channel) {
    let input;
    try {
      input = await req.json();
      s = step(
        data,
        input,
        role,
        tenant === "sunrise" ? "Nadia" : "Bilal",
        pkDay(new Date().toISOString()),
      );
    } catch {
      return Response.json(
        {
          error:
            "Check role and current proposal. Please specify a supported duty, scope, time or status.",
        },
        { status: 422 },
      );
    }
    try {
      await store.commit(seq, s, role, channel, input);
    } catch (e) {
      if ((e as { code: string }).code === "23505")
        return Response.json(
          { error: "Read the latest version and retry" },
          { status: 409 },
        );
      throw e;
    }
  } else if (req.method !== "GET" || channel)
    return new Response(null, { status: 405 });
  if (role === "feed") return Response.json({ received: true });
  const readback = [
    ...Object.values(s.current),
    ...Object.values(s.pending),
  ].map(describeDuty);
  return Response.json(
    {
      current: s.current,
      pending: s.pending,
      readback,
      notice: s.notice,
      tasks: s.tasks,
      stats: s.stats,
      declined: s.declined,
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
