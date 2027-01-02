// Bind a credential file to its own Workers subdomain before any network call.
export function origins(env) {
  const { STEP19_SUBDOMAIN: account, STEP19_SERVICE: service } = env;
  if (
    typeof account !== "string" ||
    !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(account) ||
    !["worker", "replica"].includes(service)
  )
    throw Error(
      "Set STEP19_SUBDOMAIN and STEP19_SERVICE in the private client configuration",
    );
  for (const field of ["SUNRISE_KEY", "CRESCENT_KEY", "DRILL_KEY"]) {
    if (!env[field]?.trim()) throw Error("Missing " + field);
  }
  const suffix = "." + account + ".workers.dev";
  const worker = "https://ambient-step-19-" + service + suffix;
  if (env.WORKER_ORIGIN && env.WORKER_ORIGIN !== worker)
    throw Error("Worker origin does not match client configuration");
  return { worker, feed: "https://ambient-step-19-sources" + suffix };
}
export function transferOrigins(source, target) {
  const a = origins(source),
    b = origins(target);
  if (
    !source.SEAL?.trim() ||
    a.worker === b.worker ||
    ["SUNRISE_KEY", "CRESCENT_KEY", "DRILL_KEY"].some(
      (k) => source[k] === target[k],
    )
  )
    throw Error("Transfer requires separate workers and fresh credentials");
  return { worker: a.worker, replica: b.worker, feed: a.feed };
}
