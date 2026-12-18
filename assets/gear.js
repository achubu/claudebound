'use strict';
// =====================================================================
// Round 176: GEAR. Every world has exactly two gear pieces, one guarded by each
// of its mini-bosses. Wearing both opens the doors into the world's final boss
// room. Each piece is worn in one of five slots and gives a small boost; open
// the Gear screen (beside the Aetherlink) to equip and unequip them.
//   Slots: boots, shirt, pants, belt, gloves.
//   Boosts: attack (attack-card damage), armor (less damage from every hit),
//   health (max HP), pierce (ignore enemy Armor), elemental (elemental-card
//   damage) and cleanse (one free Purifying Light per fight).
// Gear ids live in state.relics like the old relics, so the city's Ember Sigil
// (now the Ember Gloves) and Briarstep Boots carry over in old saves.
// Icons: assets/items/gear/<id>.png (Round 666: painted in Canva and cut with tools/cut_gear_icons.py; the helms' are made from
// their loot pictures in assets/items/gear-loot/; tools/paint_gear_icons.py's placeholders are retired). Bump GEAR_ICON_VERSION when they change.
// =====================================================================
const GEAR_SLOTS = ['boots', 'shirt', 'pants', 'belt', 'gloves', 'helmet']; // (Round 571: the helmet)
const GEAR_SLOT_NAMES = { boots: 'Boots', shirt: 'Shirt', pants: 'Pants', belt: 'Belt', gloves: 'Gloves', helmet: 'Helm' }; // (Round 580, owner: "We will call it a helm"; the save key stays helmet)
const GEAR_SLOT_ICONS = { boots: '🥾', shirt: '👕', pants: '👖', belt: '🎗', gloves: '🧤', helmet: '⛑' };
const GEAR_STATS = {
  attack: n => '+' + n + ' attack-card damage',
  armor: n => '+' + n + ' Armor (every enemy hit deals ' + n + ' less)',
  health: n => '+' + n + ' max HP',
  pierce: n => 'Pierce ' + n + ': ignore ' + n + ' enemy Armor',
  elemental: n => '+' + n + ' elemental-card damage',
  cleanse: n => n + ' free cleanse per fight (Purifying Light)'
};
// Listed per world in mini-boss order: the first piece is in the first mini-boss's room.
const GEAR = {
  ember:           { name: 'Ember Gloves', slot: 'gloves', world: 'city', stat: 'attack', value: 1 },
  boots:           { name: 'Briarstep Boots', slot: 'boots', world: 'city', stat: 'armor', value: 1 },
  sunwovenShirt:   { name: 'Sunwoven Shirt', slot: 'shirt', world: 'elaris', stat: 'health', value: 5 },
  scarabBelt:      { name: 'Scarab Belt', slot: 'belt', world: 'elaris', stat: 'pierce', value: 1 },
  galeweavePants:  { name: 'Galeweave Pants', slot: 'pants', world: 'sky', stat: 'elemental', value: 1 },
  cloudstepBoots:  { name: 'Cloudstep Boots', slot: 'boots', world: 'sky', stat: 'cleanse', value: 1 },
  thornhideGloves: { name: 'Thornhide Gloves', slot: 'gloves', world: 'wilds', stat: 'attack', value: 2 },
  mossweavePants:  { name: 'Mossweave Pants', slot: 'pants', world: 'wilds', stat: 'armor', value: 2 },
  stormglassBelt:  { name: 'Stormglass Belt', slot: 'belt', world: 'vespera', stat: 'pierce', value: 2 },
  tempestGloves:   { name: 'Tempest Gloves', slot: 'gloves', world: 'vespera', stat: 'elemental', value: 2 },
  timewornShirt:   { name: 'Timeworn Shirt', slot: 'shirt', world: 'chronospire', stat: 'health', value: 12 },
  hourglassBelt:   { name: 'Hourglass Belt', slot: 'belt', world: 'chronospire', stat: 'cleanse', value: 1 },
  // Round 571: a helmet per world, won from its final boss (not one of the two pieces that open the boss door)
  neonVisor:       { name: 'Neon Helm', slot: 'helmet', world: 'city', stat: 'health', value: 3, bossDrop: true },
  sunforgedHelm:   { name: 'Sunforged Helm', slot: 'helmet', world: 'elaris', stat: 'health', value: 5, bossDrop: true },
  galecrestHelm:   { name: 'Galecrest Helm', slot: 'helmet', world: 'sky', stat: 'health', value: 7, bossDrop: true },
  thornwardHelm:   { name: 'Thornward Helm', slot: 'helmet', world: 'wilds', stat: 'health', value: 9, bossDrop: true },
  stormcallerHelm: { name: 'Stormcaller Helm', slot: 'helmet', world: 'vespera', stat: 'health', value: 11, bossDrop: true },
  chronoguardHelm: { name: 'Chronoguard Helm', slot: 'helmet', world: 'chronospire', stat: 'health', value: 14, bossDrop: true }
};
const gearOf = world => Object.keys(GEAR).filter(id => GEAR[id].world === world && !GEAR[id].bossDrop && !GEAR[id].radiant); // (Round 663: never a radiant copy) // (the two door pieces; helmets drop from the boss)
const GEAR_ICON_VERSION = '666';
const gearArtPath = id => 'assets/items/gear/' + ((GEAR[id] && GEAR[id].base) || id) + '.png?v=' + GEAR_ICON_VERSION; // (Round 663: a radiant piece shows its own piece's picture, recoloured by CSS)
function gearText(id) { const g = GEAR[id]; return GEAR_STATS[g.stat](g.value); }

// --- Owning and wearing ---
function ensureGear(s = state) {
  if (!s) return;
  const g = s.gear && typeof s.gear === 'object' && !Array.isArray(s.gear) ? s.gear : {};
  const owned = new Set((s.relics || []).filter(id => GEAR[id]));
  s.gear = Object.fromEntries(GEAR_SLOTS.map(slot => [slot, owned.has(g[slot]) && GEAR[g[slot]].slot === slot ? g[slot] : null]));
}
function ownsGear(id) { return !!state && state.relics.includes(id) && !!GEAR[id]; }
function wornGear() { if (!state) return []; ensureGear(); return GEAR_SLOTS.map(s => state.gear[s]).filter(Boolean); }
function gearStat(stat) { return wornGear().reduce((n, id) => n + (GEAR[id].stat === stat ? GEAR[id].value : 0), 0); }
function equipGear(slot, id) {
  if (state.battle && state.battle.phase === 'fight') return toast('Change gear between encounters.');
  ensureGear();
  if (id && (!ownsGear(id) || GEAR[id].slot !== slot)) return;
  state.gear[slot] = id || null;
  syncTalentVitals(false); save();
}

