#!/usr/bin/env node
// node scripts/lint-stick.mjs <videos-dir> [id ...]   exit 1 when a rule fails. Facts allowed on screen: <videos-dir>/<id>/facts.json
import {existsSync, readFileSync, readdirSync} from 'node:fs';
import {join} from 'node:path';
import {lintStick} from '../src/stick/lint.ts';
const [dir, ...ids] = process.argv.slice(2);
const read = (p) => JSON.parse(readFileSync(p, 'utf8'));
let fail = 0;
for (const id of ids.length ? ids : readdirSync(dir)) {
  const d = join(dir, id);
  if (!existsSync(join(d, 'video.json'))) continue;
  if (!existsSync(join(d, 'timing.json'))) { console.log(`${id}: FAIL\n  x no timing.json`); fail = 1; continue; }
  const facts = existsSync(join(d, 'facts.json')) ? read(join(d, 'facts.json')).map((f) => f.on_screen) : [];
  const {bad, warn} = lintStick(read(join(d, 'video.json')), read(join(d, 'timing.json')), facts);
  if (bad.length) fail = 1;
  console.log(`${id}: ${bad.length ? 'FAIL' : 'ok'}${bad.map((b) => '\n  x ' + b).join('')}${warn.map((b) => '\n  ! ' + b).join('')}`);
}
process.exitCode = fail;
