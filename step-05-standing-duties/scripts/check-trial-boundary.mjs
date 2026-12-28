import assert from "node:assert/strict";
const url = "https://ambient-step-05-worker.aiagentixz.workers.dev/qualification";
assert(process.env.TRIAL_KEY);
const valid = {model:0,item:0,repeat:1};
async function check(status, body, key) {
  const response = await fetch(url, {
    method:"POST", redirect:"error", body:JSON.stringify(body),
    headers:key ? {Authorization:"Bearer "+key} : {},
  });
  assert.equal(response.status,status);
}
await check(401,valid);
await check(401,valid,"invalid");
for (const patch of [{model:4},{item:40},{repeat:4},{input:"override"},{item:-1}])
  await check(400,{...valid,...patch},process.env.TRIAL_KEY);
console.log("7 live trial boundary checks passed");
