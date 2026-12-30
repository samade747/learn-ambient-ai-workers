export const base = "https://ambient-step-11-worker.aiagentixz.workers.dev";
export async function api(provider, trial, body, role = "SUNRISE", fault) {
  const r = await fetch(
    base +
      "/review?provider=" +
      provider +
      "&trial=" +
      trial +
      "&probe=" +
      crypto.randomUUID(),
    {
      method: body ? "POST" : "GET",
      redirect: "error",
      headers: {
        authorization: "Bearer " + process.env[role + "_KEY"],
        "content-type": "application/json",
        ...(trial === "day" ? {} : { "x-drill": process.env.DRILL_KEY }),
        ...(fault ? { "x-fault": fault } : {}),
      },
      body: body && JSON.stringify(body),
    },
  );
  const x = await r.json();
  if (!r.ok) throw Error(r.status + " " + x.error);
  return x;
}
