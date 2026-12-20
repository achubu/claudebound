'use strict';
// Round 815 (owner: "I'm seeing buildings repeat in a single room, that should never happen"): in every world on the generator, no
// building, ruin or park picture stands twice in one room (a lot counts in every room it reaches into), on a few seeds.
process.env.HARNESS_ONLY = '1';
const assert = require('assert'), { run } = require('./expansion.test.cjs');
const regions = JSON.parse(run(`JSON.stringify(Object.keys(GEN_REGIONS).filter(r => genLive(r)))`));
for (const region of regions) for (const seed of (process.env.SEEDS || '77,9').split(',')) {
  const theme = region; const r = JSON.parse(run(`newGame(); state.region = ${JSON.stringify(region)}; configureRegion(${JSON.stringify(region)}); genWith(GEN_REGIONS[${JSON.stringify(region)}].theme, () => { const wl = genWorld(${JSON.stringify(seed)}), rooms = {}, dup = [], n = { pics: 0 };
    for (const l of wl.lotsPx) { if (!l.sprite) continue; n.pics++;
      for (let x = Math.floor(l.r[0] / 800); x <= Math.floor((l.r[2] - 1) / 800); x++) for (let y = Math.floor(l.r[1] / 500); y <= Math.floor((l.r[3] - 1) / 500); y++) {
        const s = rooms[x + ',' + y] = rooms[x + ',' + y] || new Set(); if (s.has(l.sprite.n)) dup.push(x + ',' + y + ' ' + l.sprite.n); s.add(l.sprite.n); } }
    return JSON.stringify({ dup, pics: n.pics }); })`));
  assert.deepStrictEqual(r.dup, [], theme + ' seed ' + seed + ': a picture twice in one room');
  console.log('PASS: ' + theme + ' seed ' + seed + ': ' + r.pics + ' pictures, none twice in a room.');
}
