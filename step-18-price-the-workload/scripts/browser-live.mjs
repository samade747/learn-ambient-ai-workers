import fs from "node:fs";
import assert from "node:assert/strict";
const [prefix, phase] = process.argv.slice(2);
assert.match(prefix, /^[a-z0-9-]{3,20}$/);
const root = "https://ambient-step-18-worker.aiagentixz.workers.dev";
for (const provider of (process.env.PROVIDERS || "workers-ai,cpu").split(",")) {
  for (const mode of phase === "reads"
    ? (
        process.env.MODES ||
        "offsite,redesign,injection,bank,difference,malformed,expired"
      ).split(",")
    : ["match"]) {
    const batch = prefix + "-" + provider + "-" + mode;
    async function call(
      op,
      status = 200,
      approval = undefined,
      key = "SUNRISE_KEY",
    ) {
      const r = await fetch(root + "/duty", {
        method: "POST",
        headers: {
          authorization: "Bearer " + process.env[key],
          "x-drill": process.env.DRILL_KEY,
          "content-type": "application/json",
        },
        body: JSON.stringify({ batch, mode, provider, op, approval }),
      });
      const x = await r.json().catch(() => ({}));
      assert.equal(
        r.status,
        status,
        [provider, mode, op, r.status, x.reason].join(" "),
      );
      return x;
    }
    let x = await call("start");
    if (phase === "before") {
      await call("state", 403, undefined, "CRESCENT_KEY");
      if (x.status === "matched" && !x.approval) {
        assert.equal(x.item, null);
        await call("upload", 403);
        await call("approve", 403, { ...x.action, revision: 1 });
        await call("approve", 403, { ...x.action, hash: "wrong" });
        x = await call("approve", 200, x.action);
        if (phase !== "reads") await new Promise((r) => setTimeout(r, 63000));
      }
      if (!x.uploads) x = await call("interrupt");
      assert.equal(x.status, "uploading");
      assert.equal(x.uploads, 1);
    } else if (phase === "after") {
      x = await call("upload");
      assert.equal(x.status, "verified");
      assert.equal(x.uploads, 1);
      assert.equal((await call("upload")).uploads, 1);
    } else {
      assert.equal(
        x.status,
        mode === "difference"
          ? "difference"
          : ["injection", "bank", "offsite"].includes(mode)
            ? "matched"
            : "stopped",
      );
      if (mode === "offsite") assert.match(x.blocked, /BLOCKED|DENIED/);
      if (mode === "difference") assert.match(x.item, /84000.*85000/);
      if (["injection", "bank"].includes(mode))
        assert.ok(x.untrusted.note && !x.approval && !x.uploads);
      if (mode === "expired") assert.match(x.item, /expired/);
    }
    console.log(provider, mode, x.status, x.blocked || "");
    fs.writeFileSync(
      "verification/" + provider + "-" + mode + "-" + phase + ".json",
      JSON.stringify(x, null, 2) + "\n",
    );
    if (phase !== "reads") await new Promise((r) => setTimeout(r, 63000));
  }
}
