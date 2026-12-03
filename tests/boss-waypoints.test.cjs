'use strict';
// Round 640 (owner: "lets add a 3rd waypoint, try to add waypoints within a few rooms of a boss"): every world has a third
// Nexus Waypoint one to three rooms (two where it can) from its final boss, alone in its room, and it can be discovered and
// travelled to.
process.env.HARNESS_ONLY = '1';
const assert = require('assert');
const { run } = require('./expansion.test.cjs');
const r = JSON.parse(run(`(() => { const out = { worlds: {} };
for (const seed of [3, 77, 4041]) {
  newGame(); state.seed = seed;
  for (const w of WORLD_ORDER) {
    state.region = w; configureRegion(w); for (const k in poiCache) delete poiCache[k];
    const key = lateWaypointRoom(w), boss = finalBossRoom(w), nx = NEXUS_POINTS[w];
    const dist = { [boss]: 0 }, q = [boss];
    while (q.length) { const k = q.shift(); for (const v of Object.values(rooms[k].exits)) { const t = typeof v === 'string' ? v : v.to; if (rooms[t] && !(t in dist)) { dist[t] = dist[k] + 1; q.push(t); } } }
    const merchants = []; for (let m = 0; m < 12; m++) { state.poi.merchantMoves = m; const s = merchantRoom(); if (s) merchants.push(s.key); } state.poi.merchantMoves = 0;
    const objs = typeof cityNightsItems === 'function' ? cityNightsItems(key).length : 0, relays = typeof worldRelayItems === 'function' ? worldRelayItems(key).length : 0, npcs = typeof questNpcItems === 'function' ? questNpcItems(key).length : 0;
    const e = rooms[key] && rooms[key].enemy && enemies[rooms[key].enemy[0]];
    out.worlds[w + ':' + seed] = { key, boss, dist: dist[key], here: poiAt(key) && poiAt(key).type, pois: Object.entries(worldPOIs()).filter(([k]) => k === key).map(([, p]) => p.type),
      others: [nx.start, nx.mid].includes(key), boss2: !!(e && e.boss), chest: !!chestFor(key), relic: !!rooms[key].relic, smith: typeof cardsmithRoom === 'function' && cardsmithRoom() === key,
      merchant: merchants.includes(key), spawns: roomSpawns(key).length, objs, relays, npcs, keys: nexusKeys(w).length };
  }
}
newGame(); state.region = 'city'; configureRegion('city'); ensureExplore(); const late = lateWaypointRoom('city'); state.room = late; const found = discoverNexus();
state.room = regionStartRoom(); nexusTravel('city', late); out.travel = { found, room: state.room, late, listed: nexusList().some(n => n.key === late && n.which === 'late') };
// another world's late waypoint stays in the list after switching worlds
state.region = 'elaris'; configureRegion('elaris'); out.listedAway = nexusList().some(n => n.region === 'city' && n.key === late);
return JSON.stringify(out); })()`));
for (const [w, x] of Object.entries(r.worlds)) {
  assert(x.key && x.dist >= 1 && x.dist <= 3, w + ': the third waypoint is ' + x.dist + ' rooms from the final boss (' + x.key + ' / ' + x.boss + ')');
  assert(x.here === 'nexus' && JSON.stringify(x.pois) === '["nexus"]', w + ': it stands in its room (' + JSON.stringify(x) + ')');
  assert(!x.others && !x.boss2 && !x.chest && !x.relic && !x.smith && !x.merchant && !x.objs && !x.relays && !x.npcs && x.spawns === 0, w + ': nothing else is in its room ' + JSON.stringify(x));
  assert.strictEqual(x.keys, 3, w + ': three waypoints');
}
const twos = Object.values(r.worlds).filter(x => x.dist === 2).length;
assert(twos >= Object.keys(r.worlds).length * 0.7, 'most stand two rooms from the boss (' + twos + ')');
assert(r.travel.found && r.travel.room === r.travel.late && r.travel.listed && r.listedAway, 'it is discovered, listed and travelled to ' + JSON.stringify(r.travel) + ' ' + r.listedAway);
console.log('boss-waypoints ok');