// Round 663 (owner: "add a show/hide helm option in gear for players that dont want the helm visible while equipped and prefer to see
// the characters face"): the helm is still worn (its stats count), only its look is not drawn on the hero.
function setHelmShown(on) { if (!state) return; if (on) delete state.hideHelm; else state.hideHelm = true; save(); if (typeof heroWearApply === 'function') heroWearApply(); }
// --- The boss doors: a world's final boss room opens with both of its pieces ---
function gateOpen(world) {
  const boss = WORLD_BOSS_ROOMS[world];
  return gearOf(world).every(ownsGear) || !!(boss && state.bosses.includes(boss[1]));
}
const hasRelicBeforeGear = hasRelic;
hasRelic = function (id) { return typeof id === 'string' && id.startsWith('gate:') ? gateOpen(id.slice(5)) : hasRelicBeforeGear(id); };
const relicNameBeforeGear = relicName;
relicName = function (id) {
  if (typeof id === 'string' && id.startsWith('gate:')) return 'both ' + (WORLD_NAMES[id.slice(5)] || '') + ' gear pieces (' + gearOf(id.slice(5)).map(g => GEAR[g].name).join(' + ') + ')';
  return relicNameBeforeGear(id);
};
function gateMessage(world) {
  const missing = gearOf(world).filter(g => !ownsGear(g)).map(g => GEAR[g].name);
  return 'A sealed door. It opens for whoever holds the ' + gearOf(world).map(g => GEAR[g].name).join(' and the ') + '. Still missing: ' + missing.join(', ') + '.';
}
const transitionBeforeGear = transition;
transition = function (dir) {
  const info = exitInfo(dir);
  if (info && typeof info.requires === 'string' && info.requires.startsWith('gate:') && doorLocked(info)) { toast(gateMessage(info.requires.slice(5))); return false; }
  return transitionBeforeGear(dir);
};

// Each world's rooms: the old relic gates go, gear sits with the mini-bosses, the boss doors lock.
function gearRooms(world) {
  const minis = [], bossRooms = [];
  for (const [k, r] of Object.entries(rooms)) {
    for (const [dir, raw] of Object.entries(r.exits)) if (typeof raw === 'object' && raw.requires) r.exits[dir] = raw.to;
    if (r.relic) delete r.relic; // the Moon Lens, the old relic spots and the hidden crystal (now a chest)
    const e = r.enemy && enemies[r.enemy[0]];
    if (e && e.boss) (e.miniBoss ? minis : bossRooms).push(k);
  }
  const order = { city: ['moonKnight', 'crownSentinel'], elaris: ['tidewardenElaris', 'galeSovereign'], vespera: ['arcSentinel', 'resonantPhantom'], chronospire: ['clockwarden', 'paradoxTwin'] }[world];
  const miniOf = k => rooms[k].enemy[0];
  if (order) minis.sort((a, b) => order.indexOf(miniOf(a)) - order.indexOf(miniOf(b)));
  else if (TILE_REGIONS[world]) { const d = TILE_WORLD_DATA[world].roles; minis.sort((a, b) => (a === d.mini1 ? -1 : b === d.mini1 ? 1 : 0)); }
  // Round 645 (owner: "make the gear an item drop instead of showing it in the room with the boss"): each piece is
  // dropped by its mini-boss when beaten (gearDropOf), not shown in the room.
  gearOf(world).forEach((id, i) => { const k = minis[i]; if (k) rooms[k].gearDrop = id; });
  for (const boss of bossRooms) for (const r of Object.values(rooms)) for (const [dir, raw] of Object.entries(r.exits)) if (raw === boss) r.exits[dir] = { to: boss, requires: 'gate:' + world };
  return { minis, bossRooms };
}
function gearGuardRoom(id) { return Object.keys(rooms).find(k => rooms[k].gearDrop === id) || null; }
function gearDropOf(enemyId) { const k = Object.keys(rooms).find(k => rooms[k].gearDrop && rooms[k].enemy && rooms[k].enemy[0] === enemyId); return k ? rooms[k].gearDrop : null; }
// Gives a gear piece (worn at once if its slot is empty); returns the line for the victory screen.
function grantGear(id) {
  if (!state || !GEAR[id] || ownsGear(id)) return null;
  const g = GEAR[id]; state.relics.push(id); ensureGear();
  const wear = !state.gear[g.slot]; if (wear) state.gear[g.slot] = id;
  syncTalentVitals(false);
  const done = gearOf(g.world).every(ownsGear);
  return g.name + ' dropped: ' + gearText(id) + '. ' + (wear ? 'You put it on.' : 'Open Gear to wear it.') + (done ? ' Both pieces found: the boss door is open.' : '');
}
const configureRegionBeforeGear = configureRegion;
configureRegion = function (region) {
  const out = configureRegionBeforeGear.apply(this, arguments);
  gearRooms(region);
  // saves from before Round 645: a mini-boss already beaten whose piece still lay in its room gives it now
  if (state && Array.isArray(state.bosses) && Array.isArray(state.relics)) for (const id of gearOf(region)) { const k = gearGuardRoom(id); if (k && rooms[k].enemy && state.bosses.includes(rooms[k].enemy[0])) grantGear(id); }
  if (typeof placeOrganicRelics === 'function') placeOrganicRelics();
  return out;
};
// The chests that stood in mini-boss rooms moved to nearby rooms (chestFor in expansion.js).
const collectRelicBeforeGear = collectRelic;
collectRelic = function (q) {
  if (!GEAR[q[0]]) return collectRelicBeforeGear(q);
  const id = q[0], g = GEAR[id]; state.relics.push(id); ensureGear();
  const wear = !state.gear[g.slot]; if (wear) state.gear[g.slot] = id;
  syncTalentVitals(false);
  const world = g.world, done = gearOf(world).every(ownsGear);
  toast(g.name + ' found: ' + gearText(id) + '. ' + (wear ? 'You put it on.' : 'Open Gear to wear it.') + (done ? ' Both pieces found: the boss door is open.' : ''));
  save(); renderWorld();
};

