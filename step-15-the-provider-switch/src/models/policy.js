export function scan(value, secrets) {
  const raw = JSON.stringify(value);
  if (secrets.some((k) => k && raw.includes(k))) throw Error("secret detected");
}
export async function check(p, provider, vault, budget) {
  if (
    !["sunrise", "crescent"].includes(p.org) ||
    !["cpu", "workers-ai"].includes(provider) ||
    !p.allowed.includes(provider)
  )
    throw Error("prohibited");
  if (!p.qualified.includes(provider)) throw Error("does not qualify");
  if (budget < 300000) throw Error("budget");
  if (provider === "workers-ai") return null;
  if (!p.ref) throw Error("revoked");
  if (
    !(
      p.org === "sunrise" ? ["SUNRISE_V1", "SUNRISE_V2"] : ["CRESCENT_BYOK"]
    ).includes(p.ref)
  )
    throw Error("foreign");
  const value = await vault(p.ref);
  if (!value) throw Error("missing");
  return value;
}
