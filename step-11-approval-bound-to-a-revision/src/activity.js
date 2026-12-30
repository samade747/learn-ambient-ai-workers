const date = () => new Date(Date.now() + 18000000).toISOString().slice(0, 10);
const sum = (rows) => rows.reduce((n, r) => n + r.cost, 0);
export const today = (s) => s.rows.filter((r) => r.day === date());
export function record(s, ctx, kind, fields) {
  const row = {
    cost: 0,
    approval: null,
    ...fields,
    ...ctx,
    kind,
    org: s.p.org,
    actor: s.p.actor,
    day: date(),
    at: new Date().toISOString(),
  };
  row.taskCost = sum(s.rows.filter((r) => r.task === ctx.task)) + row.cost;
  s.rows.push(row);
  return row;
}