// --- Boosts ---
if (typeof talentMatrix === 'object') {
  const flatDamageBeforeGear = talentMatrix.flatDamage, armorIgnoreBeforeGear = talentMatrix.armorIgnore;
  talentMatrix.flatDamage = function (c, d, b) {
    const base = flatDamageBeforeGear.call(this, c, d, b);
    if (!d.damage) return base;
    return base + gearStat('attack') + (ELEMENTAL_KINDS.includes(d.element) ? gearStat('elemental') : 0);
  };
  talentMatrix.armorIgnore = function (b) { return armorIgnoreBeforeGear.call(this, b) + gearStat('pierce'); };
}
const scaledRankBeforeGear = scaledRank;
scaledRank = function (id) { return scaledRankBeforeGear(id) + (id === 'plating' ? gearStat('armor') : 0); };
const syncTalentVitalsBeforeGear = syncTalentVitals;
syncTalentVitals = function (heal = false) {
  const bonus = state ? gearStat('health') : 0, had = state ? state.gearHp || 0 : 0, hpWas = state ? state.hp : 0;
  syncTalentVitalsBeforeGear(heal);
  if (!state) return;
  // The talent sync clamps HP to the maximum without gear: start again from the HP before it, plus any healing it gave.
  // Taking a health piece off takes its HP away again (never below 1), so swapping it off and on heals nothing.
  const healed = Math.max(0, state.hp - hpWas);
  state.maxHp += bonus; state.gearHp = bonus;
  state.hp = Math.min(state.maxHp, Math.max(1, hpWas + healed + bonus - had));
};

// One free Purifying Light per fight for each cleanse point worn.
function gearCleansesLeft(b) { return Math.max(0, gearStat('cleanse') - (b.gearCleanses || 0)); }
function useGearCleanse() {
  const b = state && state.battle; if (!b || b.phase !== 'fight' || !gearCleansesLeft(b)) return;
  b.gearCleanses = (b.gearCleanses || 0) + 1;
  sideEffect(b, 'purify');
  b.logs.push('✚ Gear cleanse: your debuffs are washed away.');
  save(); renderBattle();
}
const renderBattleBeforeGear = renderBattle;
renderBattle = function () {
  renderBattleBeforeGear.apply(this, arguments);
  const b = state && state.battle; if (!b || b.phase !== 'fight' || !gearStat('cleanse') || typeof document === 'undefined') return;
  const m = $('battleModal'); if (!m || !m.querySelector) return;
  const left = gearCleansesLeft(b), btn = document.createElement('button');
  btn.id = 'gearCleanse'; btn.className = 'ability gear-cleanse'; btn.disabled = !left;
  btn.textContent = '✚ Gear cleanse · ' + left + ' left';
  btn.title = 'Free Purifying Light from your gear: cleanse all your debuffs and purge every Static.';
  btn.onclick = useGearCleanse;
  const anchor = m.querySelector('.hand-title'); if (anchor && anchor.before) anchor.before(btn); else if (m.append) m.append(btn);
};

// --- Map markers: gear shows its icon ---
const renderWorldBeforeGear = renderWorld;
renderWorld = function () {
  renderWorldBeforeGear.apply(this, arguments);
  const q = state && room() && room().relic; if (!q || !GEAR[q[0]] || typeof document === 'undefined' || !document.querySelector) return;
  const node = document.querySelector('#world .relic'); if (!node) return;
  if (node.classList) node.classList.add('gear-relic');
  node.innerHTML = '<img src="' + gearArtPath(q[0]) + '" alt="' + GEAR[q[0]].name + '">';
  node.title = GEAR[q[0]].name + ' · ' + gearText(q[0]);
};

// --- Objective: until both pieces are found, the objective names their guardians ---
const objectiveBeforeGear = objective;
objective = function () {
  const world = activeRegion, boss = WORLD_BOSS_ROOMS[world];
  if (!state || !boss || state.bosses.includes(boss[1]) || gateOpen(world)) return objectiveBeforeGear();
  const left = gearOf(world).filter(g => !ownsGear(g));
  const guard = left.map(g => { const k = gearGuardRoom(g); return GEAR[g].name + ' (' + (k ? enemies[rooms[k].enemy[0]].name + ', ' + rooms[k].name : '?') + ')'; });
  return (world === 'city' && state.room === regionStartRoom() ? 'Head east into the city. ' : '') + 'Find this world\'s gear: ' + guard.join(' and ') + '. Holding both opens ' + rooms[boss[0]].name + '.';
};

// --- Saves ---
const restoreGameBeforeGear = restoreGame;
restoreGame = function (s) {
  ensureGear(s);
  // The hidden Upgrade Crystal became the chest at 4,4: if you already took it, that chest is open.
  if (Array.isArray(s.cleared) && s.cleared.includes('material') && Array.isArray(s.chests) && !s.chests.includes('city:4,4')) s.chests.push('city:4,4');
  return restoreGameBeforeGear(s);
};
const newGameBeforeGear = newGame;
newGame = function () { const out = newGameBeforeGear.apply(this, arguments); ensureGear(); save(); return out; };
const validateImportBeforeGear = validateImport;
validateImport = function (s) {
  if (s && s.gear !== undefined && (typeof s.gear !== 'object' || s.gear === null || Array.isArray(s.gear))) throw Error('Invalid gear.');
  const out = validateImportBeforeGear(s);
  ensureGear(out);
  return out;
};

