// Round 850: rooms load ahead of time (assets/room-preload.js): a world's pictures are fetched before its first room
// needs them, and the rooms next to the hero are painted ahead into the painter's cache.
process.env.HARNESS_ONLY = '1';
const assert = require('assert'), fs = require('fs');
const { run } = require('./expansion.test.cjs');
// the painter waits for exactly the pictures the prefetch asks for
const src = fs.readFileSync(__dirname + '/../assets/chrono-gen.js', 'utf8');
assert(/const names = chronoPaintNames\(plan, props\)/.test(src), 'paintChronoRoom takes its picture list from chronoPaintNames');
assert(/chronoPainted\.delete\(paintKey\); chronoPainted\.set\(paintKey, done\)/.test(src), 'the paint cache keeps the room used last');
const r = JSON.parse(run(`(() => {
  const out = { names: {}, order: genPrefetchOrder('city'), orderLast: genPrefetchOrder(WORLD_ORDER[WORLD_ORDER.length - 1]) };
  for (const id of Object.keys(GEN_REGIONS)) genWith(GEN_REGIONS[id].theme, () => { out.names[id] = chronoPaintNames(null, null).length; });
  out.noState = (() => { const s = state; state = null; const v = paintRoomAhead(); state = s; return v; })();
  newGame(); out.prefetch = genPrefetchWorld('city', true); // (the harness's pictures never load)
  out.step = genPrefetchStep('city');
  return JSON.stringify(out);
})()`));
for (const [id, n] of Object.entries(r.names)) assert(n > 50, id + ': a generated world is painted with its whole picture set (' + n + ')');
assert.deepStrictEqual(r.order.slice(0, 2), ['city', 'elaris'], 'the world you are in first, then the next');
assert.strictEqual(r.orderLast.length, 2, 'the last world fetches itself and the one before');
assert.strictEqual(r.noState, false, 'nothing is painted ahead without a journey');
assert.strictEqual(r.prefetch, false, 'not ready while pictures are still coming');
assert.strictEqual(r.step, 'city', 'the world you are in is fetched first');
console.log('room-ahead: ok');
