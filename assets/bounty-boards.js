'use strict';
// =====================================================================
// Round 894 (owner: "i dont like how the bounty board has multiple contracts, please only one per bounty board and have the
// board be near the target, there should be bounties in each world"). Every world has three Wanted rogues (WANTED in
// city-nights.js), and each rogue has a Wanted Board of its own holding only its contract. A board stands in the free room
// nearest its rogue's room (bountyPlan): next door first, then the rogue's own room, then further out, over doors that need no
// key, in a room that holds no other object and has a spot that fits (roomFits). Loads after room-objects.js, whose list it joins.
// =====================================================================
if (typeof WORLD_POI_ART === 'object') for (const w of Object.keys(WANTED)) { WORLD_POI_ART[w] = WORLD_POI_ART[w] || {}; WORLD_POI_ART[w].wantedBoard = WORLD_POI_ART[w].wantedBoard || 'city-wanted-board'; } // (the city's board stands in until each world has its own picture)
let bountyPicking = false; // (while choosing rooms, roomObjects leaves the boards out)
const bountyFreeCache = {};
function bountyFree(k) { // a room a board may stand in (memoised per world and seed; the boards themselves left out)
  const ck = activeRegion + ':' + state.seed + ':' + k; if (ck in bountyFreeCache) return bountyFreeCache[ck];
  bountyPicking = true;
  try {
    return bountyFreeCache[ck] = !!rooms[k] && !isStartRoom(k) && !(typeof routeReserved === 'function' && routeReserved(k))
      && !roomSpawns(k).some(s => s.boss) && !(rooms[k].enemy && enemies[rooms[k].enemy[0]] && enemies[rooms[k].enemy[0]].boss)
      && (typeof roomObjects !== 'function' || !roomObjects(k).length) && (typeof roomFits !== 'function' || roomFits(k, 'wantedBoard'));
  } finally { bountyPicking = false; }
}
// rooms by how far they are from `from` (doors without a key first; past a locked door only when nothing else is left)
function bountyDistances(from, locked) {
  const d = { [from]: 0 }, q = [from];
  for (let h = 0; h < q.length; h++) for (const raw of Object.values(rooms[q[h]] && rooms[q[h]].exits || {})) {
    if (!locked && raw && typeof raw === 'object' && raw.requires) continue;
    const t = typeof raw === 'string' ? raw : raw && raw.to; if (rooms[t] && !(t in d)) { d[t] = d[q[h]] + 1; q.push(t); }
  }
  return d;
}
const bountyRank = (d, k) => d[k] === 1 ? 0 : d[k] === 0 ? 1 : d[k]; // next door, then the rogue's own room, then further
function bountyNearestFree(target, used) {
  for (const locked of [false, true]) {
    const d = bountyDistances(target, locked), pick = Object.keys(d).filter(k => !used.has(k) && bountyFree(k)).sort((a, b) => bountyRank(d, a) - bountyRank(d, b) || (a < b ? -1 : 1))[0];
    if (pick) return { room: pick, rank: bountyRank(d, pick) };
  }
  return null;
}
// Round 894: each rogue's room and its board's are chosen together: in each third of the world (near, middle, far), the patrol room
// whose nearest free room is closest (ties by the journey's seed), so a board always stands right by its rogue.
const bountyPlanCache = {};
function bountyPlan(world = activeRegion) {
  if (world !== activeRegion || !state || !rooms || !WANTED[world]) return { rogues: [], boards: [] };
  const ck = world + ':' + state.seed; if (bountyPlanCache[ck]) return bountyPlanCache[ck];
  const rand = seeded(hashSeed(state.seed + 'bounty:' + world)), rogues = [], boards = [], used = new Set();
  const keys = Object.keys(rooms).filter(k => !isStartRoom(k) && rooms[k] && !(rooms[k].enemy && enemies[rooms[k].enemy[0]] && enemies[rooms[k].enemy[0]].boss) && roomSpawnsBeforeNights(k).some(s => !s.boss) && !roomSpawnsBeforeNights(k).some(s => s.boss));
  for (const [lo, hi] of [[0, .4], [.4, .7], [.7, 1.01]]) {
    let best = null;
    // (a crowded band widens downward a step at a time until some rogue there has a free room next door or in its own room)
    for (let wide = 0; wide <= .3 && !(best && best.n.rank <= 1); wide += .1) {
      const band = seededShuffle(keys.filter(k => cnFrac(k) >= lo - wide && cnFrac(k) < hi && !rogues.includes(k)).sort(), rand);
      for (const k of band) { const n = bountyNearestFree(k, used); if (n && (!best || n.rank < best.n.rank)) best = { k, n }; if (best && best.n.rank === 0) break; }
    }
    if (!best) continue;
    rogues.push(best.k); boards.push(best.n.room); used.add(best.n.room);
  }
  return bountyPlanCache[ck] = { rogues, boards };
}
wantedRooms = function (world = activeRegion) { return bountyPlan(world).rogues; };
function bountyBoardRooms(world = activeRegion) { return bountyPlan(world).boards; }
function bountyBoardItems(key = state && state.room) {
  if (!state || !rooms[key] || bountyPicking) return [];
  const i = bountyBoardRooms().indexOf(key); if (i < 0 || !wantedList()[i]) return [];
  const s = cnSpot(key, activeRegion + ':board:' + i, []);
  let it = { key, type: 'wantedBoard', id: activeRegion + ':wantedBoard:' + i, world: activeRegion, index: i, x: s.x, y: s.y };
  if (typeof cityFixSpot === 'function') it = cityFixSpot(key, it) || it;
  if (typeof withSpotFix === 'function' && activeRegion === 'city' && !(typeof genLive === 'function' && genLive())) it = withSpotFix(key, it) || it;
  return [it];
}
// --- one list of objects, the map, pads ---
if (typeof roomObjects === 'function') {
  const roomObjectsBeforeBounty = roomObjects;
  roomObjects = function (key) { const out = roomObjectsBeforeBounty.apply(this, arguments); if (!bountyPicking) for (const it of bountyBoardItems(key)) out.push({ key, type: 'wantedBoard', x: it.x, y: it.y, src: 'bounty' }); return out; };
}
if (typeof mapRoomObjects === 'function') {
  const mapRoomObjectsBeforeBounty = mapRoomObjects;
  mapRoomObjects = function (key) {
    const out = mapRoomObjectsBeforeBounty.apply(this, arguments), art = typeof poiArt === 'function' ? poiArt({ type: 'wantedBoard' }) : null;
    for (const it of bountyBoardItems(key)) { const w = wantedList()[it.index]; out.push({ x: it.x, y: it.y, src: art ? 'assets/items/poi/' + art + '.webp' : null, used: !!(w && cityNightsPeek().caught.includes(w.id)), glyph: '📋' }); }
    return out;
  };
}
if (typeof itemPadsFor === 'function') {
  const itemPadsForBeforeBounty = itemPadsFor;
  itemPadsFor = function (key) {
    const pads = itemPadsForBeforeBounty.apply(this, arguments);
    if (!pads.bounty) { for (const it of bountyBoardItems(key)) pads.push({ x: it.x, y: it.y, r: 40 + ITEM_PAD_EXTRA }); Object.defineProperty(pads, 'bounty', { value: true }); }
    return pads;
  };
}
// --- drawing and opening ---
const renderWorldBeforeBounty = renderWorld;
renderWorld = function () {
  const out = renderWorldBeforeBounty.apply(this, arguments);
  if (!state || state.battle || typeof document === 'undefined' || !document.querySelectorAll) return out;
  const world = $('world'); if (world && world.append) for (const it of bountyBoardItems()) world.append(poiNode(it));
  return out;
};
let bountyArmed = null;
const checkWorldInteractionsBeforeBounty = checkWorldInteractions;
checkWorldInteractions = function () {
  checkWorldInteractionsBeforeBounty.apply(this, arguments);
  if (!state || state.battle || !$('menuOverlay').classList.contains('hidden')) return;
  const near = bountyBoardItems().find(it => nearObject(it));
  if (!near) { bountyArmed = null; return; }
  if (bountyArmed === near.id) return;
  if (typeof touchPassingBy === 'function' && touchPassingBy(near)) return; // only a tap on it opens it while passing (Round 184)
  bountyArmed = near.id; openWantedBoard(near.world, near.index);
};
