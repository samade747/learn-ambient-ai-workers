import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import os from "node:os";
import assert from "node:assert/strict";
const dir = fs.mkdtempSync(os.tmpdir() + "/ledger19-");
const load = async (version) =>
  (
    await import(
      process.argv[2] +
        "/" +
        version +
        "/node_modules/@earendil-works/pi-durable/dist/storage/sqlite/migrations.js"
    )
  ).SQLITE_MIGRATIONS;
const old = await load("1.8.0"),
  next = await load("1.12.0");
function migrate(db, list) {
  db.exec("BEGIN IMMEDIATE");
  try {
    let v = db.prepare("pragma user_version").get().user_version;
    if (v > list.at(-1).version) throw Error("forward only");
    for (const m of list)
      if (m.version > v) {
        assert.equal(m.version, ++v);
        for (const sql of m.statements) db.exec(sql);
        db.exec("pragma user_version=" + v);
      }
    db.exec("COMMIT");
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}
const src = dir + "/old",
  copy = dir + "/copy";
let db = new DatabaseSync(src);
const prior = old.slice(0, 2);
migrate(db, prior);
db.exec(
  `insert into conversations values(1,null,null,'{"invoice":"MF-2291"}')`,
);
db.close();
const original = fs.readFileSync(src);
fs.copyFileSync(src, copy);
db = new DatabaseSync(copy);
migrate(db, next);
assert.throws(() => migrate(db, prior), /forward only/);
db.close();
db = new DatabaseSync(copy);
migrate(db, next);
assert.equal(
  db.prepare("select record from conversations").get().record,
  '{"invoice":"MF-2291"}',
);
assert.deepEqual(fs.readFileSync(src), original);
console.log({
  source: 2,
  target: db.prepare("pragma user_version").get().user_version,
  originalUnchanged: true,
  downgrade: "blocked",
  reopen: "ok",
});
db.close();
