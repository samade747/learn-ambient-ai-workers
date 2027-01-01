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
    assert.equal(x.batch, batch);
    assert.equal(x.data.id, batch + "-" + f.slice(0, -5));
    assert.equal(x.data.hash, ref.data.hash);
    versions.add(x.version);
    const { receipt, ...result } = x.data.output,
      { receipt: prior, ...key } = ref.data.output;
    assert.deepEqual(result, key);
    assert.equal(!!receipt, !!prior);
    if (receipt) {
      assert.equal(receipt.valid, true);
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
      assert.ok(receipt.usage.completion_tokens > 0);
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
for (const [path, data] of [
  ["models/reproduction", calls],
  ["product/reproduction", summary],
])
  fs.writeFileSync(
    "benchmarks/" + path + ".json",
    JSON.stringify(data, null, 2) + "\n",
  );
console.log(summary);
const drift = fs
  .readFileSync("verification/drift19.jsonl", "utf8")
  .trim()
  .split("\n")
  .map(JSON.parse);
assert.equal(drift.length, 12);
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
  const rows = read("verification/restore19.json").audit.filter((x) =>
    x[2].includes("provider=" + p),
  );
  assert.deepEqual(
    rows.slice(-10).map((x) => x[4]),
    [403, 409, 201, 409, 409, 200, 200, 409, 200, 200],
  );
}
