'use strict';
// Round 895 (owner): a material in every world, scattered one piece to a room near the room's outer edge (clear of objects), traded at the
// world's Cardsmith for booster packs.
process.env.HARNESS_ONLY = '1';
const assert = require('assert');
const { run } = require('./expansion.test.cjs');
const r = JSON.parse(run(`(() => { const o = {};
  newGame();
  for (const w of WORLD_ORDER) {
    configureRegion(w); state.region = w;
    const ks = matRooms(), x = o[w] = {};
    x.n = ks.length; x.unique = new Set(ks).size;
    x.edge = ks.map(k => { const s = matSpot(k); return Math.min(s.x, 800 - s.x, s.y, 500 - s.y); });
    x.walk = ks.every(k => { const s = matSpot(k); return walkable(k, s.x, s.y, 8); });
    x.alone = ks.filter(k => { const m = matSpot(k); return roomObjects(k).some(q => Math.hypot(q.x - m.x, q.y - m.y) <= MAT_OBJECT_GAP); }).length; x.start = ks.includes(regionStartRoom());
    x.boss = ks.filter(k => roomSpawns(k).some(s => s.boss)).length;
    x.side = ks.filter(k => Object.values(rooms[k].exits || {}).some(raw => ks.includes(typeof raw === 'string' ? raw : raw && raw.to))).length;
  }
  // picking up, regrowing, trading
  configureRegion('sky'); state.region = 'sky'; const k = matRooms()[0], s = matSpot(k); state.room = k;
  state.pos = { x: s.x, y: s.y - 22 }; checkWorldInteractions(); o.got = matCount('sky'); o.gone = matItems(k).length;
  state.worldMats.taken[matNodeId(k)] -= MAT_REGROW_MS; o.back = matItems(k).length;
  state.worldMats.have.sky = MAT_PACK_COST + 1; const packs = (state.packs || []).length;
  openCardsmith(); const html = document.getElementById('menuModal').innerHTML; o.offered = html.includes('Skyglass Prism');
  o.traded = tradeMatForPack('sky'); o.left = matCount('sky'); o.pack = (state.packs || []).slice(packs).map(p => p.world);
  o.again = tradeMatForPack('sky'); closeMenu && closeMenu();
  save(); state = null; load(); o.kept = matCount('sky');
  o.names = new Set(Object.values(WORLD_MATERIALS).map(m => m.name)).size;
  return JSON.stringify(o); })()`));
for (const w of ['city', 'elaris', 'sky', 'wilds', 'vespera', 'chronospire']) {
  const x = r[w];
  assert.strictEqual(x.n, 10, w + ': ten pieces'); assert.strictEqual(x.unique, 10, w + ': one to a room');
  assert(x.edge.every(d => d <= 75), w + ': each near the outer edge of its room: ' + x.edge); assert(x.walk, w + ': on ground you can walk');
  assert.strictEqual(x.alone, 0, w + ': well clear of any object in its room'); assert(!x.start, w + ': not in the first room'); assert.strictEqual(x.boss, 0, w + ': not in a boss room');
  assert(x.side <= 4, w + ': scattered, few side by side: ' + x.side);
}
assert.strictEqual(r.got, 1, 'walking onto a piece picks it up'); assert.strictEqual(r.gone, 0, 'then it is gone'); assert.strictEqual(r.back, 1, 'and grows back');
assert(r.offered, 'the Cardsmith offers the trade'); assert(r.traded && r.left === 1 && JSON.stringify(r.pack) === '["sky"]', 'four buy a pack of that world');
assert(!r.again, 'not without enough'); assert.strictEqual(r.kept, 1, 'saved'); assert.strictEqual(r.names, 6, 'six materials');
console.log('world-materials ok');
