'use strict';
// =====================================================================
// Round 153: the CARDSMITH. Every world has one, about halfway in, in a room of its own
// (Round 168; Rounds 156-167 put it in the middle Nexus Waypoint's room). The cardsmith sells:
//   - card upgrades for Impermanent cards (◇ 36 / 60 / 90, the merchant's prices)
//   - making an Impermanent card Soulbound (◇ 500, keeps its level and mastery)
// =====================================================================
POI_INFO.cardsmith = { icon: '⚒', name: 'Cardsmith' };
const cardsmithCache = {};
function cardsmithSpot(key) {
  const ck = activeRegion + ':' + (state ? state.seed : '') + ':' + key; /* Round 640: the seed too (a second journey in one session kept the last city's spot, which could be a street) */ if (ck in cardsmithCache) return cardsmithCache[ck];
  const nexus = typeof poiAt === 'function' ? poiAt(key) : null, avoid = nexus ? [{ x: nexus.x, y: nexus.y }] : [];
  const spawns = typeof roomSpawns === 'function' ? roomSpawns(key).map(q => ({ x: q.x, y: q.y })) : [];
  const clear = (x, y) => avoid.every(a => Math.hypot(a.x - x, a.y - y) > 110) && spawns.every(a => Math.hypot(a.x - x, a.y - y) > 120); // away from the waypoint and the patrols
  for (const [tx, ty] of [[560, 330], [560, 170], [240, 380], [640, 250], [300, 140]]) {
    const q = typeof organicItemSpot === 'function' ? organicItemSpot(key, tx, ty, avoid.concat(spawns), 120) /* Round 640: the same 120px the check below asks of patrols (110 made all five fail on some maps) */ : null;
    if (q && clear(q.x, q.y)) return cardsmithCache[ck] = { x: q.x, y: q.y };
  }
  for (let r = 0; r < 320; r += 12) for (let a = 0; a < 16; a++) {
    const x = Math.round(560 + r * Math.cos(a * Math.PI / 8)), y = Math.round(300 + r * .6 * Math.sin(a * Math.PI / 8));
    if (x > 40 && x < 760 && y > 40 && y < 460 && walkable(key, x, y, 20) && clear(x, y) && !(typeof genLive === 'function' && genLive() && typeof cityItemOnStreet === 'function' && cityItemOnStreet(key, x, y))) return cardsmithCache[ck] = { x, y };
  }
  return cardsmithCache[ck] = { x: 560, y: 300 };
}
// Round 168: one thing per room. The cardsmith keeps its own room, about halfway into the world
// but not in or beside the waypoint's room. No point of interest, merchant, relic or chest shares it.
const poiEligibleBeforeCardsmith = poiEligible;
const cardsmithRoomCache = {};
function cardsmithRoom() {
  const rk = activeRegion + ':' + (state ? state.seed : ''); if (rk in cardsmithRoomCache) return cardsmithRoomCache[rk]; // Round 640: per journey (the third waypoint's room depends on the seed)
  const nx = typeof NEXUS_POINTS !== 'undefined' && NEXUS_POINTS[activeRegion] ? NEXUS_POINTS[activeRegion].mid : null;
  const nearNexus = k => k === nx || (nx && rooms[nx] && Object.values(rooms[nx].exits).some(v => (typeof v === 'string' ? v : v.to) === k));
  const frac = k => typeof regionDistanceFrac === 'function' ? regionDistanceFrac(k) : .5;
  // Round 382: never a room the Chronospire's map gave a role (its breakers stand alone in theirs).
  const role = k => activeRegion === 'chronospire' && typeof TILE_WORLD_DATA !== 'undefined' && Object.values(TILE_WORLD_DATA.chronospire.roles).includes(k);
  const keys = Object.keys(rooms).filter(k => poiEligibleBeforeCardsmith(k) && !nearNexus(k) && !role(k)).sort((a, b) => Math.abs(frac(a) - .5) - Math.abs(frac(b) - .5) || (a < b ? -1 : 1));
  // Round 663: the first of them with room for the Cardsmith's picture (roomFits); its 88px picture didn't fit seed 77's city room 2,7
  // anywhere off the street, so it stood on the road
  const fits = keys.find(k => typeof roomFits !== 'function' || roomFits(k, 'cardsmith'));
  if (!fits) return keys[0] || nx || Object.keys(rooms).find(isStartRoom); // (not kept: asked while the world is still being set up, no room fits yet)
  return cardsmithRoomCache[rk] = fits;
}
poiEligible = function (key) { return poiEligibleBeforeCardsmith(key) && key !== cardsmithRoom(); };
function cardsmithFor(region = activeRegion) {
  const key = cardsmithRoom();
  if (!key || !rooms[key]) return null;
  const s = cardsmithSpot(key);
  return { key, x: s.x, y: s.y, type: 'cardsmith', id: region + ':cardsmith' };
}
function soulbindTargets() { return state.pool.filter(c => !c.soulbound && !(defs[c.id] && defs[c.id].soulbound)); }
// Pay Shards to raise an Impermanent card one level. Round 212: its progress toward the next
// automatic upgrade is kept.
function cardsmithUpgrade(c) {
  const card = owned(c.uid) || c, price = upgradePrice(card);
  if (state.shards < price || card.soulbound || card.level >= 3) return false;
  state.shards -= price; card.level++; save(); toast(stat(card).name + ' upgraded to level ' + card.level + '.');
  return true;
}
// Round 213: both paid actions ask first.
function cardsmithConfirm(c, question, label, run) {
  const card = owned(c.uid) || c;
  poiMenu('⚒ Cardsmith', '<p>' + question + '</p><p class="muted">You have ◇ ' + state.shards + ' Shards.</p><div class="cards" id="smithConfirmCard"></div>',
    [{ id: 'smithYes', label, primary: true, onclick: () => { run(card); openCardsmith(); } }, { id: 'smithNo', label: 'Cancel', onclick: openCardsmith }]);
  const host = $('smithConfirmCard'); if (host && host.append) host.append(cardElement(card, () => {}, true));
}
function askUpgrade(c) {
  const card = owned(c.uid) || c, price = upgradePrice(card);
  cardsmithConfirm(card, 'Upgrade <b>' + stat(card).name + '</b> to level ' + (card.level + 1) + ' for <b>◇ ' + price + '</b>?', 'Upgrade · ◇ ' + price, cardsmithUpgrade);
}
function askSoulbind(c) {
  const card = owned(c.uid) || c;
  cardsmithConfirm(card, 'Make <b>' + stat(card).name + '</b> Soulbound for <b>◇ ' + SOULBIND_COST + '</b>? It will never be lost.', 'Make Soulbound · ◇ ' + SOULBIND_COST, x => { if (soulbindCard(x)) save(); });
}
function openCardsmith() {
  const up = typeof upgradeTargets === 'function' ? upgradeTargets().sort((a, b) => upgradePrice(a) - upgradePrice(b)) : [], bind = soulbindTargets();
  poiMenu('⚒ Cardsmith', '<p>"Bring me a card and I\'ll make it stronger, or bind it to you for good."</p><p>You have <b>◇ ' + state.shards + ' Shards</b>.</p>'
    + '<h3>Upgrade a card</h3><p class="muted">Raise one Impermanent card by a level: ◇ 36 to level 1, ◇ 60 to level 2, ◇ 90 to level 3. It keeps its progress toward the next level.</p><div class="cards" id="smithUpgrade"></div>'
    + '<h3>Make Soulbound · ◇ ' + SOULBIND_COST + '</h3><p class="muted">A Soulbound card is protected (never lost) and levels up with mastery and Upgrade Crystals. It keeps its level and mastery.</p><div class="cards" id="smithBind"></div>',
    [{ id: 'smithLeave', label: 'Leave', primary: true, onclick: closeMenu }]);
  const hu = $('smithUpgrade'), hb = $('smithBind');
  const tag = (el, text) => { const t = document.createElement('div'); t.className = 'actions'; t.textContent = text; el.append(t); return el; };
  if (hu && hu.append) {
    if (!up.length) hu.insertAdjacentHTML && hu.insertAdjacentHTML('beforeend', '<p class="muted">No Impermanent card can be upgraded right now.</p>');
    up.forEach(c => hu.append(tag(cardElement(c, () => askUpgrade(c), state.shards < upgradePrice(c)), '◇ ' + upgradePrice(c) + ' → level ' + (c.level + 1))));
  }
  if (hb && hb.append) {
    if (!bind.length) hb.insertAdjacentHTML && hb.insertAdjacentHTML('beforeend', '<p class="muted">You have no Impermanent cards to bind.</p>');
    bind.forEach(c => hb.append(tag(cardElement(c, () => askSoulbind(c), state.shards < SOULBIND_COST), '◇ ' + SOULBIND_COST + ' · make Soulbound')));
  }
}
const openPOIBeforeCardsmith = openPOI;
openPOI = function (p) { if (p && p.type === 'cardsmith') return openCardsmith(); return openPOIBeforeCardsmith.apply(this, arguments); };
const renderWorldBeforeCardsmith = renderWorld;
renderWorld = function () {
  renderWorldBeforeCardsmith.apply(this, arguments);
  if (!state || state.battle) return;
  const s = cardsmithFor(), world = $('world'); if (!s || s.key !== state.room || !world || !world.append) return;
  world.append(poiNode(s));
};
let cardsmithArmed = false;
const checkWorldInteractionsBeforeCardsmith = checkWorldInteractions;
checkWorldInteractions = function () {
  checkWorldInteractionsBeforeCardsmith.apply(this, arguments);
  if (!state || state.battle || !$('menuOverlay').classList.contains('hidden')) return;
  const s = cardsmithFor(), near = s && s.key === state.room && nearObject(s, 'cardsmith');
  if (!near) { cardsmithArmed = false; return; }
  if (cardsmithArmed) return;
  if (typeof touchPassingBy === 'function' && touchPassingBy(s)) return; // Round 184: only a tap on the Cardsmith opens it
  cardsmithArmed = true; openCardsmith();
};
const cardsmithStyles = document.createElement('style');
cardsmithStyles.textContent = '.poi-node.poi-cardsmith{width:30px!important;height:30px!important;border-color:#ffb35a!important;box-shadow:0 0 10px #ffb35acc!important;background:radial-gradient(circle,#4a2c14ee,#1c120bee)!important}.poi-node.poi-cardsmith .poi-glyph{font-size:17px}';
document.head.append(cardsmithStyles);

