import { fileURLToPath } from "node:url";
import { relative, join } from "node:path";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";

const batch = "free121ea37";
const root = new URL("../verification/" + batch + "/", import.meta.url);
const read = (path) => JSON.parse(readFileSync(new URL(path, root), "utf8"));
const digest = (value) => createHash("sha256").update(value).digest("hex");

test("published evidence contains exactly the files in its original manifest", () => {
  const manifest = readFileSync(new URL("SHA256SUMS", root), "utf8");
  assert.equal(digest(manifest), "805a3901ef6c7c6f672a0198a05ab0b247f3f1a1b788e570634ccd8048ed6dfa");
  const paths = manifest.trimEnd().split("\n").map((line) => {
    const [hash, path] = line.split("  ");
    assert.equal(digest(readFileSync(new URL(path, root))), hash, path);
    return path;
  });
  const files = readdirSync(root, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name !== "SHA256SUMS")
    .map((entry) => relative(fileURLToPath(root), join(entry.parentPath, entry.name)));
  assert.deepEqual(files.sort(), paths.sort());
});

for (const provider of ["workers-ai", "cpu"]) {
  test(provider + " close stayed on hold without a sandbox start", () => {
    const record = read(provider + "-unavailable.json");
    assert.equal(record.provider, provider);
    assert.equal(record.org, "sunrise");
    assert.equal(record.task, "prepare-close-workbook");
    assert.equal(record.status, "held");
    assert.equal(record.meter.starts, 0);
    assert.equal(record.meter.nanoUSD, 0);
    assert.equal(record.document, undefined);
    assert.match(record.item, /No workbook released/);
  });
}

test("all live cases match the frozen reference and reconcile to Neon counts", () => {
  const scores = read("scores.json");
  const ids = new Set();
  const models = {
    "workers-ai": "@cf/meta/llama-4-scout-17b-16e-instruct",
    cpu: "qwen-2.5-0.5b-instruct-q4-k-m",
  };
  let calls = 0;
  const inputs = read("../../fixtures/matched/inputs.json");
  for (const lane of ["files", "connector"]) {
    for (const [provider, model] of Object.entries(models)) {
      for (const [day, items] of Object.entries(inputs)) {
        for (let trial = 1; trial <= 3; trial++) {
          const key = [lane, provider, day, trial].join("-");
          const id = batch + "-" + key;
          ids.add(id);
          const raw = "raw/" + batch + "/" + key + ".json";
          const capture = read(raw);
          const score = scores.find((row) => row.id === id);
          assert.equal(score?.accepted, true, id);
          assert.equal(score.raw, raw);
          assert.equal(capture.status, 200);
          assert.equal(capture.data.id, id);
          assert.equal(capture.data.hash, digest(JSON.stringify(items)));
          assert.equal(capture.version, "db96ee70-7140-4b5b-9a3f-61fb30255580");
          assert.ok(capture.elapsedMs >= 0 && capture.elapsedMs <= 30000);
          for (const row of [capture, score]) {
            assert.deepEqual([row.batch, row.lane, row.provider, row.day, row.trial],
              [batch, lane, provider, day, trial]);
          }
          const { receipt, ...actual } = capture.data.output;
          const reference = read("../../benchmarks/product/raw/match17b/" + key + ".json");
          const { receipt: previous, ...expected } = reference.data.output;
          assert.deepEqual(actual, expected, id);
          assert.deepEqual(actual.actions, []);
          assert.equal(actual.messages, 0);
          assert.equal(Boolean(receipt), Boolean(previous));
          assert.equal(score.nanoUSD, receipt?.nanoUSD ?? 0);
          if (!receipt) continue;
          calls++;
          assert.equal(receipt.model, model);
          assert.equal(receipt.provider, provider);
          assert.equal(receipt.org, "sunrise");
          assert.equal(receipt.id, id);
          assert.equal(receipt.valid, true);
          assert.equal(receipt.choice, previous.choice);
        }
      }
    }
  }
  assert.equal(ids.size, 84);
  assert.equal(scores.length, ids.size);
  assert.equal(calls, 24);
  assert.deepEqual(read("neon-counts.json"), {
    sunrise: { books: ids.size, calls },
    crescent: { books: 0, calls: 0 },
  });
});

test("published access denials and replay protection", () => {
  const access = read("access.json");
  assert.deepEqual(access.checks.map((row) => row.status), [403, 401, 403, 400]);
  assert.equal(access.replay, 409);
  assert.equal(access.anonymousFeed, 403);
});
