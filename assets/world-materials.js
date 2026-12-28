'use strict';
// =====================================================================
// Round 895 (owner: "each world also needs a special material that can be collected and traded in for booster packs at the card
// vendors in each world"; "it should be scattered across maps but be on the outer edge of each room it's in").
// Each world has its own material. MAT_NODES pieces lie scattered over the world, one to a room, each near the room's outer edge
// on ground you can walk, at least MAT_OBJECT_GAP px from the room's object (a world has too few empty rooms to keep them apart). Walking onto one picks it up; it grows back MAT_REGROW_MS later.
// The world's Cardsmith trades MAT_PACK_COST of its material for a booster pack of that world (earnPack, booster-packs.js).
// Pieces are small pickups, not objects: not solid and not in roomObjects.
// Loads after bounty-boards.js, so the boards' rooms are already taken.
// =====================================================================
const WORLD_MATERIALS = {
  city: { name: 'Neon Filament', icon: '🔩', color: '#5ff4ff', blurb: 'Coils of live light pulled from dead signs.' },
  elaris: { name: 'Sunglass', icon: '🔆', color: '#ffc24a', blurb: 'Desert sand fused into glass by the solar towers.' },
  sky: { name: 'Skyglass Prism', icon: '🔷', color: '#7fb8ff', blurb: 'Clear prisms that fall from the cloud engines.' },
  wilds: { name: 'Lumen Spore', icon: '🍄', color: '#8dff7a', blurb: 'Glowing spores from moss that grew over old circuits.' },
  vespera: { name: 'Storm Pearl', icon: '🌀', color: '#b6a8ff', blurb: 'Pearls that hold a spark of the storm that made them.' },
  chronospire: { name: 'Hour Cog', icon: '⚙', color: '#ffd98a', blurb: 'Tiny gears that tick a little faster than time.' }
};
const MAT_NODES = 10, MAT_PACK_COST = 4, MAT_REGROW_MS = 15 * 60 * 1000;
const MAT_EDGE = [36, 52, 70]; // how far in from the room's border a piece may lie (px)
const MAT_OBJECT_GAP = 110; // from any object in the room (px)
const MAT_REACH = 30; // the hero picks a piece up within this distance of his feet
function matState() {
  state.worldMats = state.worldMats && typeof state.worldMats === 'object' ? state.worldMats : {};
  const m = state.worldMats; m.have = m.have && typeof m.have === 'object' ? m.have : {}; m.taken = m.taken && typeof m.taken === 'object' ? m.taken : {};
  return m;
}
function matCount(world = activeRegion) { return state && state.worldMats && state.worldMats.have ? state.worldMats.have[world] || 0 : 0; }
const matRoomCache = {};
function matRooms(world = activeRegion) {
  if (world !== activeRegion || !state || !rooms || !WORLD_MATERIALS[world]) return [];
  const ck = world + ':' + state.seed; if (matRoomCache[ck]) return matRoomCache[ck];
  const rand = seeded(hashSeed(state.seed + 'mats:' + world)), boss = k => roomSpawns(k).some(s => s.boss) || (rooms[k].enemy && enemies[rooms[k].enemy[0]] && enemies[rooms[k].enemy[0]].boss);
  const open = seededShuffle(Object.keys(rooms).filter(k => !isStartRoom(k) && !boss(k) && !(typeof routeReserved === 'function' && routeReserved(k))).sort(), rand);
  const out = [], near = k => Object.values(rooms[k].exits || {}).some(raw => out.includes(typeof raw === 'string' ? raw : raw && raw.to));
  for (const pass of [0, 1]) for (const k of open) { // scattered: no two side by side while that is possible
    if (out.length >= MAT_NODES) break;
    if (out.includes(k) || (pass === 0 && near(k)) || !matSpot(k)) continue;
    out.push(k);
  }
  return matRoomCache[ck] = out;
}
// a spot near the room's outer edge: walkable, reachable, clear of the HUD and the patrols, off the street where the room allows
const matSpotCache = {};
function matSpot(key) {
  const ck = activeRegion + ':' + state.seed + ':' + key; if (ck in matSpotCache) return matSpotCache[ck];
  const spawns = roomSpawns(key), objs = typeof roomObjects === 'function' ? roomObjects(key) : [], rand = seeded(hashSeed(state.seed + 'matspot:' + activeRegion + ':' + key)), cand = [];
  for (const d of MAT_EDGE) for (let t = 60; t <= 740; t += 20) cand.push([t, d], [t, 500 - d]);
  for (const d of MAT_EDGE) for (let t = 60; t <= 440; t += 20) cand.push([d, t], [800 - d, t]);
  const ok = ([x, y]) => walkable(key, x, y, 8) && !(typeof screenCovered === 'function' && screenCovered(x, y))
    && spawns.every(s => Math.hypot(s.x - x, s.y - y) > 70) && objs.every(q => Math.hypot(q.x - x, q.y - y) > MAT_OBJECT_GAP) && !(typeof organicReachableAt === 'function' && !organicReachableAt(key, { x, y }));
  const street = ([x, y]) => typeof genLive === 'function' && genLive() && typeof cityItemOnStreet === 'function' && cityItemOnStreet(key, x, y);
  const good = seededShuffle(cand.filter(ok), rand), pick = good.find(p => !street(p)) || good[0];
  return matSpotCache[ck] = pick ? { x: pick[0], y: pick[1] } : null;
}
function matNodeId(key, world = activeRegion) { return world + ':mat:' + key; }
function matAvailable(key, world = activeRegion) { const t = state && state.worldMats && state.worldMats.taken && state.worldMats.taken[matNodeId(key, world)]; return !t || Date.now() - t >= MAT_REGROW_MS; }
function matItems(key = state && state.room) {
  if (!state || !rooms[key] || !matRooms().includes(key) || !matAvailable(key)) return [];
  const s = matSpot(key); return s ? [{ key, type: 'worldMat', id: matNodeId(key), world: activeRegion, x: s.x, y: s.y }] : [];
}
function pickUpMat(it) {
  const m = matState(), mat = WORLD_MATERIALS[it.world]; if (!mat || !matAvailable(it.key, it.world)) return false;
  m.taken[it.id] = Date.now(); m.have[it.world] = (m.have[it.world] || 0) + 1; save();
  toast(mat.icon + ' +1 ' + mat.name + ' (' + m.have[it.world] + '). The Cardsmith trades ' + MAT_PACK_COST + ' for a booster pack.');
  return true;
}
// --- the world view and the HUD ---
const renderWorldBeforeMats = renderWorld;
renderWorld = function () {
  const out = renderWorldBeforeMats.apply(this, arguments);
  if (!state || state.battle || typeof document === 'undefined' || !document.createElement) return out;
  const world = $('world'), mat = WORLD_MATERIALS[activeRegion]; if (!world || !world.append || !mat) return out;
  for (const it of matItems()) {
    const node = document.createElement('div'); node.className = 'world-mat'; node.dataset.name = mat.name; node.title = mat.name;
    node.textContent = mat.icon; node.style.left = it.x + 'px'; node.style.top = it.y + 'px'; node.style.setProperty && node.style.setProperty('--mat', mat.color);
    world.append(node);
  }
  return out;
};
const checkWorldInteractionsBeforeMats = checkWorldInteractions;
checkWorldInteractions = function () {
  checkWorldInteractionsBeforeMats.apply(this, arguments);
  if (!state || state.battle || !state.pos) return;
  const it = matItems().find(q => Math.hypot(q.x - state.pos.x, q.y - (state.pos.y + 22)) <= MAT_REACH || Math.hypot(q.x - state.pos.x, q.y - state.pos.y) <= MAT_REACH);
  if (it && pickUpMat(it)) renderWorld();
};
if (typeof renderHUD === 'function') {
  const renderHUDBeforeMats = renderHUD;
  renderHUD = function () {
    const r = renderHUDBeforeMats.apply(this, arguments), mat = state && WORLD_MATERIALS[activeRegion], row = typeof document !== 'undefined' && document.querySelector ? document.querySelector('#hud .explore-row') : null;
    if (mat && row && row.insertAdjacentHTML) row.insertAdjacentHTML('beforeend', '<span class="mat-chip" title="' + mat.blurb + ' Trade ' + MAT_PACK_COST + ' at the Cardsmith for a booster pack.">' + mat.icon + ' ' + matCount() + ' ' + mat.name + '</span>');
    return r;
  };
}
// --- the Cardsmith trades it for packs ---
function tradeMatForPack(world = activeRegion) {
  const m = matState(); if ((m.have[world] || 0) < MAT_PACK_COST || typeof earnPack !== 'function') return false;
  m.have[world] -= MAT_PACK_COST; earnPack(world); save(); return true;
}
if (typeof openCardsmith === 'function') {
  const openCardsmithBeforeMats = openCardsmith;
  openCardsmith = function () {
    const mat = WORLD_MATERIALS[activeRegion]; if (!mat) return openCardsmithBeforeMats.apply(this, arguments);
    const pm = poiMenu, have = matCount();
    const html = '<h3>' + mat.icon + ' Trade ' + mat.name + '</h3><p class="muted">' + mat.blurb + ' You have <b>' + have + '</b>. ' + MAT_PACK_COST + ' buy a booster pack of this world (' + (typeof PACK_SIZE === 'number' ? PACK_SIZE : 3) + ' cards). Pieces lie near the edges of rooms and grow back in a while.</p>';
    const btn = { id: 'smithTrade', label: mat.icon + ' Trade ' + MAT_PACK_COST + ' ' + mat.name + ' for a 🎴 pack', disabled: have < MAT_PACK_COST,
      onclick: () => { if (tradeMatForPack()) { closeMenu(); toast('🎴 Booster pack bought with ' + mat.name + '.'); if (typeof packOpenNext === 'function') setTimeout(packOpenNext, 50); } } };
    poiMenu = function (title, body, buttons) { poiMenu = pm; return pm.call(this, title, String(body).replace('<h3>Upgrade a card</h3>', html + '<h3>Upgrade a card</h3>'), [btn].concat(buttons || [])); };
    try { return openCardsmithBeforeMats.apply(this, arguments); } finally { poiMenu = pm; }
  };
}
if (typeof validateImport === 'function') {
  const validateImportBeforeMats = validateImport;
  validateImport = function (s) { if (s && s.worldMats !== undefined && (typeof s.worldMats !== 'object' || s.worldMats === null || Array.isArray(s.worldMats))) throw new Error('worldMats must be an object'); return validateImportBeforeMats.apply(this, arguments); };
}
if (typeof document !== 'undefined' && document.createElement && document.head) {
  const st = document.createElement('style');
  st.textContent = '#world .world-mat{position:absolute;transform:translate(-50%,-50%);font-size:24px;line-height:1;pointer-events:none;z-index:3;'
    + 'filter:drop-shadow(0 0 4px var(--mat,#5ff4ff)) drop-shadow(0 0 8px var(--mat,#5ff4ff));animation:matPulse 1.8s ease-in-out infinite}'
    + '@keyframes matPulse{50%{opacity:.7}}.mat-chip{margin-left:8px}';
  document.head.append(st);
}
