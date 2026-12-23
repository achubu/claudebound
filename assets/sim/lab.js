// Round 182: the Difficulty lab. Shared by tests/balance-sim.cjs, tests/difficulty-report.cjs
// (Node) and the compendium (browser), so all three measure the same thing: real battles
// through the game's own engine, played by the bot in assets/sim/bot.js, at "fair fight"
// settings (player level = enemy level, talent points spent up to that level, card level
// growing with player level, and the bosses, side cards and gear a player has by then).
// Not loaded by the game itself.
const SIM_TARGET = { zone: [24, 100], mini: [27, 40], boss: [18, 29] }; // Round 44: afflictions + side deck. Round 288: 20% lower (owner)
// Round 183: Neon Aftermath's final boss aims at about 40% like its mini-bosses (owner request).
const SIM_TARGET_BY_WORLD = { city: { boss: [27, 40] } };
// 16 builds: the 4 original archetypes plus 4 per tree covering every Round 40 talent path.
// Each ends with a spill list so no point is wasted.
const SIM_SPILL = [['plating', 5], ['jammer', 5], ['amplifier', 5], ['vitality', 5], ['edge', 5], ['quickdraw', 2], ['capacitor', 1], ['overcharge', 1], ['recovery', 3], ['deckMatrix', 4]];
// 16 builds: the 4 original archetypes plus 4 per tree covering every
// Round 40 talent path. Each ends with a spill list so no point is wasted.
let SIM_BUILDS = {
  'Old·Surge': [["powerCore",1],["amplifier",5],["edge",5],["overcharge",1],["weakenCore",1],["retainCore",1],["plating",5],["jammer",5],["vitality",5],["plating",5],["jammer",5],["amplifier",5],["vitality",5],["edge",5],["quickdraw",2],["capacitor",1],["overcharge",1],["recovery",3],["deckMatrix",4],["weakenCore",1],["powerCore",1],["retainCore",1]],
  'Old·Disrupt': [["weakenCore",1],["jammer",5],["quickdraw",2],["capacitor",1],["retainCore",1],["powerCore",1],["plating",5],["amplifier",5],["vitality",5],["plating",5],["jammer",5],["amplifier",5],["vitality",5],["edge",5],["quickdraw",2],["capacitor",1],["overcharge",1],["recovery",3],["deckMatrix",4],["weakenCore",1],["powerCore",1],["retainCore",1]],
  'Old·Resolve': [["retainCore",1],["plating",5],["vitality",5],["recovery",3],["weakenCore",1],["powerCore",1],["jammer",5],["amplifier",5],["plating",5],["jammer",5],["amplifier",5],["vitality",5],["edge",5],["quickdraw",2],["capacitor",1],["overcharge",1],["recovery",3],["deckMatrix",4],["weakenCore",1],["powerCore",1],["retainCore",1]],
  'Old·Hybrid': [["weakenCore",1],["retainCore",1],["powerCore",1],["plating",2],["jammer",2],["amplifier",2],["plating",5],["jammer",5],["amplifier",5],["vitality",5],["plating",5],["jammer",5],["amplifier",5],["vitality",5],["edge",5],["quickdraw",2],["capacitor",1],["overcharge",1],["recovery",3],["deckMatrix",4],["weakenCore",1],["powerCore",1],["retainCore",1]],
  'S·Crit': [["powerCore",1],["critical",5],["lethal",2],["amplifier",3],["adrenaline",1],["amplifier",5],["edge",5],["executioner",1],["retainCore",1],["plating",5],["vitality",5],["plating",5],["jammer",5],["amplifier",5],["vitality",5],["edge",5],["quickdraw",2],["capacitor",1],["overcharge",1],["recovery",3],["deckMatrix",4],["weakenCore",1],["powerCore",1],["retainCore",1]],
  'S·Elemental': [["attunement",3],["kindle",2],["powerCore",1],["amplifier",3],["weakpoint",2],["sunder",2],["amplifier",5],["edge",5],["stormcaller",1],["retainCore",1],["plating",5],["plating",5],["jammer",5],["amplifier",5],["vitality",5],["edge",5],["quickdraw",2],["capacitor",1],["overcharge",1],["recovery",3],["deckMatrix",4],["weakenCore",1],["powerCore",1],["retainCore",1]],
  'S·Momentum': [["powerCore",1],["amplifier",3],["edge",2],["momentum",2],["sunder",2],["amplifier",5],["edge",5],["flurry",1],["shatterpoint",1],["retainCore",1],["plating",5],["plating",5],["jammer",5],["amplifier",5],["vitality",5],["edge",5],["quickdraw",2],["capacitor",1],["overcharge",1],["recovery",3],["deckMatrix",4],["weakenCore",1],["powerCore",1],["retainCore",1]],
  'S·Sunder': [["sunder",2],["powerCore",1],["amplifier",5],["edge",3],["shatterpoint",1],["momentum",2],["retainCore",1],["plating",5],["vitality",5],["plating",5],["jammer",5],["amplifier",5],["vitality",5],["edge",5],["quickdraw",2],["capacitor",1],["overcharge",1],["recovery",3],["deckMatrix",4],["weakenCore",1],["powerCore",1],["retainCore",1]],
  'D·Library': [["weakenCore",1],["jammer",3],["deckMatrix",4],["quickdraw",2],["silence",1],["replication",2],["dominion",1],["capacitor",1],["jammer",5],["suppression",3],["retainCore",1],["plating",5],["plating",5],["jammer",5],["amplifier",5],["vitality",5],["edge",5],["quickdraw",2],["capacitor",1],["overcharge",1],["recovery",3],["deckMatrix",4],["weakenCore",1],["powerCore",1],["retainCore",1]],
  'D·Draw': [["weakenCore",1],["jammer",3],["quickdraw",2],["foresight",1],["deckMatrix",2],["cycle",3],["battery",1],["capacitor",1],["jammer",5],["retainCore",1],["plating",5],["plating",5],["jammer",5],["amplifier",5],["vitality",5],["edge",5],["quickdraw",2],["capacitor",1],["overcharge",1],["recovery",3],["deckMatrix",4],["weakenCore",1],["powerCore",1],["retainCore",1]],
  'D·Prism': [["counterWeave",2],["resonance",1],["reflux",2],["weakenCore",1],["jammer",3],["counterWeave",3],["quickdraw",2],["capacitor",1],["jammer",5],["nullField",1],["retainCore",1],["plating",5],["plating",5],["jammer",5],["amplifier",5],["vitality",5],["edge",5],["quickdraw",2],["capacitor",1],["overcharge",1],["recovery",3],["deckMatrix",4],["weakenCore",1],["powerCore",1],["retainCore",1]],
  'D·Energy': [["weakenCore",1],["jammer",5],["quickdraw",2],["deckMatrix",2],["capacitor",1],["overload",1],["battery",1],["deckMatrix",4],["retainCore",1],["plating",5],["plating",5],["jammer",5],["amplifier",5],["vitality",5],["edge",5],["quickdraw",2],["capacitor",1],["overcharge",1],["recovery",3],["deckMatrix",4],["weakenCore",1],["powerCore",1],["retainCore",1]],
  'R·Thorns': [["bulwark",3],["retainCore",1],["thorns",3],["plating",5],["fortress",1],["vitality",5],["unbreakable",1],["weakenCore",1],["jammer",5],["plating",5],["jammer",5],["amplifier",5],["vitality",5],["edge",5],["quickdraw",2],["capacitor",1],["overcharge",1],["recovery",3],["deckMatrix",4],["weakenCore",1],["powerCore",1],["retainCore",1]],
  'R·Leech': [["retainCore",1],["plating",3],["vitality",1],["leech",3],["secondWind",1],["vitality",5],["plating",5],["undying",1],["recovery",3],["plating",5],["jammer",5],["amplifier",5],["vitality",5],["edge",5],["quickdraw",2],["capacitor",1],["overcharge",1],["recovery",3],["deckMatrix",4],["weakenCore",1],["powerCore",1],["retainCore",1]],
  'R·Retain': [["retainCore",1],["preparation",1],["recall",3],["plating",3],["steadyMind",1],["plating",5],["vitality",5],["bulwark",3],["leech",2],["plating",5],["jammer",5],["amplifier",5],["vitality",5],["edge",5],["quickdraw",2],["capacitor",1],["overcharge",1],["recovery",3],["deckMatrix",4],["weakenCore",1],["powerCore",1],["retainCore",1]],
  'R·Fortress': [["retainCore",1],["bulwark",3],["thorns",1],["plating",3],["fortress",1],["plating",5],["unbreakable",1],["vitality",5],["recovery",3],["plating",5],["jammer",5],["amplifier",5],["vitality",5],["edge",5],["quickdraw",2],["capacitor",1],["overcharge",1],["recovery",3],["deckMatrix",4],["weakenCore",1],["powerCore",1],["retainCore",1]]
};
// Round 827 (Round 826 found the plans spent only 39 of 59 points, so the last two worlds were tuned for a player missing up
// to 15 talents): every plan ends with every talent at its maximum, in tree order, so no point is ever left unspent.
const SIM_FILL = Object.values(TALENT_BRANCHES).flatMap(b => b.nodes).map(n => [n.id, n.max]);
for (const k of Object.keys(SIM_BUILDS)) SIM_BUILDS[k] = SIM_BUILDS[k].concat(SIM_FILL);
const simCardLevelFor = L => Math.min(3, Math.floor((L - 1) / 6));
// Round 831 (owner: test with everything a player has: level, talents, Aetherlink crystals, gear, card upgrades, Shards spent on
// upgrades): what a player who clears each world has on arriving and on leaving it, measured by tests/full-campaign.cjs
// (START=all: every fight won once, every object visited, Shards spent on card upgrades, crystals slotted). cardLevel is the
// active deck's average card level; crystals are the Aetherlink crystals owned (type:rarity). Between arriving and leaving the
// lab takes the arrival kit plus the share of the way through the world's levels.
const SIM_KIT = { // tests/full-campaign.cjs START=all, seeds 77, 1 and 9 (Round 831)
  city: {"levels":[1,9],"in":{"cardLevel":0,"crystals":[]},"out":{"cardLevel":1.96,"crystals":["capacity:uncommon","foresight:uncommon"]}},
  elaris: {"levels":[10,18],"in":{"cardLevel":1.96,"crystals":["capacity:uncommon","foresight:uncommon"]},"out":{"cardLevel":2.06,"crystals":["capacity:uncommon","foresight:uncommon","aegis:epic","assault:uncommon","disrupt:uncommon"]}},
  sky: {"levels":[19,27],"in":{"cardLevel":2.06,"crystals":["capacity:uncommon","foresight:uncommon","aegis:epic","assault:uncommon","disrupt:uncommon"]},"out":{"cardLevel":1.91,"crystals":["assault:uncommon","foresight:uncommon","aegis:uncommon","glimpse:uncommon","disrupt:uncommon","foresight:uncommon"]}},
  wilds: {"levels":[28,36],"in":{"cardLevel":1.91,"crystals":["assault:uncommon","foresight:uncommon","aegis:uncommon","glimpse:uncommon","disrupt:uncommon","foresight:uncommon"]},"out":{"cardLevel":1.36,"crystals":["assault:uncommon","foresight:uncommon","aegis:uncommon","glimpse:uncommon","disrupt:uncommon","foresight:uncommon","glimpse:uncommon"]}},
  vespera: {"levels":[37,45],"in":{"cardLevel":1.36,"crystals":["assault:uncommon","foresight:uncommon","aegis:uncommon","glimpse:uncommon","disrupt:uncommon","foresight:uncommon","glimpse:uncommon"]},"out":{"cardLevel":1.36,"crystals":["assault:uncommon","foresight:uncommon","aegis:uncommon","glimpse:uncommon","disrupt:uncommon","foresight:uncommon","glimpse:uncommon","assault:uncommon","veto:uncommon"]}},
  chronospire: {"levels":[46,54],"in":{"cardLevel":1.36,"crystals":["assault:uncommon","foresight:uncommon","aegis:uncommon","glimpse:uncommon","disrupt:uncommon","foresight:uncommon","glimpse:uncommon","assault:uncommon","veto:uncommon"]},"out":{"cardLevel":1.78,"crystals":["assault:uncommon","foresight:uncommon","aegis:uncommon","glimpse:uncommon","disrupt:uncommon","foresight:uncommon","glimpse:uncommon","assault:uncommon","veto:uncommon","aegis:uncommon","glimpse:uncommon","veto:uncommon","foresight:uncommon"]}}
};
function simKitFor(region, L) {
  const k = SIM_KIT[region]; if (!k) return null;
  const [lo, hi] = k.levels || [L, L], f = hi > lo ? Math.max(0, Math.min(1, (L - lo) / (hi - lo))) : 0;
  const n = Math.round(k.in.crystals.length + f * (k.out.crystals.length - k.in.crystals.length));
  return { cardLevel: k.in.cardLevel + f * (k.out.cardLevel - k.in.cardLevel), crystals: k.out.crystals.slice(0, Math.max(k.in.crystals.length, n)) };
}
// A deck's card levels for an average level: that many cards a level higher, best cards first.
function simDeckLevels(cards, avg) { const base = Math.floor(avg), up = Math.round((avg - base) * cards.length); cards.forEach((c, i) => { c.level = Math.min(3, base + (i < up ? 1 : 0)); }); }
// The Aetherlink's sockets filled as tests/full-campaign.cjs fills them: one ability (Veto first against a boss), then the best stat crystals.
function simSlotCrystals(list, boss) {
  if (!state.device || typeof deviceSlots !== 'function') return;
  state.device.crystals = []; state.device.next = 1;
  for (const s of list) { const [type, rarity] = s.split(':'); if (!CRYSTALS[type]) continue; const c = rollUpgradeCrystal(type, 0); c.rarity = rarity; state.device.crystals.push(c); }
  const all = state.device.crystals, R = { epic: 3, rare: 2, uncommon: 1 }, T = { assault: 3, aegis: 2, capacity: 1 }, pick = [];
  for (const t of boss ? ['veto', 'disrupt', 'foresight'] : ['disrupt', 'foresight']) { const c = all.find(x => x.type === t); if (c) { pick.push(c); break; } }
  for (const c of all.filter(c => !CRYSTALS[c.type].ability).sort((a, b) => R[b.rarity] - R[a.rarity] || T[b.type] - T[a.type])) pick.push(c);
  const n = deviceSlots(); state.device.slots = [0, 1, 2, 3, 4].map(i => i < n && pick[i] ? pick[i].uid : null);
}
// Round 49: decks include the new cards a player would pick from card rewards
// (basic = the pre-Round-49 decks, for comparison).
// Round 185: the two mechanic cards a player gets on arriving in a world (Neon Aftermath: after
// the first win) join the deck only when it has room, as in the game, so they go last.
function simDeckFor(region, L, basic = false) {
  const base = simBaseDeck(region, L, basic), m = !basic && typeof WORLD_MECHANICS === 'object' && WORLD_MECHANICS[region];
  return m && !(region === 'city' && L <= 1) ? [...base, ...m.gift] : base;
}
// Round 253: each world's deck is the one a player would hold there: that world's strongest attacks
// and Block, a Prismatic Counter and a heal, topped up with the best cards of the worlds before.
// (Before, the later worlds played mostly Neon Aftermath and Solaris cards.)
const SIM_DECKS = {
  elaris: ['cleave', 'solarLance', 'bastion', 'noonBlaze', 'counter', 'sunflare', 'sandVeil', 'oasisDraught', 'shatter', 'cinder', 'mend', 'riposte'], // Neon Aftermath's upgraded cards still carry the first rooms
  sky: ['chainLightning', 'skyfall', 'featherguard', 'tempestSurge', 'thunderclap', 'counter', 'skydive', 'windWall', 'solarLance', 'oasisDraught', 'noonBlaze', 'sandVeil'],
  wilds: ['wildfire', 'elderRoot', 'briarWall', 'ancientOak', 'thornlash', 'counter', 'chainLightning', 'barkskin', 'skyfall', 'verdantPact', 'tempestSurge', 'featherguard'],
  vespera: ['prismLance', 'crystalShard', 'mirrorguard', 'riptide', 'chainLightning', 'crystalWard', 'skyfall', 'counter', 'tempestSurge', 'verdantPact', 'wildfire', 'squallStep'],
  chronospire: ['temporalBarrage', 'clockworkVolley', 'delayedBulwark', 'chronoSpike', 'wardbreakerStep', 'counter', 'prismLance', 'afterimageWard', 'chainLightning', 'rewindMend', 'skyfall', 'mirrorguard']
};
function simBaseDeck(region, L, basic) {
  if (region === 'city') return L <= 3 ? ['strike', 'strike', 'guard', 'guard', 'focus', 'mend'] : basic ? ['strike', 'cleave', 'riposte', 'bastion', 'shatter', 'mend', 'cleave', 'bastion', 'riposte', 'shatter'] : ['strike', 'cleave', 'bastion', 'breachSpike', 'shatter', 'staticShield', 'riposte', 'mend', 'bulwarkBash', 'arcJab'];
  if (basic) return ['cleave', 'counter', 'bastion', 'cinder', 'venom', 'riposte', 'shatter', 'cleave', 'bastion', 'counter', 'mend', 'strike'];
  const deck = SIM_DECKS[region] || SIM_DECKS.elaris;
  // Round 259: a large-deck build (Arsenal) fills its extra slots with the previous world's cards.
  if (typeof hasTalent === 'function' && hasTalent('silence')) { const prev = SIM_DECKS[WORLD_ORDER[WORLD_ORDER.indexOf(region) - 1]] || []; return deck.concat(prev); }
  return deck;
}
// Round 75: fights see the progress a player would have by then: bosses already beaten (side
// deck capacity grows with them) and the side cards that drop along the way.
// Round 175: six worlds. Each world's fights see every boss of the worlds before it.
const SIM_WORLD_BOSS_SETS = { city: ['moonKnight', 'crownSentinel', 'thornWarden'], elaris: ['tidewardenElaris', 'galeSovereign', 'bloomTyrant'], sky: ['stormbellWarden', 'featherMatriarch', 'zenithRoc'], wilds: ['tideboundWarden', 'galeSovereignElaris', 'elarisTyrant'], vespera: ['arcSentinel', 'resonantPhantom', 'stormTyrant'], chronospire: [] };
const SIM_PRIOR_BOSSES = {}; { let seen = []; for (const r of Object.keys(SIM_WORLD_BOSS_SETS)) { SIM_PRIOR_BOSSES[r] = [...seen]; seen = seen.concat(SIM_WORLD_BOSS_SETS[r]); } }
const SIM_PRIOR_SIDE = { city: [], elaris: ['restore', 'anchor'], sky: ['restore', 'anchor', 'ground', 'mirror'], wilds: ['restore', 'anchor', 'ground', 'mirror', 'phase'], vespera: ['restore', 'anchor', 'ground', 'mirror', 'phase'], chronospire: ['restore', 'anchor', 'ground', 'mirror', 'phase'] };
const SIM_REGION_NAMES = { city: 'Neon Aftermath', elaris: 'Solaris', sky: 'Sky Isles', wilds: 'Elaris', vespera: 'Vespera', chronospire: 'Chronospire' };

