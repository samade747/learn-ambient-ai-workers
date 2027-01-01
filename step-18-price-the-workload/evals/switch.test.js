import test from "node:test";
import assert from "node:assert/strict";
import routes from "./cases/switch/routes.json" with { type: "json" };
import { advance } from "../src/switch.js";
import { check } from "../src/models/policy.js";
for (let i = 1; i <= 3; i++)
  for (const [a, b] of routes)
    for (const ban of [false, true]) {
      test("switch " + [i, a, b, ban].join(" "), async () => {
        const sent = [];
        const port = async (req) => {
          await check(
            {
              org: "sunrise",
              allowed:
                ban && req.provider === b && sent.length ? [] : [req.provider],
              qualified: [req.provider],
              ref: "SUNRISE_V1",
            },
            req.provider,
            () => "fixture",
            300000,
          );
          sent.push(req);
          return { valid: true, nanoUSD: 1, provider: req.provider };
        };
        const start = await advance(null, a, port, "trial");
        assert.equal(start.status, "paused");
        assert.deepEqual(Object.keys(start.checkpoint).sort(), [
          "options",
          "revision",
          "sources",
        ]);
        const end = await advance(
          JSON.parse(JSON.stringify(start)),
          b,
          port,
          "trial",
        );
        assert.equal(end.status, ban ? "stopped" : "complete");
        assert.equal(sent.length, ban ? 1 : 2);
        if (ban) {
          assert.equal(end.notices.length, 1);
          return;
        }
        assert.equal(end.summary.balance, 41000);
        assert.equal(end.summary.alerts, 2);
        assert.equal(end.summary.receipts, 2);
        assert.equal(end.summary.tasks, 1);
        assert.ok(
          !/Draft:|role|conversation|early payment/i.test(sent[1].data),
        );
        assert.equal((await advance(end, b, port, "trial")).status, "complete");
        assert.equal(sent.length, 2);
      });
    }
