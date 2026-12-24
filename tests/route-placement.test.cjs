// Round 860: objects stand along a routed world's roads (assets/route-placement.js). Owner: "quests become available for
// objectives up ahead ... avoid backtracking ... limit his pathing options to the first quest".
process.env.HARNESS_ONLY = '1';
const assert = require('assert');
const { run } = require('./expansion.test.cjs');
const d = JSON.parse(run(`(() => { const out = {}; for (const w of ROUTE_WORLDS) { newGame(); state.region = w; configureRegion(w); ensureExplore();
  const P = ROUTES[w], o = out[w] = { corridor: {}, hub: P.hub };
  for (const k of P.corridor) o.corridor[k] = roomObjects(k).map(x => x.type + ':' + (x.src || ''));
  // reachable from the start with only the route's shortcuts open (every other lock still shut)
  const reach = new Set([regionStartRoom()]), q = [...reach];
  for (let h = 0; h < q.length; h++) for (const raw of Object.values(rooms[q[h]].exits || {})) { const t = typeof raw === 'string' ? raw : raw && raw.to; const lk = raw && typeof raw === 'object' && raw.requires && !String(raw.requires).startsWith('route:'); if (rooms[t] && !reach.has(t) && !lk) { reach.add(t); q.push(t); } }
  const R = questNpcRooms(), T = questNpcTargets(); o.hunt = R[QUEST_ORDER.indexOf('hunt')]; o.huntBand = routeBandOf(o.hunt); o.huntIdx = routeIndex(o.hunt);
  o.givers = {}; for (const kind of ['mini', 'mini2', 'boss', 'species']) { const g = R[QUEST_ORDER.indexOf(kind)], t = (T[kind] || []).slice().sort((a, b) => routeIndex(a) - routeIndex(b))[0];
    o.givers[kind] = { g, before: routeIndex(g) < routeIndex(t), reach: reach.has(g) }; }
  const sw = w === 'city' ? cityBreakerRooms() : worldRelayRooms(); o.switchBands = sw.map(k => routeBandOf(k)); o.targets = P.targets; o.switchReach = sw.every(k => reach.has(k));
  o.vault = quietItemRooms(w === 'city' ? 2 : 1).slice(-1)[0]; o.vaultAfter = routeIndex(o.vault) > Math.min(...sw.map(k => routeIndex(k)));
  o.objectsReach = Object.keys(rooms).filter(k => !reach.has(k)).every(k => roomObjects(k).every(x => ['portal'].includes(x.type)));
  if (w === 'city') o.patch = hackGuideRoom();
  const pieces = bossDoorRoomsAll(); o.pieces = Object.values(pieces).flat().every(k => reach.has(k)); }
  return JSON.stringify(out); })()`));
for (const [w, o] of Object.entries(d)) {
  const ks = Object.keys(o.corridor);
  // the corridor: the start's portal, the first Nexus Waypoint (corridor[2]), the city's Patch (corridor[1]), the hub's giver; nothing else
  for (const [i, k] of ks.entries()) for (const x of o.corridor[k]) {
    const ok = x.startsWith('portal') ? i === 0 : x.startsWith('nexus') ? i === 2 : x === 'npc:guide' ? w === 'city' && i === 1 : x === 'npc:npc' ? k === o.hub : x.startsWith('event') && k === o.hub;
    assert(ok, w + ': ' + x + ' in corridor room ' + k + ' (' + i + ')');
  }
  assert(o.hunt === o.hub || o.huntBand === o.targets[0], w + ': the first quest (hunt) is given at the hub or just past it (' + o.hunt + ')');
  for (const [kind, g] of Object.entries(o.givers)) assert(g.g && g.reach, w + ': the ' + kind + ' giver can be reached');
  assert(['mini', 'mini2', 'boss'].every(k => o.givers[k].before), w + ': the boss quests are given before their bosses on the road (' + JSON.stringify(o.givers) + ')');
  assert.deepStrictEqual(o.switchBands, o.targets, w + ': one switch on each boss road, in order');
  assert(o.switchReach, w + ': every switch this side of the gate it opens');
  assert(o.vaultAfter, w + ': the vault stands past the first switch');
  assert(o.objectsReach && o.pieces, w + ': every object reachable without passing a lock');
  if (w === 'city') assert.strictEqual(o.patch, ks[1], 'city: Patch on the corridor');
}
console.log('route placement: ' + Object.entries(d).map(([w, o]) => w + ' hunt ' + o.hunt + ', switches ' + o.switchBands.length).join('; '));
console.log('route-placement ok');
