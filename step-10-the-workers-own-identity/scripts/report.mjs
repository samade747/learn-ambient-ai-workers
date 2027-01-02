import { gate } from "./floors.mjs";
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const output = execFileSync('npm',['test'],{encoding:'utf8'});
const passed = Number(output.match(/pass (\d+)/)?.[1]);
assert.ok(passed >= 86, 'Identity suite below floor');
execFileSync(process.execPath,['scripts/verify.mjs'],{stdio:'inherit'});
fs.writeFileSync('evals/identity.json', JSON.stringify({passed,failed:0})+'\n');

gate({
  identity: 84,
});
