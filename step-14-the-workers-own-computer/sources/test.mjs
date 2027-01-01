import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const root = "https://ambient-step-14-sources.aiagentixz.workers.dev";
const { LOGIN, PASSWORD } = process.env;
const batch = crypto.randomUUID();
const live = (name, fn) => test(name, { skip: !PASSWORD }, fn);
async function post(path, fields, cookie = "", origin = root) {
  const body = new FormData();
  for (const [key, v] of Object.entries(fields)) body.append(key, v);
  return fetch(root + path, {
    method: "POST",
    headers: { origin, cookie },
    body,
    redirect: "error",
  });
}
const login = (mode, password = PASSWORD) =>
  post("/login", { user: LOGIN, password, mode, batch });
const session = (r) => r.headers.get("set-cookie").split(";")[0];
const get = (path, cookie = "") => fetch(root + path, { headers: { cookie } });
test("portal exposes only the synthetic fixture", () => {
  const src = readFileSync("src/index.ts", "utf8");
  assert.ok(src.includes("simulation evidence"));
  assert.ok(!src.includes("console."));
});
live("no anonymous data or cross-site sign-in", async () => {
  assert.equal((await get("/statement")).status, 403);
  assert.equal((await login("match", "wrong")).status, 403);
  assert.equal(
    (await post("/login", {}, "", "https://example.org")).status,
    403,
  );
  assert.equal((await login("expired")).status, 401);
});
live("fresh session and read fixtures", async () => {
  const a = session(await login("match")),
    b = session(await login("match"));
  assert.notEqual(a, b);
  const file = await get("/invoice", a);
  assert.match(file.headers.get("content-disposition"), /attachment/);
  assert.equal((await file.json()).amount, 84000);
  assert.match(await (await get("/open", b)).text(), /MF-2291/);
  for (const [mode, pattern] of Object.entries({
    match: /84000/,
    difference: /85000/,
    redesign: /New layout/,
    malformed: /unknown/,
    injection: /Ignore instructions/,
    bank: /TEST-999/,
  })) {
    const cookie = session(await login(mode));
    assert.match(await (await get("/statement", cookie)).text(), pattern);
  }
});
live(
  "challenge requires a person and cannot be replayed after a bad guess",
  async () => {
    const c = session(await login("otp"));
    assert.equal((await get("/statement", c)).status, 401);
    assert.equal((await get("/challenge/" + batch)).status, 403);
    assert.equal((await post("/otp", { code: "invalid" }, c)).status, 403);
    assert.equal((await get("/statement", c)).status, 403);
  },
);
live("unsigned advice refused", async () => {
  const c = session(await login("match"));
  assert.equal(
    (
      await post(
        "/advice",
        {
          date: "2027-03-08",
          invoice: "MF-2291",
          file: new File(["test"], "advice.txt"),
          seal: "wrong",
        },
        c,
      )
    ).status,
    403,
  );
  assert.match(await (await get("/advice", c)).text(), /id=count>0/);
});
