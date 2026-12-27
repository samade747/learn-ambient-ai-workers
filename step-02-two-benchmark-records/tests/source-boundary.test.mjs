import {test} from "node:test";
import assert from "node:assert/strict";
import {answer} from "../src/answer.mjs";
import {rows} from "../fixtures/replay.mjs";

const opening = rows.sunrise.find(row => row.id === "bank-open");
for (const [label, patch] of Object.entries({
  private: {private:true},
  future: {at:"2027-03-03T08:30:00+05:00"},
  unrelated: {id:"cs-bank"},
  wrongCurrency: {amounts:{balance:{currency:"AED",value:210000}}}
})) {
  test("reject " + label + " evidence from a faulty source", async () => {
    await assert.rejects(answer({
      tenant:"sunrise",
      question:"What is my opening balance?",
      at:"2027-03-03T07:30:00+05:00",
      read:async () => [{...opening,...patch}]
    }), /Missing or invalid source|Unsupported amount/);
  });
}