// --- The Gear screen ---
// Round 629 (owner: "revamp the gear area so it looks more like how you equip gear in world of warcraft"): a character pane.
// The hero stands in the middle (his worn looks layered on, turned with ⟲ ⟳), square item slots run down both sides, the
// stats sit beside him and the bags below. Item names and borders take a quality colour from the world they come from; hovering
// shows a tooltip (white stats, green "Equip:" rule, the world's two-piece set), and a bag item's tooltip is compared with what
// is worn. Click a slot for a list of what fits it (or to take it off); click a bag item to wear it, or drag it onto its slot;
// drag a worn piece onto the bags to take it off.
const GEAR_SLOT_SIDES = { left: ['helmet', 'shirt'], right: ['gloves', 'belt', 'pants', 'boots'] };
const GEAR_QUALITY = ['uncommon', 'rare', 'epic', 'legendary'];
const GEAR_WORLD_TIER = { city: 0, elaris: 0, sky: 1, wilds: 1, vespera: 2, chronospire: 2 };
const GEAR_BAG_SLOTS = 16;
let gearFacing = 0; // 0 down, 1 left, 2 right, 3 up (the hero sheet's rows)
function gearQuality(id) { const g = GEAR[id]; return GEAR_QUALITY[Math.min(3, (GEAR_WORLD_TIER[g.world] || 0) + (g.bossDrop ? 1 : 0) + (g.radiant ? 1 : 0))]; }
function gearEsc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
// a WoW-style tooltip for one piece (compare: a heading above it, "Currently equipped")
function gearTooltip(id, heading) {
  const g = GEAR[id], rule = typeof GEAR_RULES === 'object' && GEAR_RULES[id], q = gearQuality(id);
  const set = g.bossDrop || g.radiant ? (g.radiant ? '<div class="wt-radiant">Radiant: a recoloured, glowing copy of the ' + gearEsc(GEAR[g.base].name) + ' with stronger stats.</div>' : '') : (() => { const pair = gearOf(g.world), have = pair.filter(ownsGear).length;
    return '<div class="wt-set">' + gearEsc(WORLD_NAMES[g.world]) + ' set (' + have + '/' + pair.length + ')</div>'
      + pair.map(p => '<div class="wt-set-piece' + (ownsGear(p) ? ' have' : '') + '">' + gearEsc(GEAR[p].name) + '</div>').join('')
      + '<div class="wt-set-bonus' + (have === pair.length ? ' on' : '') + '">(' + pair.length + ') Set: opens ' + gearEsc(WORLD_NAMES[g.world]) + '\'s final boss room.</div>'; })();
  return (heading ? '<div class="wt-head">' + heading + '</div>' : '')
    + '<div class="wt-name q-' + q + '">' + gearEsc(g.name) + '</div>'
    + '<div class="wt-bind">Binds when picked up</div>'
    + '<div class="wt-row"><span>' + GEAR_SLOT_NAMES[g.slot] + '</span><span>' + q[0].toUpperCase() + q.slice(1) + '</span></div>'
    + '<div class="wt-stat">' + gearEsc(GEAR_STATS[g.stat](g.value)) + '</div>'
    + (rule ? '<div class="wt-equip">Equip: ' + gearEsc(rule.icon + ' ' + rule.name + ': ' + rule.desc) + '</div>' : '')
    + set
    + '<div class="wt-from">' + (g.bossDrop ? 'Won from ' + gearEsc(WORLD_NAMES[g.world]) + '\'s final boss' : 'Guarded by a mini-boss of ' + gearEsc(WORLD_NAMES[g.world])) + '</div>';
}
// the hero as he looks: his sheet with every worn look layered on, one frame of the row he faces
function gearModel() {
  const base = typeof HERO_BASE_SHEET === 'string' ? HERO_BASE_SHEET : 'assets/characters/protagonist-walk9.png';
  const looks = typeof heroWearLooks === 'function' ? heroWearLooks() : [];
  const layers = [[base]].concat(looks.map(l => [HERO_WEAR_LOOKS[l].overlay + '?v=' + (typeof HERO_WEAR_VERSION !== 'undefined' ? HERO_WEAR_VERSION : 1) + '.' + (HERO_WEAR_LOOKS[l].v || 1), HERO_WEAR_LOOKS[l].filter]));
  return layers.map(([src, f]) => '<div class="wow-layer' + (f ? ' radiant' : '') + '" style="background-image:url(\'' + gearEsc(src) + '\');background-position:0 ' + (gearFacing * 100 / 3) + '%' + (f ? ';filter:' + f : '') + '"></div>').join(''); // (Round 663: a radiant look as on the map)
}
function gearSlotButton(slot) {
  const id = state.gear[slot];
  return '<button type="button" class="wow-slot' + (id ? ' q-' + gearQuality(id) : ' empty') + '" data-gear-slot="' + slot + '"' + (id ? ' data-gear-item="' + id + '" draggable="true"' : '')
    + ' aria-label="' + GEAR_SLOT_NAMES[slot] + ': ' + (id ? gearEsc(GEAR[id].name) : 'empty') + '">'
    + (id ? '<img src="' + gearArtPath(id) + '" alt="">' : '<span class="wow-slot-icon">' + GEAR_SLOT_ICONS[slot] + '</span>')
    + '<span class="wow-slot-label">' + (id ? '<b class="q-' + gearQuality(id) + '">' + gearEsc(GEAR[id].name) + '</b>' : '<i>' + GEAR_SLOT_NAMES[slot] + '</i>') + '</span></button>';
}
function showGear() {
  if (!state) return;
  ensureGear();
  const side = s => '<div class="wow-col wow-' + s + '">' + GEAR_SLOT_SIDES[s].map(gearSlotButton).join('') + '</div>';
  const owned = Object.keys(GEAR).filter(ownsGear), worn = wornGear(), bag = owned.filter(g => !worn.includes(g));
  const stat = (label, n, text) => '<div class="wow-stat' + (n ? '' : ' none') + '"><span>' + label + '</span><b>' + text + '</b></div>';
  const stats = '<aside class="wow-stats"><h3>Attributes</h3>'
    + stat('Health', 1, state.hp + ' / ' + state.maxHp) + stat('Gear health', gearStat('health'), '+' + gearStat('health'))
    + '<h3>Offense</h3>' + stat('Attack damage', gearStat('attack'), '+' + gearStat('attack')) + stat('Elemental damage', gearStat('elemental'), '+' + gearStat('elemental')) + stat('Pierce', gearStat('pierce'), gearStat('pierce'))
    + '<h3>Defense</h3>' + stat('Armor', gearStat('armor'), '+' + gearStat('armor')) + stat('Free cleanses', gearStat('cleanse'), gearStat('cleanse') + ' / fight') + '</aside>';
  // Round 199: only gear you have found is listed.
  const cells = bag.map(g => '<button type="button" class="wow-bag-item q-' + gearQuality(g) + '" data-gear-item="' + g + '" draggable="true" aria-label="Wear ' + gearEsc(GEAR[g].name) + '"><img src="' + gearArtPath(g) + '" alt=""></button>');
  while (cells.length < GEAR_BAG_SLOTS) cells.push('<span class="wow-bag-cell"></span>');
  const bagNote = owned.length ? (bag.length ? 'Click a piece to wear it, or drag it onto its slot.' : 'Everything you have found is worn.') : 'No gear found yet. Each mini-boss guards a piece.';
  openMenu('<div class="eyebrow">EQUIPMENT · GEAR</div><h1>Gear</h1>'
    + '<div class="wow-sheet"><div class="wow-paper">' + side('left')
    + '<div class="wow-model"><div class="wow-hero" role="img" aria-label="Your hero as he is dressed">' + gearModel() + '</div>'
    + '<div class="wow-turn"><button type="button" data-gear-turn="1" aria-label="Turn left">⟲</button><button type="button" data-gear-turn="-1" aria-label="Turn right">⟳</button></div>'
    + '<div class="wow-level">Level ' + (state.playerLevel || 1) + ' · ' + worn.length + ' / ' + GEAR_SLOTS.length + ' worn</div>'
    + '<label class="wow-helm-toggle"><input type="checkbox" id="gearShowHelm"' + (state.hideHelm ? '' : ' checked') + '> Show helm</label></div>'
    + side('right') + '</div>' + stats + '</div>'
    + '<p class="wow-hint">Each world has two pieces, one with each mini-boss, and a helm from its final boss; bosses fought again sometimes drop a radiant copy. Click a slot to choose what to wear.</p>'
    + '<h2 class="wow-bags-h">Gear collection</h2><div class="wow-bags" id="gearBags">' + cells.join('') + '</div><p class="wow-bag-note">' + bagNote + '</p>'
    + '<div id="gearTip" class="wow-tip" hidden></div><div id="gearFlyout" class="wow-flyout" hidden></div>'
    + '<p><button id="gearClose" class="primary">Close</button></p>');
  gearWire();
}
function gearWire() {
  const tip = $('gearTip'), fly = $('gearFlyout'); if (!tip || !document.querySelectorAll) return;
  const hideTip = () => { tip.hidden = true; };
  const place = (box, el) => { const r = el.getBoundingClientRect(), w = box.offsetWidth, h = box.offsetHeight, vw = innerWidth, vh = innerHeight;
    let x = r.right + 8; if (x + w > vw - 8) x = Math.max(8, r.left - w - 8); let y = Math.min(Math.max(8, r.top), vh - h - 8);
    box.style.left = x + 'px'; box.style.top = Math.max(8, y) + 'px'; };
  const showTip = el => { const id = el.dataset.gearItem; if (!id || !GEAR[id]) return;
    const inBag = el.classList.contains('wow-bag-item'), cur = inBag && state.gear[GEAR[id].slot];
    tip.innerHTML = '<div class="wt-box">' + gearTooltip(id) + (inBag ? '<div class="wt-hint">Click to wear</div>' : '') + '</div>' + (cur ? '<div class="wt-box wt-compare">' + gearTooltip(cur, 'Currently equipped') + '</div>' : '');
    tip.hidden = false; place(tip, el); };
  const equip = (slot, id) => { equipGear(slot, id); fly.hidden = true; hideTip(); showGear(); };
  document.querySelectorAll('#menuModal [data-gear-item]').forEach(el => {
    el.onmouseenter = el.onfocus = () => showTip(el); el.onmouseleave = el.onblur = hideTip;
    el.ondragstart = e => { hideTip(); e.dataTransfer.setData('text/plain', el.dataset.gearItem); e.dataTransfer.effectAllowed = 'move'; };
  });
  document.querySelectorAll('#menuModal .wow-bag-item').forEach(el => { el.onclick = () => { const id = el.dataset.gearItem; equip(GEAR[id].slot, id); }; });
  document.querySelectorAll('#menuModal [data-gear-slot]').forEach(el => {
    const slot = el.dataset.gearSlot;
    el.onclick = () => { hideTip(); if (!fly.hidden && fly.dataset.slot === slot) { fly.hidden = true; return; }
      const id = state.gear[slot], opts = Object.keys(GEAR).filter(g => GEAR[g].slot === slot && ownsGear(g) && g !== id);
      fly.dataset.slot = slot;
      fly.innerHTML = '<div class="wf-title">' + GEAR_SLOT_ICONS[slot] + ' ' + GEAR_SLOT_NAMES[slot] + '</div>'
        + (opts.map(g => '<button type="button" class="wf-item" data-gear-pick="' + g + '"><img src="' + gearArtPath(g) + '" alt=""><span><b class="q-' + gearQuality(g) + '">' + gearEsc(GEAR[g].name) + '</b><small>' + gearEsc(GEAR_STATS[GEAR[g].stat](GEAR[g].value)) + '</small></span></button>').join('')
          || '<p class="wf-none">Nothing else found for this slot.</p>')
        + (id ? '<button type="button" class="wf-remove" data-gear-pick="">Take off ' + gearEsc(GEAR[id].name) + '</button>' : '');
      fly.hidden = false; place(fly, el);
      fly.querySelectorAll('[data-gear-pick]').forEach(b => { b.onclick = () => equip(slot, b.dataset.gearPick); }); };
    el.ondragover = e => { const id = e.dataTransfer && [...e.dataTransfer.types].includes('text/plain') ? 1 : 0; if (id) { e.preventDefault(); el.classList.add('drop'); } };
    el.ondragleave = () => el.classList.remove('drop');
    el.ondrop = e => { e.preventDefault(); el.classList.remove('drop'); const id = e.dataTransfer.getData('text/plain'); if (GEAR[id] && GEAR[id].slot === slot) equip(slot, id); else toast('That piece goes in the ' + (GEAR[id] ? GEAR_SLOT_NAMES[GEAR[id].slot] : '') + ' slot.'); };
  });
  const helm = $('gearShowHelm'); if (helm) helm.onchange = () => { setHelmShown(helm.checked); showGear(); }; // (Round 663)
  const bags = $('gearBags'); if (bags) { bags.ondragover = e => e.preventDefault();
    bags.ondrop = e => { e.preventDefault(); const id = e.dataTransfer.getData('text/plain'); if (GEAR[id] && state.gear[GEAR[id].slot] === id) equip(GEAR[id].slot, ''); }; }
  document.querySelectorAll('#menuModal [data-gear-turn]').forEach(b => { b.onclick = () => {
    const order = [0, 1, 3, 2]; gearFacing = order[(order.indexOf(gearFacing) + Number(b.dataset.gearTurn) + 4) % 4];
    const hero = document.querySelector('#menuModal .wow-hero'); if (hero) hero.innerHTML = gearModel(); }; });
  const modal = $('menuModal'); if (modal) { modal.onscroll = () => { hideTip(); fly.hidden = true; };
    modal.onclick = e => { if (!fly.hidden && !e.target.closest('.wow-flyout,[data-gear-slot]')) fly.hidden = true; }; }
  const close = $('gearClose'); if (close) close.onclick = closeMenu;
}
if (typeof document !== 'undefined' && document.createElement) {
  const nav = $('nav'), btn = document.createElement('button'); btn.id = 'gearBtn'; btn.textContent = 'Gear'; btn.onclick = showGear;
  const device = nav && nav.querySelectorAll ? [...nav.querySelectorAll('button')].find(x => x.textContent === 'Aetherlink') : null;
  if (device && device.before) device.before(btn); else if (nav && nav.append) nav.append(btn);
  const style = document.createElement('style');
  style.textContent =
    // (Round 629: the WoW-style character pane; quality colours as WoW's: uncommon green, rare blue, epic purple, legendary orange)
    '.q-uncommon{color:#1eff00}.q-rare{color:#2f8fff}.q-epic{color:#b65cff}.q-legendary{color:#ff8000}'
    + '.wow-sheet{display:grid;grid-template-columns:minmax(0,1fr) 210px;gap:12px;align-items:start}'
    + '.wow-paper{display:grid;grid-template-columns:minmax(0,1fr) 190px minmax(0,1fr);gap:10px;padding:14px;border:2px solid #6b5a33;border-radius:8px;background:radial-gradient(ellipse at 50% 45%,#2b2a2e 0,#141318 70%);box-shadow:inset 0 0 0 1px #000,inset 0 0 40px #000c}'
    + '.wow-col{display:flex;flex-direction:column;gap:8px}.wow-right{align-items:stretch}'
    + '.wow-slot{display:flex;align-items:center;gap:8px;min-height:58px;padding:4px;margin:0;background:transparent;border:0;color:#ddd;text-align:left;cursor:pointer;font:600 12px/1.2 system-ui}'
    + '.wow-right .wow-slot{flex-direction:row-reverse;text-align:right}'
    + '.wow-slot:hover,.wow-slot:focus,.wow-slot:active{background:linear-gradient(90deg,#ffd86b14,transparent)!important;border:0!important;box-shadow:none!important;transform:none!important}.wow-right .wow-slot:hover,.wow-right .wow-slot:focus{background:linear-gradient(270deg,#ffd86b14,transparent)!important}'
    + '.wow-slot img,.wow-slot-icon{width:50px;height:50px;flex:0 0 50px;border-radius:5px;background:#0c0b10;border:2px solid #555;box-shadow:inset 0 0 8px #000,0 0 0 1px #000;object-fit:contain}'
    + '.wow-slot-icon{display:grid;place-items:center;font-size:22px;opacity:.35;filter:grayscale(1)}'
    + '.wow-slot.q-uncommon img{border-color:#1eff00}.wow-slot.q-rare img{border-color:#2f8fff}.wow-slot.q-epic img{border-color:#b65cff}.wow-slot.q-legendary img{border-color:#ff8000}'
    + '.wow-slot:hover img,.wow-slot:hover .wow-slot-icon,.wow-slot:focus-visible img,.wow-slot.drop img,.wow-slot.drop .wow-slot-icon{box-shadow:0 0 10px #ffd86b,inset 0 0 8px #000;outline:none}'
    + '.wow-slot-label{min-width:0;overflow:hidden}.wow-slot-label b{display:block;font-size:12px}.wow-slot-label i{color:#8c8577;font-style:normal}'
    + '.wow-model{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px}'
    + '.wow-hero{position:relative;width:180px;height:180px}.wow-layer{position:absolute;inset:0;background-size:900% 400%;background-repeat:no-repeat;image-rendering:auto}'
    + '.wow-turn{display:flex;gap:8px}.wow-turn button{width:34px;height:30px;padding:0;margin:0;font-size:16px;background:#2a2418;border:1px solid #8a7340;color:#f0d78c;border-radius:4px}'
    + '.wow-level{font:600 12px system-ui;color:#f0d78c}'
    + '.wow-stats{padding:10px 12px;border:2px solid #6b5a33;border-radius:8px;background:#141318;font:12px system-ui}.wow-stats h3{margin:8px 0 4px;font:700 12px system-ui;color:#f0d78c;border-bottom:1px solid #3d3522;padding-bottom:3px}.wow-stats h3:first-child{margin-top:0}'
    + '.wow-stat{display:flex;justify-content:space-between;gap:8px;padding:2px 0;color:#e8e8e8}.wow-stat b{color:#1eff00}.wow-stat.none b{color:#777}.wow-stat:first-of-type b{color:#fff}'
    + '.wow-hint,.wow-bag-note{font-size:12px;color:#b9b2a0;margin:8px 0}'
    + '.wow-bags{display:grid;grid-template-columns:repeat(8,48px);gap:5px;padding:10px;width:max-content;max-width:100%;border:2px solid #6b5a33;border-radius:8px;background:#141318}'
    + '.wow-bag-cell,.wow-bag-item{width:48px;height:48px;border-radius:5px;background:#0c0b10;border:2px solid #2c2a30;box-shadow:inset 0 0 8px #000;padding:0;margin:0}'
    + '.wow-bag-item{cursor:pointer}.wow-bag-item img{width:100%;height:100%;object-fit:contain}.wow-bag-item.q-uncommon{border-color:#1eff00}.wow-bag-item.q-rare{border-color:#2f8fff}.wow-bag-item.q-epic{border-color:#b65cff}.wow-bag-item.q-legendary{border-color:#ff8000}.wow-bag-item:hover{box-shadow:0 0 10px #ffd86b}'
    + '.wow-tip{position:fixed;z-index:200;display:flex;gap:6px;align-items:flex-start;pointer-events:none}.wow-tip[hidden]{display:none}'
    + '.wt-box{width:250px;padding:8px 10px;background:#070b18f2;border:1px solid #8c8c8c;border-radius:4px;box-shadow:0 4px 18px #000;font:12px/1.35 system-ui;color:#fff}'
    + '.wt-head{color:#9d9d9d;margin-bottom:3px}.wt-name{font:700 14px system-ui}.wt-bind,.wt-row{color:#fff}.wt-row{display:flex;justify-content:space-between}.wt-stat{color:#fff;margin-top:2px}'
    + '.wt-equip{color:#1eff00;margin-top:4px}.wt-set{color:#ffd100;margin-top:6px}.wt-set-piece{color:#9d9d9d;padding-left:10px}.wt-set-piece.have{color:#ffff98}.wt-set-bonus{color:#9d9d9d;margin-top:3px}.wt-set-bonus.on{color:#1eff00}'
    + '.wt-from{color:#ffd100;margin-top:6px;font-style:italic}.wt-hint{color:#1eff00;margin-top:6px;font-size:11px}'
    + '.wow-flyout{position:fixed;z-index:190;width:240px;padding:6px;background:#100f14f5;border:2px solid #8a7340;border-radius:6px;box-shadow:0 6px 24px #000}.wow-flyout[hidden]{display:none}'
    + '.wf-title{font:700 12px system-ui;color:#f0d78c;padding:2px 4px 6px}.wf-item{display:flex;gap:8px;align-items:center;width:100%;margin:0 0 4px;padding:4px;background:#1b1a20;border:1px solid #333;border-radius:4px;text-align:left;color:#ddd}'
    + '.wf-item:hover{border-color:#ffd86b}.wf-item img{width:36px;height:36px;object-fit:contain;border:1px solid #555;border-radius:3px;background:#0c0b10}.wf-item span{display:flex;flex-direction:column;font:12px system-ui}.wf-item small{color:#ccc}'
    + '.wf-remove{width:100%;margin:2px 0 0;padding:5px;font-size:12px;background:#2a1414;border:1px solid #7a3a3a;color:#ffb0a0;border-radius:4px}.wf-none{margin:4px;font-size:12px;color:#9d9d9d}'
    + '@media(max-width:760px){.wow-sheet{grid-template-columns:1fr}.wow-paper{grid-template-columns:minmax(0,1fr) 120px minmax(0,1fr);padding:8px;gap:4px}.wow-hero{width:120px;height:120px}.wow-slot-label{display:none}.wow-slot{justify-content:center;min-height:52px}.wow-bags{grid-template-columns:repeat(6,44px)}.wow-bag-cell,.wow-bag-item{width:44px;height:44px}}'
    + '#world .relic.gear-relic{width:36px!important;height:36px!important;padding:0;background:#0b1a26cc;display:grid;place-items:center}#world .relic.gear-relic img{width:30px;height:30px;object-fit:contain}'
    + '.gear-cleanse{margin:6px 0;border-color:#9fe0a0!important;color:#dcffcf!important}';
  document.head.append(style);
}
ensureGear();

