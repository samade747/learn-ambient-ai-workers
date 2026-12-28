import test from "node:test";
import assert from "node:assert/strict";
import {pending} from "./trial-policy.mjs";
const slot = {model:2,item:0,repeat:1};
const blocked = {...slot,status:"failed",gatewayStatus:402};
test("billing refusals do not hide unscored cases", () => {
  assert(pending([blocked],slot));
  assert(!pending([blocked,{...slot,status:"accepted"}],slot));
  assert(pending([{...slot,status:"accepted",model:3}],slot));
});
test("unknown billing outcomes do not get automatic retries", () => {
  for (const status of ["failed","timeout","invalid","budget"])
    assert(!pending([{...slot,status}],slot));
});
