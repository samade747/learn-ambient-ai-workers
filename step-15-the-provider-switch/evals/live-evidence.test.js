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
  assert.equal(digest(manifest), "f35f2329d673538ae3085dea03a50e97d0068d9eb58014c5399ec7508d17315a");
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