// Round 571: beating a world's final boss gives its helmet (worn at once if the head is bare)
const GEAR_ELITE_DROP = 0.06;
if (typeof winBattle === 'function') { const winBattleBeforeHelmet = winBattle;
  winBattle = function () { const b = state && state.battle, r = winBattleBeforeHelmet.apply(this, arguments);
    try { const giveHelmet = w => { const id = Object.keys(GEAR).find(g => GEAR[g].bossDrop && !GEAR[g].radiant && GEAR[g].world === w); if (!id || state.relics.includes(id)) return; return id; };
      // (owner: "if we need more bosses add small chance for elite enemy to drop gear"): an elite has a small chance to drop its
      // world's helmet early; never a door piece, so the mini-bosses stay the way to the boss door
      // Round 645: a mini-boss drops its gear piece (first win only; a rematch finds it owned)
      if (b && b.enemy && b.enemy.boss && b.phase === 'reward') { const gid = gearDropOf(b.id), line = gid && grantGear(gid); if (line) { b.gearDrop = gid; (b.gearWon = b.gearWon || []).push(gid); (b.special = b.special || []).push('⚙ ' + line); toast(line); save(); } }
      if (b && b.enemy && b.enemy.elite && !b.enemy.boss && Math.random() < GEAR_ELITE_DROP) { const w = typeof activeRegion === 'string' ? activeRegion : state.region, id = giveHelmet(w);
        if (id) { state.relics.push(id); (b.gearWon = b.gearWon || []).push(id); ensureGear(); const wear = !state.gear.helmet; if (wear) state.gear.helmet = id; syncTalentVitals(false); toast('The elite dropped the ' + GEAR[id].name + ': ' + gearText(id) + '. ' + (wear ? 'You put it on.' : 'Open Gear to wear it.')); save(); } }
      if (b && b.enemy && b.enemy.boss && typeof WORLD_BOSS_ROOMS === 'object') for (const [w, room] of Object.entries(WORLD_BOSS_ROOMS)) if (room && room[1] === b.id) {
      const id = giveHelmet(w);
      if (id) { state.relics.push(id); (b.gearWon = b.gearWon || []).push(id); ensureGear(); const wear = !state.gear.helmet; if (wear) state.gear.helmet = id; syncTalentVitals(false);
        toast(GEAR[id].name + ' won: ' + gearText(id) + '. ' + (wear ? 'You put it on.' : 'Open Gear to wear it.')); save(); } } } catch (e) {}
    return r; }; }

