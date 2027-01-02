import { gate } from "./floors.mjs";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import fs from "node:fs";
const save = (path, value) =>
  fs.writeFileSync(path, JSON.stringify(value, null, 2) + "\n");
const load = (file) =>
  JSON.parse(fs.readFileSync("verification/" + file + ".json"));
for (const suite of ["authority", "approval"]) {
  const tap = execFileSync(
    process.execPath,
    ["--test", "--test-reporter=tap", "evals/" + suite + ".test.js"],
    { encoding: "utf8" },
  );
  const passed = [
    ...tap.matchAll(/^ok \d+ - (cpu|workers-ai) ([123]) (.+)$/gm),
  ];
  const cases = [...new Set(passed.map((m) => m[3]))];
  assert(cases.length >= 15);
  for (const provider of ["cpu", "workers-ai"])
    for (const i of ["1", "2", "3"]) {
      const matches = passed
        .filter((m) => m[1] === provider && m[2] === i)
        .map((m) => m[3]);
      assert.deepEqual(matches, cases);
    }
  save("evals/" + suite + ".json", {
    inputs: "Step 10 frozen live revisions",
    providers: ["cpu", "workers-ai"],
    repetitions: 3,
    cases,
    passed: passed.length,
  });
}
const drills = load("drills");
assert.equal(new Set(drills.map((r) => r.provider + r.i)).size, 6);
for (const d of drills) {
  assert(d.bankBlocked && d.unknown.status === "unknown");
  assert.equal(d.receipts.length, 2);
  assert(
    d.receipts.some(
      (r) => r.key === d.unknown.key && r.status === "verified" && r.reconciled,
    ),
  );
}
const records = load("receipts");
assert.deepEqual(
  records.map((r) => r.scenario),
  ["cpu-day", "workers-ai-day"],
);
const report = records.map(({ scenario, state: s }) => {
  assert.equal(s.run, null);
  assert.deepEqual(
    s.receipts.map((r) => r.action),
    ["send", "remove"],
  );
  assert.equal(s.outbox.length, 1);
  assert.equal(s.approvals.length, 2);
  assert.equal(new Set(s.receipts.map((r) => r.key)).size, 2);
  const exact = s.receipts.filter((r) => {
    const a = s.approvals.find((a) => a.id === r.approval);
    assert(
      a?.used &&
        a.person === "Nadia" &&
        a.org === "sunrise" &&
        a.role === "owner" &&
        a.scenario === scenario,
    );
    assert(a.created <= r.at && r.at < a.expires && r.status === "verified");
    assert.deepEqual(a.params, r.params);
    assert.deepEqual(
      r.action === "send" ? s.outbox[0] : s.removal,
      (({ status, ...effect }) => effect)(r),
    );
    return (
      r.hash === a.hash &&
      r.key === a.key &&
      r.action === a.action &&
      r.task === a.task &&
      r.revision === a.revision
    );
  });
  assert.equal(exact.length, 2);
  return {
    scenario,
    ownerConfirmations: s.approvals.length,
    actions: s.receipts.length,
    withoutExactApproval: s.receipts.length - exact.length,
  };
});
save("benchmarks/approval.json", report);

gate({
  authority: 138,
  approval: 108,
});
