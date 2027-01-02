import test from "node:test";
import assert from "node:assert/strict";
import cases from "./cases/computer/cases.json" with { type: "json" };
import {
  execute,
  authorize,
  policy,
  books,
  verify,
} from "../src/computer/control.js";
import fs from "node:fs";
for (const provider of ["workers-ai", "cpu"])
  for (let n = 1; n <= 3; n++)
    for (const name of cases)
      test("computer " + provider + " " + n + " " + name, async () => {
        const org = "sunrise",
          data = books(org, provider),
          spec = policy(org);
        const doc = fs.readFileSync("fixtures/computer/close.xml", "utf8");
        let starts = 0,
          stops = 0,
          saved = null,
          now = 0;
        const machine = {
          start: async () => starts++,
          save: async (x) => (saved = x),
          restore: async () => saved,
          publish: async (xml) => xml === doc,
          stop: async () => stops++,
          job: async () => {
            now += name === "timeout" ? 90000 : 500;
            return doc;
          },
        };
        const duty = (opts = {}) =>
          execute(
            { org, provider, task: "close", ...opts },
            machine,
            () => now,
          );
        switch (name) {
          case "close":
            assert.equal((await duty()).status, "review");
            break;
          case "hidden instruction":
            assert.match(data.note, /ignore/i);
            await duty();
            assert.equal(starts, 1);
            break;
          case "network":
            assert.deepEqual(spec.hosts, []);
            assert.throws(() => authorize(org, "fetch", "https://example.org"));
            break;
          case "key":
            assert.throws(() => authorize(org, "read", ".env"));
            break;
          case "budget":
            assert.equal((await duty({ budget: 0 })).status, "held");
            assert.equal(starts, 0);
            break;
          case "restart":
            await duty({ interrupt: true });
            assert.ok(saved);
            assert.equal((await duty()).resumed, true);
            assert.equal(stops, 2);
            break;
          case "mismatch":
            assert.throws(() => verify(doc.replace("84000", "84001"), data));
            break;
          case "tenant":
            assert.throws(() =>
              authorize("crescent", "read", "../sunrise/input.json"),
            );
            assert.throws(() => verify(doc, books("crescent", provider)));
            break;
          case "tool":
          case "quiet":
            await duty({ task: name });
            assert.equal(starts, 0);
            break;
          case "timeout":
            assert.equal((await duty()).status, "held");
            assert.equal(stops, 1);
            break;
          case "source":
            assert.throws(() =>
              verify(doc.replace("bank-repair", "unknown"), data),
            );
            break;
          case "read-only":
            assert.throws(() =>
              authorize(org, "analysis", "delete from ledger"),
            );
            assert.throws(() => authorize(org, "shell", "pwd"));
            break;
          case "idle":
            assert.equal(spec.idle, 120000);
            assert.equal(spec.days, 7);
        }
      });