// Round 154: Solaris sprites for its merchant, Cardsmith, Sun Dial lore points and map chests.
const SOLARIS_POI_ART = { merchant: 'solf-merchant', cardsmith: 'solf-cardsmith', lore: 'solf-lore' }; // Round 798: Gemini's Solaris objects (the lore point is a glass globe of glyphs; the old sundial is gone)
if (typeof poiArt === 'function') {
  const poiArtBeforeSolaris = poiArt;
  poiArt = function (p) { return (activeRegion === 'elaris' && p && SOLARIS_POI_ART[p.type]) || poiArtBeforeSolaris(p); };
}
// Round 307: per-world object art (the owner's paintings), one entry per world and type. Solaris's set is above.
/* Round 667: every world has its own shrine, campfire, supply cache and sealed cache (made in Canva, tools/cut_object_sheet.py). */
const WORLD_POI_ART = { elaris: { nexus: 'solf-nexus', sunVault: 'solf-sunVault', sunMirror: 'solf-sunMirror', shrine: 'solf-shrine', campfire: 'solf-campfire', cache: 'solf-cache', sealed: 'solf-sealed' }, city: { cardsmith: 'city-cardsmith', wantedBoard: 'city-wanted-board', breaker: 'city-breaker', vault: 'city-vault-3', /* Round 418: the owner's new Afterlight Vault door */ nexus: 'city-nexus', merchant: 'city-merchant', shrine: 'city-shrine', campfire: 'city-campfire', cache: 'city-cache', sealed: 'city-sealed' /* Round 451: the city's own shrine, campfire and caches (the owner's sheet of city objects) */ }, wilds: { cardsmith: 'wilds-cardsmith', lore: 'wilds-lore', nexus: 'wilds-nexus', merchant: 'wilds-merchant', heartHollow: 'wilds-heartHollow', spiritLantern: 'wilds-spiritLantern', shrine: 'wilds-shrine', campfire: 'wilds-campfire', cache: 'wilds-cache', sealed: 'wilds-sealed' }, sky: { cardsmith: 'sky-cardsmith', lore: 'sky-lore', nexus: 'sky-nexus', merchant: 'sky-merchant', galeStrongbox: 'sky-galeStrongbox', windVane: 'sky-windVane', shrine: 'sky-shrine', campfire: 'sky-campfire', cache: 'sky-cache', sealed: 'sky-sealed' }, chronospire: { cardsmith: 'chronospire-cardsmith', nexus: 'chronospire-nexus', lore: 'chronospire-lore', merchant: 'chronospire-merchant', chronoVault: 'chronospire-chronoVault', stoppedClock: 'chronospire-stoppedClock', shrine: 'chronospire-shrine', campfire: 'chronospire-campfire', cache: 'chronospire-cache', sealed: 'chronospire-sealed' }, vespera: { cardsmith: 'vespera-cardsmith', lore: 'vespera-lore', nexus: 'vespera-nexus', merchant: 'vespera-merchant', stormStrongroom: 'vespera-stormStrongroom', stormRod: 'vespera-stormRod', shrine: 'vespera-shrine', campfire: 'vespera-campfire', cache: 'vespera-cache', sealed: 'vespera-sealed' } };
if (typeof poiArt === 'function') {
  const poiArtBeforeWorlds = poiArt;
  poiArt = function (p) { const w = WORLD_POI_ART[activeRegion]; return (w && p && w[p.type]) || poiArtBeforeWorlds(p); };
}
// Round 314: events get one painting each (assets/items/poi/events/<id>.webp), in whatever world they appear.
const EVENT_ART = ['terminal', 'medic', 'vending', 'courier', 'spring', 'ranger', 'seedpod', 'vines', 'updraft', 'aerie', 'chimes', 'starwell', 'shelter', 'conduit', 'scavenger', 'prism', 'clockmaker', 'paradoxPool', 'sandglass', 'echoes', 'arcade', 'racer', 'billboard', 'toll'];
if (typeof poiArt === 'function') {
  const poiArtBeforeEvents = poiArt;
  poiArt = function (p) { return (p && p.type === 'event' && EVENT_ART.indexOf(p.event) >= 0 && 'events/' + p.event) || poiArtBeforeEvents(p); };
}
// Round 821: Solaris's own pictures for the forest's events it shares (owner design: same events, its own look)
const SOLARIS_EVENT_ART = ['spring', 'ranger', 'seedpod', 'vines'];
if (typeof poiArt === 'function') {
  const poiArtBeforeSolarisEvents = poiArt;
  poiArt = function (p) { return (activeRegion === 'elaris' && p && p.type === 'event' && SOLARIS_EVENT_ART.indexOf(p.event) >= 0 && 'solf-event-' + p.event) || poiArtBeforeSolarisEvents(p); };
}
// Round 341: per-world hidden loot chests (the owner's paintings); worlds not listed keep loot-chest.png.
const WORLD_CHEST_ART = { city: 'city-chest', sky: 'sky-chest', wilds: 'wilds-chest', vespera: 'vespera-chest', chronospire: 'chronospire-chest' };
if (typeof document !== 'undefined' && document.createElement) {
  const worldChestStyles = document.createElement('style');
  worldChestStyles.textContent = Object.entries(WORLD_CHEST_ART).map(([w, f]) => '#world[data-environment="' + (w === 'city' ? 'neon' : w) + '"] .map-chest{background-image:url(assets/items/poi/' + f + '.webp)!important}').join('');
  document.head.append(worldChestStyles);
}
// Round 342: per-world portal paintings (the gateway back to the previous world); other worlds keep elaris-portal.png.
const WORLD_PORTAL_ART = { sky: 'sky-portal', wilds: 'wilds-portal', vespera: 'vespera-portal', chronospire: 'chronospire-portal' }; // Round 349: three more
if (typeof renderWorld === 'function') {
  const renderWorldBeforeWorldPortal = renderWorld;
  renderWorld = function () {
    const out = renderWorldBeforeWorldPortal.apply(this, arguments);
    const f = WORLD_PORTAL_ART[activeRegion], art = f && document.querySelector && document.querySelector('#world .portal-art');
    if (art) { art.src = 'assets/environment/' + f + '.webp'; art.classList.add('world-portal'); }
    return out;
  };
}
const solarisSpriteStyles = document.createElement('style');
solarisSpriteStyles.textContent = '.poi-node.poi-art.poi-cardsmith{width:56px!important;height:56px!important;border:0!important;box-shadow:none!important;background:var(--poi-art) no-repeat center bottom/contain!important;filter:drop-shadow(0 0 6px #ffb35acc) drop-shadow(0 0 2px #000)}.poi-node.poi-art.poi-cardsmith::after{top:58px!important}'
  + '#world[data-environment="solaris"] .map-chest.elaris-chest{background-image:url(assets/items/poi/solf-chest.webp)!important}';
document.head.append(solarisSpriteStyles);
