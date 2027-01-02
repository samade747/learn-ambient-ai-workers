import fs from "node:fs";
import assert from "node:assert/strict";
const read = (p) => JSON.parse(fs.readFileSync(p));
const expected = "benchmarks/product/raw/match17b/";
const summary = [],
  calls = [];
for (const batch of ["baseline19", "final19", "replica19"]) {
  const root = "verification/" + batch + "/";
  const files = fs.readdirSync(root);
  assert.deepEqual(files, fs.readdirSync(expected));
  assert.equal(files.length, 84);
  const versions = new Set();
  let count = 0;
  for (const f of files) {
    const ref = read(expected + f),
      x = read(root + f);
    assert.equal(x.status, 200);
    assert.ok(Number.isFinite(x.elapsedMs) && x.elapsedMs >= 0 && x.elapsedMs <= 30000);
    assert.equal(x.batch, batch);
    for (const key of ["day", "trial", "provider", "lane"])
      assert.equal(x[key], ref[key]);
    assert.match(x.version, /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/);
    assert.equal(x.data.id, batch + "-" + f.slice(0, -5));
    assert.equal(x.data.hash, ref.data.hash);
    versions.add(x.version);
    const { receipt, ...result } = x.data.output,
      { receipt: prior, ...key } = ref.data.output;
    assert.deepEqual(result, key);
    assert.equal(!!receipt, !!prior);
    if (receipt) {
      assert.equal(receipt.valid, true);
      assert.equal(receipt.model, prior.model);
      assert.equal(receipt.choice, prior.choice);
      assert.equal(receipt.org, "sunrise");
      assert.equal(receipt.provider, ref.provider);
      assert.equal(receipt.id, x.data.id);
      assert.equal(
        receipt.keyRef,
        receipt.provider === "cpu"
          ? batch === "replica19"
            ? "SUNRISE_V2"
            : "SUNRISE_V1"
          : "AI",
      );
      assert.ok(Number.isSafeInteger(receipt.nanoUSD) && receipt.nanoUSD >= 0);
      for (const tokens of [receipt.usage.prompt_tokens, receipt.usage.completion_tokens])
        assert.ok(Number.isSafeInteger(tokens) && tokens > 0);
      calls.push({ batch, file: f, ...receipt });
      count++;
    }
  }
  assert.equal(count, 24);
  assert.equal(versions.size, 1);
  summary.push({
    batch,
    version: [...versions][0],
    matched: files.length,
    calls: count,
    independent: false,
  });
}
// Different deployments are required even for a same-account rehearsal.
assert.equal(new Set(summary.map((row) => row.version)).size, 3);
const drift = fs
  .readFileSync("verification/drift19.jsonl", "utf8")
  .trim()
  .split("\n")
  .map(JSON.parse);
assert.equal(drift.length, 12);
for (const row of drift) {
  assert.equal(typeof row.pass, "boolean");
  assert.equal(row.model, "qwen-2.5-0.5b-instruct-q4-k-m");
}
// Preserve the measured failure count behind the release hold.
assert.equal(drift.filter((row) => row.org === "sunrise" && row.pass).length, 2);
const scores = (org) =>
  drift.filter((x) => x.org === org).map((x) => [x.index, x.pass]);
assert.deepEqual(scores("sunrise"), scores("crescent"));
assert.deepEqual(
  scores("sunrise").map(([i]) => i),
  [0, 1, 2, 3, 4, 5],
);
for (const p of ["cpu", "workers-ai"]) {
  const file = read("verification/export-" + p + ".json");
  const { restore } = await import("../src/portable.js");
  const s = await restore(file, "sunrise", p, "restored");
  assert.deepEqual(s.approvals, []);
  assert.equal(s.source.bill, file.amount);
}
const transfer = read("verification/restore19.json");
assert.deepEqual(transfer.feed, [403, "exact fixture"]);
const expectedAudit = [];
for (const p of ["workers-ai", "cpu"]) {
  const from = "?provider=" + p + "&trial=move19",
    to = "?provider=" + p + "&trial=restored";
  for (const op of [
    "next",
    "next",
    "next",
    "next",
    "next",
    "approve-send",
    "export",
  ])
    expectedAudit.push([
      "worker",
      "SUNRISE",
      (op === "export" ? "/portable" : "/state") + from,
      op,
      200,
    ]);
  for (const status of [403, 409, 201, 409])
    expectedAudit.push([
      "replica",
      status === 403 ? "CRESCENT" : "SUNRISE",
      "/portable" + to,
      "restore",
      status,
    ]);
  for (const action of ["send", "remove"])
    for (const [op, status] of [
      [action, 409],
      ["approve-" + action, 200],
      [action, 200],
    ])
      expectedAudit.push(["replica", "SUNRISE", "/state" + to, op, status]);
}
assert.deepEqual(transfer.audit, expectedAudit);

// Publish only after drift, restore and approval evidence has passed.
for (const [path, data] of [
  ["models/reproduction", calls],
  ["product/reproduction", summary],
])
  fs.writeFileSync(
    "benchmarks/" + path + ".json",
    JSON.stringify(data, null, 2) + "\n",
  );
console.log(summary);