// Round 657 (owner: "gear should show up next to cards when aquired as loot, put a card sized border around it and place the gear
// front facing graphic inside"): each piece a battle gave (b.gearWon: a mini-boss's piece, a boss's or an elite's helm) shows on the
// victory screen beside the loot cards, as a card-sized tile in its quality colour with its front view (the worn look's idle,
// facing-the-camera frame; retired in Round 779, every piece has a loot picture; the gear icon where none exists).
// Round 658: ChatGPT's clean, uncropped loot pictures (CHATGPT-NOTES.md) go in assets/items/gear-loot/<look>.png and are listed in
// GEAR_LOOT_PICS; a look listed there is shown from its loot picture instead of the cut-out front frame.
const GEAR_LOOT_PICS = [
  'neon-helm',
  'sunforged-helm',
  'galecrest-helm',
  'thornward-helm',
  'stormcaller-helm',
  'chronoguard-helm',
  'cyber-chest',
  'cyber-pants',
  'cyber-boots',
  'cyber-gloves',
  'cyber-belt',
  'stormglass-belt'
];
// Round 779: a loot picture belongs to its items, not to a worn look: the looks cut for an earlier hero were removed from the game
// (the hero is drawn without them until ChatGPT redraws them), but their loot pictures still show the pieces.
const GEAR_LOOT_ITEMS = {
  'cyber-chest': ['sunwovenShirt', 'timewornShirt'], 'cyber-pants': ['galeweavePants', 'mossweavePants'],
  'cyber-gloves': ['ember', 'thornhideGloves', 'tempestGloves'], 'cyber-belt': ['scarabBelt', 'hourglassBelt'], 'stormglass-belt': ['stormglassBelt']
};
function gearFrontArt(id) {
  const look = (typeof HERO_WEAR_DATA === 'object' ? Object.keys(HERO_WEAR_DATA).find(n => (HERO_WEAR_DATA[n].items || []).includes(id)) : null)
    || Object.keys(GEAR_LOOT_ITEMS).find(n => GEAR_LOOT_ITEMS[n].includes(id));
  return look && GEAR_LOOT_PICS.includes(look) ? 'assets/items/gear-loot/' + look + '.png?v=658' : gearArtPath(id);
}
function gearCardElement(id) {
  const g = GEAR[id], wrap = document.createElement('div'); wrap.className = 'card-wrap gear-card-wrap';
  const b = document.createElement('button'); b.className = 'card gear-card q-' + gearQuality(id); b.disabled = true;
  b.setAttribute('aria-label', g.name + ', ' + GEAR_SLOT_NAMES[g.slot]);
  b.innerHTML = '<div class="gear-card-slot">' + GEAR_SLOT_ICONS[g.slot] + ' ' + GEAR_SLOT_NAMES[g.slot].toUpperCase() + '</div><h3>' + gearEsc(g.name) + '</h3>'
    + '<div class="gear-card-art"><img src="' + gearFrontArt(id) + '" alt=""></div><p class="gear-card-text">' + gearEsc(gearText(id)) + '</p>'
    + '<div class="gear-card-foot">' + (state.gear && state.gear[g.slot] === id ? 'Worn' : 'In your bags') + '</div>';
  wrap.append(b); return wrap;
}
if (typeof renderBattle === 'function') {
  const renderBattleBeforeGearCards = renderBattle;
  renderBattle = function () {
    const r = renderBattleBeforeGearCards.apply(this, arguments);
    try {
      const b = state && state.battle, won = b && b.phase === 'reward' ? (b.gearWon || []).filter(id => GEAR[id]) : [];
      if (!won.length || typeof document === 'undefined' || !document.createElement) return r;
      // beside the loot cards once there are any; before the chest is opened, in a row of its own above its button
      let host = $('randomReward') || $('gearReward');
      if (!host) {
        const m = $('battleModal'), offers = $('cardOffers'), chest = $('openChest'), at = chest && chest.closest ? chest.closest('p') || chest : null;
        host = document.createElement('div'); host.id = 'gearReward'; host.className = 'cards';
        if (offers && offers.after) offers.after(host); else if (at && at.before) at.before(host); else if (m && m.append) m.append(host); else return r;
      }
      if (host.querySelector && host.querySelector('.gear-card')) return r;
      for (const id of won) host.append(gearCardElement(id));
    } catch (e) { /* cosmetic only */ }
    return r;
  };
}
if (typeof document !== 'undefined' && document.createElement && document.head) {
  const st = document.createElement('style');
  st.textContent = '.card.gear-card{display:flex;flex-direction:column;align-items:center;text-align:center;padding:12px 10px 10px;background:linear-gradient(160deg,#1b2f40,#0d1823);color:#e9f2f5}'
    + '.card.gear-card .gear-card-slot{font-size:10px;letter-spacing:.08em;color:#9fc6d4;align-self:flex-start}'
    + '.card.gear-card h3{margin:4px 0 6px;font-size:16px;line-height:1.15}'
    + '.card.gear-card .gear-card-art{flex:1;width:100%;min-height:130px;display:grid;place-items:center;border-radius:8px;background:radial-gradient(circle at 50% 45%,#2c4a5e,#0b151e 70%)}'
    + '.card.gear-card .gear-card-art img{width:84%;height:118px;object-fit:contain;filter:drop-shadow(0 3px 6px #000a)}'
    + '.card.gear-card .gear-card-text{margin:8px 0 4px;font-size:12px;line-height:1.3}'
    + '.card.gear-card .gear-card-foot{font-size:11px;color:#9fc6d4}#gearReward{display:flex;justify-content:center;gap:14px;margin:10px 0 16px}'
    + '#gearReward .card.gear-card:disabled,#randomReward .card.gear-card:disabled{opacity:1;cursor:default;filter:none}'
    + '.card.gear-card.q-uncommon{border-color:#1eff00}.card.gear-card.q-rare{border-color:#2f8fff}.card.gear-card.q-epic{border-color:#b65cff}.card.gear-card.q-legendary{border-color:#ff8000}'
    + '.card.gear-card.q-uncommon h3{color:#1eff00}.card.gear-card.q-rare h3{color:#2f8fff}.card.gear-card.q-epic h3{color:#b65cff}.card.gear-card.q-legendary h3{color:#ff8000}';
  document.head.append(st);
}
