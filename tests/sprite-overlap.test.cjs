'use strict';
// Round 631 (owner, a vending machine drawn into a parked armoured car: "can we have a rule adjusted to make sure this kind of
// object overlap doesnt occur"): no street furniture's picture (lamps, traffic lights, signs, clutter; a neighbour's that reaches
// over the seam too) comes within CITY_SPRITE_GAP of a parked car's picture, in any world on the generator; and (the owner's second
// example, a quest NPC over a sprite) every quest NPC is placed by the rule every object follows (cityFixSpot).
process.env.HARNESS_ONLY = '1';
const assert = require('assert');
const { run } = require('./expansion.test.cjs');
const seeds = (process.env.SEEDS || '77,2').split(',').map(Number);
const r = JSON.parse(run(`(() => { const out = {};
  for (const w of ['city', 'elaris', 'sky', 'wilds', 'vespera']) for (const seed of ${JSON.stringify(seeds)}) {
    newGame(); state.seed = seed; state.region = w; configureRegion(w); if (typeof genLive === 'function' && !genLive()) continue;
    cityGenEnsure(); let cars = 0, furniture = 0; const bad = [];
    genWith(genTheme(), () => { for (const key of Object.keys(rooms)) { const plan = cityGenPlan(key); if (!plan) continue;
      const cs = cityParkedCars(cityGenSeed, plan), fs = cityFurnitureNear(cityGenSeed, plan); cars += cs.length; furniture += fs.length;
      for (const c of cs) for (const f of fs) if (cityBoxesTouch(cityFurnitureBox(f), cityCarBox(c))) bad.push(key + ' ' + (f.n || f.slot) + (f.foreign ? ' (next room)' : '')); } });
    // and every quest NPC (Round 631, owner's second example): its picture clear of every sprite and object, as every object's is
    const npcs = questNpcRooms().flatMap(k => questNpcItems(k)), npcBad = npcs.filter(n => !cityItemSpotClear(n.key, n.x, n.y, n)).map(n => n.key + ' ' + n.role);
    out[w + ':' + seed] = { cars, furniture, bad: bad.slice(0, 6), n: bad.length, npcs: npcs.length, npcBad }; }
  return JSON.stringify(out); })()`));
let checked = 0;
for (const [k, o] of Object.entries(r)) { checked++; assert(o.cars > 0 && o.furniture > 0, k + ': has cars and furniture to check'); assert.strictEqual(o.n, 0, k + ': furniture drawn into a parked car: ' + o.bad.join(', '));
  assert(o.npcs === 6 && !o.npcBad.length, k + ': every quest NPC clear of every sprite: ' + o.npcBad.join(', ')); }
assert(checked >= 5, 'every generated world checked');
console.log('sprite-overlap ok', Object.entries(r).map(([k, o]) => k + ' ' + o.cars + ' cars/' + o.furniture + ' furniture').join('; '));
