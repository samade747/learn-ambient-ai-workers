// A billing refusal never produced model evidence. Only retry after the
// operator verifies the log and releases that exact reservation in Neon.
export function pending(rows, slot) {
  return !rows.some(r => r.model === slot.model && r.item === slot.item &&
    r.repeat === slot.repeat && r.revision === slot.revision &&
    !(r.status === "failed" && r.gatewayStatus === 402));
}
