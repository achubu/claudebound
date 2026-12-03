'use strict';
// =====================================================================
// Round 640 (owner: "lets add a 3rd waypoint, try to add waypoints within a few rooms of a boss"). Every world gets a third
// Nexus Waypoint, two rooms from its final boss (three or one when no room two away is free), so after a loss sends you
// back to the world's start you can teleport straight back to the boss. Like the first waypoint (Round 229) it stands alone
// in its room: no point of interest, merchant, Cardsmith, chest, relic, switch, quest NPC or patrol. The room is worked out
// from the room map and the journey's seed (the Chronospire's map changes with the seed), never the boss room itself.
// NEXUS_POINTS[world].late names it once the world has been configured; nexusKeys(world) lists a world's waypoint rooms.
// Loads right after waypoints.js, so the city's events, relays and breakers (which keep their own copy of poiEligible) avoid it.
// =====================================================================
const lateWaypointCache = {};
let lateWaypointBusy = false;
function finalBossRoom(region = activeRegion) {
  const roles = typeof TILE_WORLD_DATA !== 'undefined' && TILE_WORLD_DATA[region] && TILE_WORLD_DATA[region].roles;
  if (roles && roles.boss && rooms[roles.boss]) return roles.boss;
  return Object.keys(rooms).find(k => { const e = rooms[k].enemy && enemies[rooms[k].enemy[0]]; return e && e.boss && !e.miniBoss; }) || null;
}
function lateWaypointRoom(region = activeRegion) {
  if (!state || region !== activeRegion || !rooms || lateWaypointBusy) return (NEXUS_POINTS[region] && NEXUS_POINTS[region].late) || null;
  const boss = finalBossRoom(region), nx = NEXUS_POINTS[region]; if (!boss || !nx) return null;
  const ck = region + ':' + state.seed + ':' + boss + ':' + Object.keys(rooms).length;
  if (ck in lateWaypointCache) { nx.late = lateWaypointCache[ck] || undefined; return lateWaypointCache[ck]; }
  lateWaypointBusy = true;
  try {
    const isBoss = k => { const e = rooms[k].enemy && enemies[rooms[k].enemy[0]]; return !!(e && e.boss); };
    const taken = new Set([nx.start, nx.mid, nx.arrival, typeof firstWaypointRoom === 'function' ? firstWaypointRoom(region) : null].filter(Boolean));
    const free = k => rooms[k] && !isBoss(k) && !taken.has(k) && !(typeof isStartRoom === 'function' && isStartRoom(k)) && !(typeof isQuietRoom === 'function' && isQuietRoom(k))
      && !rooms[k].relic && !(typeof chestFor === 'function' && chestFor(k));
    // rooms by steps from the boss room, never walking through another boss room
    const dist = { [boss]: 0 }, q = [boss];
    while (q.length) { const k = q.shift(); if (dist[k] >= 4) continue; for (const v of Object.values(rooms[k].exits || {})) { const t = typeof v === 'string' ? v : v && v.to; if (rooms[t] && !(t in dist)) { dist[t] = dist[k] + 1; if (!isBoss(t)) q.push(t); } } }
    const rand = seeded(hashSeed(state.seed + region + 'lateWaypoint'));
    let pick = null;
    for (const d of [2, 3, 1, 4]) { const c = Object.keys(dist).filter(k => dist[k] === d && free(k)).sort(); if (c.length) { pick = c[Math.floor(rand() * c.length)]; break; } }
    lateWaypointCache[ck] = pick; nx.late = pick || undefined;
    return pick;
  } finally { lateWaypointBusy = false; }
}
function nexusKeys(region = activeRegion) {
  const nx = NEXUS_POINTS[region]; if (!nx) return [];
  const late = region === activeRegion ? lateWaypointRoom(region) : nx.late;
  return [nx.start, nx.mid, late].filter((k, i, a) => k && a.indexOf(k) === i);
}
// Nothing else is placed there, and no patrols walk there.
const poiEligibleBeforeLate = poiEligible;
poiEligible = function (key) { return key !== lateWaypointRoom() && poiEligibleBeforeLate(key); };
const roomSpawnsBeforeLate = roomSpawns;
roomSpawns = function (key) { const list = roomSpawnsBeforeLate(key); return key && key === lateWaypointRoom() ? list.filter(s => s.boss) : list; };
const worldPOIsBeforeLate = worldPOIs;
worldPOIs = function (region = activeRegion) {
  const out = worldPOIsBeforeLate(region), key = region === activeRegion ? lateWaypointRoom(region) : null;
  if (key && rooms[key] && !(out[key] && out[key].type === 'nexus')) { const spot = poiSpot(key) || [400, 250]; out[key] = { key, type: 'nexus', x: spot[0], y: spot[1], id: region + ':nexus:' + key }; }
  return out;
};
const poiAtBeforeLate = poiAt;
poiAt = function (key) { if (key && key === lateWaypointRoom()) return worldPOIs()[key] || null; return poiAtBeforeLate(key); };
// The waypoint lists, discovery and travel use all three.
nexusList = function () {
  ensureExplore();
  const out = [];
  for (const region of nexusRegions()) {
    const keys = nexusKeys(region), extra = (state.poi.nexus || []).filter(id => id.startsWith(region + ':')).map(id => id.slice(region.length + 1)).filter(k => !keys.includes(k) && k && k.indexOf(':') < 0);
    keys.concat(extra).forEach((key, i) => { const id = nexusId(region, key); if (state.poi.nexus.includes(id)) out.push({ region, key, which: ['start', 'mid', 'late'][i] || 'late', id }); });
  }
  return out;
};
const discoverNexusBeforeLate = discoverNexus;
discoverNexus = function () {
  if (!state) return false;
  const late = lateWaypointRoom();
  if (late && state.room === late) {
    ensureExplore(); const id = nexusId(activeRegion, late); if (state.poi.nexus.includes(id)) return false;
    state.poi.nexus.push(id); save(); toast('⟟ Nexus Waypoint discovered: ' + rooms[late].name + ', near the boss. Teleport here from the map.'); return true;
  }
  return discoverNexusBeforeLate.apply(this, arguments);
};
// A new world's room tables (a region switch, a Chronospire seed) bring their own third waypoint.
const configureRegionBeforeLate = configureRegion;
configureRegion = function () { const out = configureRegionBeforeLate.apply(this, arguments); try { if (state && typeof activeRegion === 'string') lateWaypointRoom(activeRegion); } catch (e) { /* the world may not be ready yet */ } return out; };
