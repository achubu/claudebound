'use strict';
// Round 642 (owner: "i like the doors we have there but they don't quite fit into the doorway/path to the next room"): each
// Chronospire gate is sized to its road (the arch's opening is the 100px door stub), centred on it and stood in the doorway.
const assert = require('assert');
process.env.HARNESS_ONLY = '1';
const { run } = require('./expansion.test.cjs');
const r = JSON.parse(run(`(() => { const out = [];
  for (const seed of [3, 77]) { newGame(); state.seed = seed; state.region = 'chronospire'; configureRegion('chronospire');
    for (const k of Object.keys(rooms)) for (const [d, v] of Object.entries(rooms[k].exits || {})) {
      if (!v || typeof v !== 'object' || !/^chrono:/.test(v.requires || '')) continue;
      const g = chronoGateBox(k, d), mid = (chronoDoorCell(chronoSeed(), k, d) * 2 + 2) * 25, p = chronoPlan(k);
      const road = (x, y) => !!p.floor[Math.floor(y / 25) * 32 + Math.floor(x / 25)];
      out.push({ seed, k, d, g, mid, open: g.w * CHRONO_GATE_OPEN, onRoad: d === 'n' || d === 's' ? road(mid - 45, d === 's' ? 490 : 10) && road(mid + 45, d === 's' ? 490 : 10) : road(d === 'w' ? 10 : 790, mid - 45) && road(d === 'w' ? 10 : 790, mid + 45) });
    } }
  return JSON.stringify(out); })()`));
assert(r.length >= 8 && new Set(r.map(x => x.d)).size >= 3, 'locked doors on several sides across two seeds: ' + r.map(x => x.d).join(''));
for (const x of r) {
  const tag = x.seed + ' ' + x.k + ' ' + x.d;
  assert(x.onRoad, 'the door stub is 100px of road centred where the gate goes: ' + tag);
  assert(Math.abs(x.open - 100) < 2, 'the arch opening is the road width: ' + tag + ' ' + x.open);
  assert(Math.abs(x.g.h / x.g.w - 256 / 228) < 0.02, 'never stretched: ' + tag);
  if (x.d === 'n' || x.d === 's') assert(Math.abs(x.g.x + x.g.w / 2 - x.mid) < 1, 'centred on the road: ' + tag);
  if (x.d === 's') assert(x.g.y + x.g.h === 500, 'a south gate stands on the room edge: ' + tag);
  if (x.d === 'n') assert(x.g.y + x.g.h > 90 && x.g.y + x.g.h < 125, 'a north gate stands at the mouth of its stub: ' + tag);
  if (x.d === 'e' || x.d === 'w') assert(x.g.x >= 0 && x.g.x + x.g.w <= 800 && Math.abs(x.g.y + x.g.h - (x.mid + 56)) < 1, "a side gate stands inside the edge on the road's lower kerb: " + tag);
}
console.log('chrono-gates ok (' + r.length + ' gates)');
