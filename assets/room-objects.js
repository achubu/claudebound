'use strict';
// Round 663 (owner: "make sure all world generation is procedural ... creating a new world should be simple, the next time we do
// it, i don't want to run into any edge issues or collision issues"): one list of every interactable object a room holds, from
// every system that places one (points of interest and waypoints, chests, gear relics, the merchant, the Cardsmith, the city's
// night objects, the world relays, quest NPCs, the boss doors' seal pieces and rune locks, the world portal). Each entry is
// { key, type, x, y, src }. The placement rule (cityFixSpot) and the tests (tests/gen-world-contract.test.cjs) read this one
// list, so a new kind of object is added here once and is then held to every rule in every generated world.
// A spot is listed whether or not the object shows right now (a seal piece before its quest is taken, a portal before its boss
// falls): the rules are about where things stand.
function roomObjects(key) {
  if (!state || !rooms[key]) return [];
  const out = [], add = (src, o, type) => { if (o && Number.isFinite(o.x) && Number.isFinite(o.y)) out.push({ key, type: type || o.type || src, x: o.x, y: o.y, src }); };
  if (typeof poiAt === 'function') add('poi', poiAt(key));
  if (typeof chestFor === 'function') add('chest', chestFor(key), 'chest');
  const rel = rooms[key].relic; if (rel) add('relic', { x: rel[3], y: rel[4] }, 'relic');
  if (typeof merchantRoom === 'function') { const m = merchantRoom(); if (m && m.key === key) add('merchant', m, 'merchant'); }
  if (typeof cardsmithFor === 'function') { const c = cardsmithFor(); if (c && c.key === key) add('cardsmith', c, 'cardsmith'); }
  for (const [src, fn] of [['night', typeof cityNightsItems === 'function' && cityNightsItems], ['relay', typeof worldRelayItems === 'function' && worldRelayItems], ['npc', typeof questNpcItems === 'function' && questNpcItems], ['guide', typeof hackGuideItems === 'function' && hackGuideItems]])
    if (fn) for (const it of fn(key) || []) add(src, it);
  if (typeof bossDoorRoomsAll === 'function' && typeof bossDoorLocks === 'function' && typeof bossDoorSpot === 'function') {
    const all = bossDoorRoomsAll(); for (const l of bossDoorLocks()) { const i = (all[l.token] || []).indexOf(key); if (i >= 0 && (l.kind === 'quest' || l.kind === 'puzzle')) add('bossDoor', bossDoorSpot(key, l.token + ':' + i), 'relic'); } }
  if (typeof cityPortalSpot === 'function' && typeof genLive === 'function' && genLive() && roomHasPortal(key)) add('portal', cityPortalSpot(key), 'portal');
  return out;
}
// Round 663: whether a room has a spot where an object of this kind (its picture's size, CITY_ITEM_PX) breaks none of the rules.
// A system that chooses a room for an object takes the first room in its own order that fits, so the object never has to be
// squeezed onto a street or an edge (cityFixSpot's fallbacks) because its room was full. Outside the generated worlds, every room fits.
function roomFits(key, type) { return typeof cityCleanSpot !== 'function' || typeof genLive !== 'function' || !genLive() || !!cityCleanSpot(key, { type, x: 400, y: 250 }); }
// the rooms a world portal can stand in: the world's start (back to the world before) and its final boss's room (on to the next)
function roomHasPortal(key) {
  if (typeof WORLD_ORDER === 'undefined') return false; const i = WORLD_ORDER.indexOf(activeRegion), boss = typeof WORLD_BOSS_ROOMS !== 'undefined' && WORLD_BOSS_ROOMS[activeRegion];
  return (i > 0 && typeof regionStartRoom === 'function' && key === regionStartRoom()) || (!!boss && i < WORLD_ORDER.length - 1 && key === boss[0]);
}