// --- Per-enemy report (Round 182) --------------------------------------
// Every encounter in a world: regular enemies per species and level (elites left out), and
// each mini-boss and final boss. withGear: wear every gear piece available by then (earlier
// worlds' pieces; for the second mini-boss also the first one's; for the final boss both).
function simEncounters(region) {
  newGame(); configureRegion(region); state.region = region;
  const g = {};
  for (const k of Object.keys(rooms)) for (const s of roomSpawns(k)) {
    if (s.elite) continue;
    const L = enemyLevel(k), e = enemies[s.type], kind = s.boss ? (e.miniBoss ? 'mini' : 'boss') : 'zone', key = kind + ':' + s.type + (kind === 'zone' ? ':' + L : '');
    (g[key] = g[key] || { key, kind, type: s.type, level: L, pool: [], seed: state.seed }).pool.push([k, s.uid, L]); // Round 379: the Chronospire's rooms belong to this journey's seed
  }
  const list = Object.values(g).sort((a, b) => a.level - b.level || (a.kind === b.kind ? a.type.localeCompare(b.type) : a.kind === 'zone' ? -1 : 1));
  const minis = list.filter(x => x.kind === 'mini').sort((a, b) => a.level - b.level);
  const order = WORLD_ORDER.slice(0, WORLD_ORDER.indexOf(region)), here = typeof gearOf === 'function' ? gearOf(region) : [];
  const prior = typeof gearOf === 'function' ? order.flatMap(w => gearOf(w)) : [];
  if (typeof GEAR === 'object') for (const w of order) for (const id of Object.keys(GEAR)) if (GEAR[id].world === w && GEAR[id].bossDrop && !GEAR[id].radiant) prior.push(id); // Round 831: earlier worlds' boss helmets
  for (const x of list) x.gear = [...prior, ...(x.type === 'mainspringColossus' ? here.slice(0, 1) : x.kind === 'boss' ? here : x.kind === 'mini' && minis.indexOf(x) === 1 ? here.slice(0, 1) : [])]; // Round 379: the Colossus is met with the first piece only
  return list;
}
// One fight. Seeded like tests/balance-sim.cjs so Node and the browser agree.
function simFight(region, enc, plan, policy, i, opts = {}) {
  const [room, uid, lv] = enc.pool[i % enc.pool.length], level = Math.max(1, lv + (opts.levelDelta || 0));
  globalThis.POLICY = policy;
  let seed = (i + 1 + (opts.seed || 0) * 1000) * 48271 + lv; Math.random = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  newGame(); if (region === 'chronospire' && enc.seed != null) state.seed = enc.seed; configureRegion(region); state.region = region; state.playerLevel = level; allocate(plan); syncTalentVitals(false); state.hp = state.maxHp;
  state.bosses = [...(SIM_PRIOR_BOSSES[region] || [])]; // before the deck: bosses beaten open deck slots (Round 163/233)
  const kit = opts.noKit ? null : simKitFor(region, enc.level);
  if (kit) simSlotCrystals(kit.crystals, enc.kind !== 'zone'); // before the deck: a Capacity crystal is a deck slot
  state.pool = [...(opts.extraCards || []), ...simDeckFor(region, enc.level, opts.basicDecks)].slice(0, maxDeckSize()).map(id => { const c = make(id); c.level = simCardLevelFor(level); return c; }); // Round 852: opts.extraCards (a counter card) go in first
  if (kit) simDeckLevels(state.pool, kit.cardLevel);
  state.deck = state.pool.map(c => c.uid); state.cooldowns = {};
  ensureSide(); for (const id of SIM_PRIOR_SIDE[region] || []) state.side.pool.push({ uid: 's' + (state.side.next++), id }); for (const c of state.side.pool) { if (state.side.deck.length >= sideDeckMax()) break; if (!state.side.deck.includes(c.uid)) state.side.deck.push(c.uid); } // the sim player equips what it has
  if (opts.withGear && typeof ensureGear === 'function') {
    state.relics = [...(enc.gear || [])]; ensureGear();
    for (const slot of GEAR_SLOTS) state.gear[slot] = state.relics.filter(g => GEAR[g] && GEAR[g].slot === slot).sort((a, b) => GEAR[b].value - GEAR[a].value)[0] || null;
    syncTalentVitals(false); state.hp = state.maxHp;
  }
  state.cleared = []; state.room = room; state.pos = { x: 400, y: 300 }; startBattle(uid);
  return state.battle ? playOutBattle() : { won: false, aborted: true };
}
// All builds x both play styles for one encounter; step() runs one build and style so a page
// can stay responsive between steps.
function simEncounterRun(region, enc, M, opts = {}) {
  const combos = []; for (const [build, plan] of Object.entries(SIM_BUILDS)) for (const policy of ['careful', 'race']) combos.push([build, plan, policy]);
  const acc = { sum: 0, n: 0, turns: 0, fights: 0, won: 0, hpLeft: 0, best: { win: -1 }, worst: { win: 101 } };
  let next = 0;
  return {
    total: combos.length, get done() { return next; },
    step() {
      const [build, plan, policy] = combos[next++]; let wins = 0;
      for (let i = 0; i < M; i++) { const r = simFight(region, enc, plan, policy, i, opts); if (r.aborted) throw Error('fight did not start: ' + region + ' ' + enc.key); acc.turns += r.turns; acc.fights++; if (r.won) { wins++; acc.won++; acc.hpLeft += r.hp / r.maxHp; } }
      const win = Math.round(wins / M * 100); acc.sum += win; acc.n++;
      if (win > acc.best.win) acc.best = { win, build, policy }; if (win < acc.worst.win) acc.worst = { win, build, policy };
      return next < combos.length;
    },
    result() {
      const e = enemies[enc.type], s = enemyStats(enc.type, { region, level: enc.level, boss: enc.kind !== 'zone' }), typical = Math.round(acc.sum / acc.n), [lo, hi] = (SIM_TARGET_BY_WORLD[region] || {})[enc.kind] || SIM_TARGET[enc.kind];
      return { key: enc.key, kind: enc.kind, type: enc.type, name: e.name, level: enc.level, hp: s.hp, attack: s.attack, armor: e.armor || 0, element: e.element || null,
        afflictions: (ENEMY_AFFLICTIONS[enc.type] || []).map(a => AFFLICTIONS[a] ? AFFLICTIONS[a].name : a), gear: (enc.gear || []).length,
        typical, best: acc.best, worst: acc.worst, avgTurns: +(acc.turns / acc.fights).toFixed(1), hpLeftWhenWon: acc.won ? Math.round(acc.hpLeft / acc.won * 100) : null,
        target: [lo, hi], verdict: typical < lo ? 'too hard' : typical > hi ? 'too easy' : 'on target' };
    }
  };
}
