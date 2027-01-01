import fs from "node:fs";
import assert from "node:assert/strict";
import routes from "../evals/cases/switch/routes.json" with { type: "json" };
const [mode, prefix] = process.argv.slice(2);
assert.match(prefix, /^[a-z0-9]{4,16}$/);
const A = "workers-ai",
  B = "cpu",
  file = "verification/" + prefix + ".json";
const evidence = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : {};
async function call(name, provider, op, tenant = "SUNRISE", expected = 200) {
  const key = name + "-" + op + "-" + expected;
  if (evidence[key]) return evidence[key];
  const trial = prefix + "-" + name;
  const res = await fetch(
    "https://ambient-step-19-worker.aiagentixz.workers.dev/switch",
    {
      method: "POST",
      headers: {
        authorization: "Bearer " + process.env[tenant + "_KEY"],
        "x-drill": process.env.DRILL_KEY,
        "content-type": "application/json",
      },
      body: JSON.stringify({ trial, provider, op }),
    },
  );
  const x = await res.json();
  console.log(
    key,
    res.status,
    x.status || x.error || x.receipt?.valid,
    x.reason || "",
  );
  assert.equal(res.status, expected);
  if (expected === 200) assert.ok(x.instance);
  evidence[key] = x;
  fs.writeFileSync(file, JSON.stringify(evidence, null, 2) + "\n");
  return x;
}
if (mode === "draft" || mode === "resume") {
  for (let i = 1; i <= 3; i++)
    for (const [j, [a, b]] of [...routes, [A, B]].entries()) {
      const name = (j === 4 ? "ban" : "pair" + j) + "-" + i;
      const x = await call(name, a, "draft");
      assert.equal(x.status, "paused");
      if (mode === "draft" || j === 4) continue;
      const y = await call(name, b, "resume");
      assert.notEqual(x.instance, y.instance);
      assert.deepEqual(x.checkpoint, y.checkpoint);
      assert.equal(y.status, "complete");
      assert.deepEqual(
        y.calls.map((c) => c.provider),
        [a, b],
      );
      assert.equal(y.summary.balance, 41000);
      assert.equal(
        (await call(name, b, "resume", "SUNRISE", 409)).error,
        "conflict",
      );
    }
} else if (mode === "ban") {
  assert.ok((await call("control", A, "probe")).receipt.valid);
  for (let i = 1; i <= 3; i++) {
    const x = await call("ban-" + i, B, "resume");
    assert.equal(x.reason, "prohibited");
    assert.equal(x.notices.length, 1);
    assert.equal(x.calls.length, 1);
  }
  assert.ok((await call("end", A, "probe")).receipt.valid);
} else if (mode === "revoked" || mode === "foreign") {
  assert.equal((await call(mode, B, "probe", "SUNRISE", 409)).error, mode);
} else {
  const org = mode === "CRESCENT_BYOK" ? "CRESCENT" : "SUNRISE";
  const { receipt } = await call(
    mode.toLowerCase().replaceAll("_", "-"),
    B,
    "probe",
    org,
  );
  assert.equal(receipt.keyRef, mode);
  assert.ok(receipt.valid);
}
