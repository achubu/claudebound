'use strict';
// Round 666: every gear piece has a painted 128x128 inventory icon (Canva sheets cut with tools/cut_gear_icons.py; the helms'
// from their loot pictures), drawn with a version tag so browsers fetch new ones.
process.env.HARNESS_ONLY = '1';
const assert = require('assert'), fs = require('fs'), path = require('path');
const { run } = require('./expansion.test.cjs');
const r = JSON.parse(run(`JSON.stringify(Object.keys(GEAR).filter(k => !GEAR[k].radiant).map(k => [k, gearArtPath(k)]))`));
assert(r.length >= 18, 'all the gear pieces (' + r.length + ')');
for (const [id, p] of r) {
  assert(/\?v=/.test(p), id + ': its icon path carries a version tag');
  const file = path.join(__dirname, '..', p.split('?')[0]); assert(fs.existsSync(file), id + ': ' + file);
  const b = fs.readFileSync(file); assert.strictEqual(b.readUInt32BE(16), 128, id + ' is 128px wide'); assert.strictEqual(b.readUInt32BE(20), 128, id + ' is 128px tall');
  assert.strictEqual(b[25], 6, id + ' has transparency (RGBA)');
  assert(b.length > 9000, id + ' is a painted icon, not a flat placeholder (' + b.length + ' bytes)');
}
console.log('PASS gear icons: ' + r.length + ' painted 128x128 icons');
