'use strict';
// Round 660 (owner: "your solaris edges are no good, why aren't they working like other worlds?"): Solaris's rivers are laid
// after the roads, as Elaris's lakes and Vespera's inlets are (Round 552): every road over a river is a straight crossing a
// bridge can carry (the road's whole width, going on past the water at both ends, no junction or bend on the water, no road
// grazing it), and the water is one joined river (no string of pools).
process.env.HARNESS_ONLY = '1';
const assert = require('assert');
const { run } = require('./expansion.test.cjs');
const seeds = [1, 9, 21, 77];
const r = JSON.parse(run(`(() => { newGame(); const out = {};
  for (const sd of ${JSON.stringify(seeds)}) { const T = GEN_THEMES.solaris; T.riverCache = null; const set = T.rivers(String(sd));
    // the water's 50px cells, 4-connected: count the pieces inside the map
    const keys = Object.keys(SOLARIS_LAYOUT); let mx = 0, my = 0; for (const k of keys) { const [x, y] = k.split(',').map(Number); mx = Math.max(mx, x); my = Math.max(my, y); }
    const NX = (mx + 1) * CG_COLS, NY = (my + 1) * CG_ROWS, cells = [...set].map(c => c.split(',').map(Number)).filter(([x, y]) => x >= 0 && y >= 0 && x < NX && y < NY);
    const left = new Set(cells.map(c => c.join(','))); let pieces = 0;
    while (left.size) { pieces++; const q = [left.values().next().value]; left.delete(q[0]); while (q.length) { const [x, y] = q.pop().split(',').map(Number); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (x + a) + ',' + (y + b); if (left.has(k)) { left.delete(k); q.push(k); } } } }
    out[sd] = { bad: T.riverCache.bad, cells: cells.length, pieces }; }
  return JSON.stringify(out); })()`));
for (const sd of seeds) {
  const o = r[sd];
  assert.strictEqual(o.bad, 0, `seed ${sd}: ${o.bad} road crossing(s) over a river no bridge can carry`);
  assert.ok(o.cells > 100, `seed ${sd}: the rivers are there (${o.cells} cells)`);
  assert.strictEqual(o.pieces, 1, `seed ${sd}: the rivers are one joined water (${o.pieces} pieces)`);
}
console.log('PASS: Solaris rivers, seeds ' + seeds.join(', ') + ': every crossing bridgeable, one joined river (' + seeds.map(s => r[s].cells).join('/') + ' cells).');
