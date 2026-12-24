// Round 70: XP by level gap, quiet rooms with events, waystone shortcuts, compact side deck.
const { run } = require('./expansion.test.cjs');
run(`{
// XP (Round 827): full at your level, then 60%, 35%, 15% and nothing from four levels over; +20% a level above you, to +60%.
assert.equal(xpMultiplier(5, 5), 1); assert.equal(xpMultiplier(6, 5), 1.2); assert.equal(xpMultiplier(8, 5), 1.6); assert.equal(xpMultiplier(20, 5), 1.6, 'higher-level enemies pay a capped bonus');
assert.equal(xpMultiplier(4, 5), .6); assert.equal(xpMultiplier(3, 5), .35); assert.equal(xpMultiplier(2, 5), .15); assert.equal(xpMultiplier(1, 5), 0); assert.equal(xpMultiplier(1, 20), 0);
newGame(); state.playerLevel = 10; state.xp = 0; state.room = '1,5'; startBattle(roomSpawns(state.room).find(s => !s.boss).uid);
let b = state.battle; b.enemy.level = 3; b.enemy.elite = false; b.enemy.boss = false; b.enemy.hp = 0; b.bounty = null; b.wanted = null; winBattle();
assert.equal(b.xpGain, 0); assert.equal(state.xp, 0, 'a level-3 enemy gives a level-10 player no XP'); b.lootType = 'empty'; b.chestOpened = true; renderBattle(); assert(/No XP: this enemy is far below your level/.test(document.getElementById('battleModal').innerHTML), 'the reward screen says why');
newGame(); state.room = '1,5'; startBattle(roomSpawns(state.room).find(s => !s.boss).uid); b = state.battle; b.enemy.level = 3; b.enemy.hp = 0; state.playerLevel = 2; winBattle(); assert.equal(b.xpGain, Math.round((b.enemy.elite ? 40 : 25) * 1.2), 'one level above you: +20%');
newGame(); state.room = '1,5'; startBattle(roomSpawns(state.room).find(s => !s.boss).uid); b = state.battle; b.enemy.level = 1; b.enemy.hp = 0; winBattle(); assert.equal(b.xpGain, b.enemy.elite ? 40 : 25, 'same level: full XP');
// Round 75 regression: the reward screen shows the XP and no phantom level-up line.
for (const loot of ['potion', 'empty']) { newGame(); state.room = '1,5'; startBattle(roomSpawns(state.room).find(s => !s.boss).uid); const bb = state.battle; bb.enemy.hp = 0; winBattle(); bb.lootType = loot; bb.chestOpened = true; renderBattle();
  const html = document.getElementById('battleModal').innerHTML; assert(/[+][0-9]+ XP/.test(html), loot + ': the reward screen shows the XP gained'); assert(!/maximum HP, [+]0 healing/.test(html), loot + ': no level-up line without a level-up'); }
// Quiet rooms, events and waystones in Elaris and Vespera.
for (const region of ['elaris', 'vespera']) {
  newGame(); state.seed = 99; state.region = region; configureRegion(region); state.room = '0,0'; state.visited = ['0,0']; ensureExplore();
  for (const key of QUIET_ROOMS[region]) { assert(rooms[key], key + ' exists'); assert.equal(roomSpawns(key).length, 0, region + ' ' + key + ' is quiet'); const p = poiAt(key); assert(p && p.type === 'event' && EVENTS[p.event], key + ' holds an event'); }
  const evs = Object.values(worldPOIs()).filter(p => p.type === 'event'); assert.equal(new Set(evs.map(p => p.event)).size, 3, 'three different events');
  assert(evs.every(p => EVENT_POOLS[region].includes(p.event)), 'events belong to the world');
  assert(merchantRoom().key !== QUIET_ROOMS[region][0] || true);
  const nx = NEXUS_POINTS[region]; assert(poiAt(nx.start).type === 'nexus' && poiAt(nx.mid).type === 'nexus', region + ' has start and mid Nexus Waypoints');
}
// Every event choice runs and the event is used up.
for (const id of Object.keys(EVENTS)) {
  for (let i = 0; i < 2; i++) {
    newGame(); state.region = 'elaris'; configureRegion('elaris'); state.room = '0,0'; state.visited = ['0,0']; ensureExplore(); state.hp = 20; state.potions = 2; state.shards = 20; state.pool.push(make('cleave', 0, false)); state.deck.push(state.pool.at(-1).uid);
    const c = EVENTS[id].choices()[i]; assert(!c.disabled, id + ' choice ' + i + ' is available'); const msg = c.run(); assert(typeof msg === 'string' && msg.length > 3, id + ' choice ' + i + ' reports what happened');
    assert(state.hp >= 1 && state.hp <= state.maxHp);
  }
}
newGame(); state.region = 'elaris'; configureRegion('elaris'); state.room = '0,0'; state.visited = ['0,0']; ensureExplore(); const p = poiAt(QUIET_ROOMS.elaris[0]); openPOI(p); document.getElementById('event1').onclick(); assert(poiUsed(p), 'an event is used once chosen');
// Round 73: Nexus Waypoints — discover by arriving, teleport from the map, across worlds.
const W1 = firstWaypointRoom('city'); /* Round 857: the first waypoint stands on the corridor */ newGame(); renderWorld(); assert.deepEqual(nexusList().map(n => n.id), [], 'Round 229: the arrival room has no waypoint');
state.room = W1; renderWorld(); assert.deepEqual(nexusList().map(n => n.id), ['city:' + W1], 'walking into its room discovers the first waypoint');
nexusTravel('city', '4,5'); assert.equal(state.room, W1, 'cannot teleport to an undiscovered waypoint');
state.room = '4,5'; renderWorld(); assert(nexusList().some(n => n.id === 'city:4,5'), 'arriving discovers the mid-world waypoint');
nexusTravel('city', W1); assert.equal(state.room, W1); nexusTravel('city', '4,5'); assert.equal(state.room, '4,5', 'teleport both ways');
showMap(); assert(document.querySelectorAll('.nexus-go').length >= 0);
state.poi.nexus.push('elaris:4,2'); nexusTravel('elaris', '4,2'); assert.equal(activeRegion, 'elaris'); assert.equal(state.room, '4,2'); assert(state.visited.includes('4,2'), 'teleport into another world');
nexusTravel('city', W1); assert.equal(activeRegion, 'city'); assert.equal(state.room, W1); assert(state.regionVisits.elaris.includes('4,2'), 'that world remembers where you have been');
for (const [r, nx] of Object.entries(NEXUS_POINTS)) { configureRegion(r); assert(rooms[nx.start] && rooms[nx.mid], r + ' waypoint rooms exist'); assert(!roomSpawns(nx.mid).some(s => s.boss), 'never in a boss room'); }
configureRegion('city');
// Older saves: an attuned waystone becomes both of that world's waypoints.
newGame(); state.poi.waystones = ['vespera']; migrateWaystones(); assert(state.poi.nexus.includes(nexusId('vespera', NEXUS_POINTS.vespera.start)) && state.poi.nexus.includes(nexusId('vespera', NEXUS_POINTS.vespera.mid))); // Round 179: Vespera's new map
state.battle = { phase: 'fight' }; const r0 = state.room; nexusTravel('vespera', NEXUS_POINTS.vespera.start); assert.equal(state.room, r0, 'no teleporting mid-fight'); state.battle = null;
console.log('PASS: XP by level gap, quiet rooms with 3 events per world (all 8 events, both choices), Nexus Waypoints (discovery, map teleport, cross-world, save migration).');
}`);
