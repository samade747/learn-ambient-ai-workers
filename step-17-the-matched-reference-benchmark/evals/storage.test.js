import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { execute, withinRetention } from "../src/computer/control.js";

test("folder reads expire at seven days, including invalid clock evidence", () => {
  const end = 7 * 86400000;
  const valid = (time) => withinRetention("sunrise", new Date(time), end);
  assert.equal(valid(1), true);
  for (const time of [0, -1, NaN, end + 1]) assert.equal(valid(time), false);
});

for (const provider of ["cpu", "workers-ai"]) {
  test(provider + " close requires storage acknowledgement and valid budget", async () => {
    const opts = { org: "sunrise", task: "close", provider };
    let starts = 0, stops = 0;
    const machine = {
      start: async () => starts++,
      stop: async () => stops++,
      restore: async () => null,
      save: async () => {},
      job: async () => fs.readFileSync("fixtures/computer/close.xml", "utf8"),
    };
    for (const budget of [NaN, Infinity, null, "250000", 150000.5])
      assert.equal((await execute({ ...opts, budget }, machine)).status, "held");
    assert.equal(starts, 0);
    for (const publish of [undefined, async () => false, async () => null,
      async () => { throw Error("storage unavailable"); }]) {
      const result = await execute(opts, { ...machine, publish });
      assert.equal(result.status, "held");
      assert.equal(result.document, undefined);
    }
    assert.equal(starts, 4);
    assert.equal(stops, starts);
  });
}
