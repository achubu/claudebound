'use strict';
// Round 667: every world draws its own shrine, campfire, supply cache and sealed cache (no world falls back to the shared,
// city-looking pictures), and each world's relay switches and vault have a size in CITY_ITEM_PX (they were drawn at 42px).
process.env.HARNESS_ONLY = '1';
const assert = require('assert'), fs = require('fs'), path = require('path');
const { run } = require('./expansion.test.cjs');
const r = JSON.parse(run(`(() => { const o = {}; for (const w of WORLD_ORDER) { configureRegion(w); o[w] = {}; for (const t of ['shrine', 'campfire', 'cache', 'sealed']) o[w][t] = poiArt({ type: t }); } configureRegion('city');
  return JSON.stringify({ art: o, px: CITY_ITEM_PX }); })()`));
const seen = new Set();
const PREFIX = { elaris: 'solf' }; // Round 798: Solaris's objects, redrawn by Gemini, are named solf-*
for (const [w, m] of Object.entries(r.art)) for (const [t, name] of Object.entries(m)) {
  assert.strictEqual(name, (PREFIX[w] || w) + '-' + t, w + ' draws its own ' + t + ' (got ' + name + ')');
  const f = path.join(__dirname, '../assets/items/poi/' + name + '.webp'); assert(fs.existsSync(f), f);
  const b = fs.readFileSync(f); assert(b.length > 8000, name + ' is a painted picture (' + b.length + ' bytes)');
  assert(!seen.has(b.toString('base64')), name + ' is not a copy of another world\'s picture'); seen.add(b.toString('base64'));
}
for (const t of ['sunMirror', 'windVane', 'spiritLantern', 'stormRod']) assert.strictEqual(r.px[t], r.px.breaker, t + ' is the size of the city breaker');
for (const t of ['sunVault', 'galeStrongbox', 'heartHollow', 'stormStrongroom']) assert.strictEqual(r.px[t], r.px.vault, t + ' is the size of the city vault');
console.log('PASS world objects: ' + seen.size + ' pictures, one set per world; relay switches and vaults sized like the city\'s');
