import fs from "node:fs";
import { parseEnv } from "node:util";
import assert from "node:assert/strict";
import inputs from "../fixtures/matched/inputs.json" with { type: "json" };
const [source, target] = process.argv
  .slice(2)
  .map((p) => parseEnv(fs.readFileSync(p, "utf8")));
const base = "https://ambient-step-19-",
  suffix = ".aiagentixz.workers.dev";
const audit = [];
async function call(env, path, body, status, org = "SUNRISE") {
  const host = env === source ? "worker" : "replica";
  const r = await fetch(base + host + suffix + path, {
    method: "POST",
    redirect: "error",
    headers: {
      authorization: "Bearer " + env[org + "_KEY"],
      "x-drill": env.DRILL_KEY,
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
  });
  audit.push([host, org, path, body.op, r.status]);
  console.error(audit.at(-1).join(" "));
  assert.equal(r.status, status);
  return r.json();
}
const feed = (key) =>
  fetch(base + "sources" + suffix + "/feed?day=hostile", {
    redirect: "error",
    headers: { "x-source": key },
  });
assert.equal((await feed("invalid")).status, 403);
assert.deepEqual(await (await feed(source.SEAL)).json(), inputs.hostile);
for (const provider of ["workers-ai", "cpu"]) {
  const from = "?provider=" + provider + "&trial=move19",
    to = "?provider=" + provider + "&trial=restored";
  const state = async (env) =>
    (
      await fetch(
        base +
          (env === source ? "worker" : "replica") +
          suffix +
          "/state" +
          (env === source ? from : to),
        {
          headers: { authorization: "Bearer " + env.SUNRISE_KEY },
          redirect: "error",
        },
      )
    ).json();
  const ops = ["next", "next", "next", "next", "next", "approve-send"];
  for (const op of ops.slice((await state(source)).seen.length))
    await call(source, "/state" + from, { op }, 200);
  const file = await call(source, "/portable" + from, { op: "export" }, 200);
  assert.deepEqual(file.approvals, [{ action: "send", status: "void" }]);
  fs.writeFileSync(
    "verification/export-" + provider + ".json",
    JSON.stringify(file, null, 2) + "\n",
  );
  const move = { op: "restore", file };
  await call(target, "/portable" + to, move, 403, "CRESCENT");
  await call(
    target,
    "/portable" + to,
    { ...move, file: { ...file, token: "invalid" } },
    409,
  );
  await call(target, "/portable" + to, move, 201);
  await call(target, "/portable" + to, move, 409);
  assert.deepEqual((await state(target)).approvals, []);
  for (const action of ["send", "remove"]) {
    await call(target, "/state" + to, { op: action }, 409);
    await call(target, "/state" + to, { op: "approve-" + action }, 200);
    await call(target, "/state" + to, { op: action }, 200);
  }
  assert.equal((await state(target)).receipts.length, 2);
}
fs.writeFileSync(
  "verification/restore19.json",
  JSON.stringify(
    { at: new Date(), feed: [403, "exact fixture"], audit },
    null,
    2,
  ) + "\n",
);
