export function apply(s, p, a, now) {
  const receipt = {
    key: p.key,
    approval: a.id,
    actor: s.p.actor,
    owner: a.person,
    org: p.org,
    task: p.task,
    revision: p.revision,
    hash: p.hash,
    action: p.action,
    params: p.params,
    at: now,
  };
  if (p.action === "send") s.outbox.push(receipt);
  else if (p.action === "remove" && s.run) {
    s.run = null;
    s.removal = receipt;
  } else throw Error("invalid sandbox action");
  return receipt;
}
export function lookup(s, key) {
  return [...s.outbox, s.removal].find((r) => r?.key === key);
}
