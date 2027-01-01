import { test } from "node:test";
import assert from "node:assert/strict";
import cases from "./cases/keys/scenarios.json" with { type: "json" };
import { check, scan } from "../src/models/policy.js";
for (let i = 1; i <= 3; i++)
  for (const name of cases)
    test("keys " + i + " " + name, async () => {
      const p = {
        org: "sunrise",
        allowed: ["cpu"],
        qualified: ["cpu"],
        ref: "SUNRISE_V1",
      };
      let reads = 0;
      const vault = async (ref) => {
        reads++;
        return name === "missing secret" ? null : "synthetic-value-" + ref;
      };
      const call = () => check(p, "cpu", vault, 300000);
      switch (name) {
        case "policy first":
          p.allowed = [];
          p.qualified = [];
          await assert.rejects(call, /prohibited/);
          break;
        case "unqualified":
          p.qualified = [];
          await assert.rejects(call, /qualify/);
          break;
        case "budget":
          await assert.rejects(check(p, "cpu", vault, 0), /budget/);
          break;
        case "revoked":
          p.ref = null;
          await assert.rejects(call, /revoked/);
          break;
        case "rotation": {
          const first = await call();
          p.ref = "SUNRISE_V2";
          assert.notEqual(first, await call());
          return;
        }
        case "foreign reference":
          p.ref = "CRESCENT_BYOK";
          await assert.rejects(call, /foreign/);
          break;
        case "bring own":
          p.org = "crescent";
          p.ref = "CRESCENT_BYOK";
          assert.equal(await call(), "synthetic-value-CRESCENT_BYOK");
          return;
        case "missing secret":
          await assert.rejects(call, /missing/);
          return;
        case "prompt leak":
        case "trace leak":
          assert.throws(() => scan({ [name]: "bad-value" }, ["bad-value"]));
          break;
        case "unknown provider":
          await assert.rejects(check(p, "other", vault, 300000));
          break;
        case "no remaining provider":
          p.allowed = [];
          await assert.rejects(call, /prohibited/);
      }
      assert.equal(reads, 0);
    });
