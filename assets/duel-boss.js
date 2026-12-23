'use strict';
// =====================================================================
// Round 681 (owner: "make the boss fight mechanics more complex in world 1 to start as a test of a new battle system";
// "i want the boss fights to resemble a real 1 on 1 card battle between two human players"; "just 1 boss for the test, boss
// draws cards you can see them but you dont know which he will play"; "the card the boss drops will also be one from his
// deck"; "the stats dont need to be the same, his copy can be more powerful if necessary").
//
// The DUEL: the Thorn Warden (Neon Aftermath's final boss) fights with a deck of real cards, the same cards a player can own.
//   - Round 699: each turn he holds a fresh hand of three (DUEL_HAND) drawn from his deck, face up; he plays ONE at the end
//     of your turn and the other two go to his discard pile. Every boss in the game duels (DUEL_DECKS). You never
//     know which: his intent shows only the worst he could do ("up to N").
//   - He chooses like a player would (duelChoose): a lethal hit if he has one, no wasted attack into your Block, Block or
//     healing when he is hurt, a rider when it pays, with a little randomness.
//   - Each card has his own, stronger copy (DUEL_BOSSES[..].deck: the kind of move, its power against his attack, a rider).
//     The move runs through the usual enemy engine (Pressure, tempers, traits, Anchor, Mirror, Veil all still apply): his
//     pattern is steered to the chosen card's kind for that turn.
//   - Riders come only from his cards (no scheduled afflictions); his boss twist is off in a duel.
//   - Beating him gives you one card from his deck (one you don't own first, if any), beside his usual rewards.
// =====================================================================
// Player versions of his signature cards (he plays stronger copies; they come only from his deck).
tieredCard('briarLash', 'Briar Lash', 1, 'Poison Attack', '🌿', [{ damage: 5, poison: 2 }, { damage: 6, poison: 2 }, { damage: 7, poison: 3 }, { damage: 9, poison: 3 }], { element: 'earth' });
tieredCard('strangleRoots', 'Strangle Roots', 1, 'Defense', '❦', [{ block: 5, bind: 2 }, { block: 6, bind: 3 }, { block: 8, bind: 3 }, { block: 10, bind: 4 }]);
tieredCard('thornCarapace', 'Thorn Carapace', 2, 'Defense', '⛉', [{ block: 11 }, { block: 13 }, { block: 15 }, { block: 18 }]);
tieredCard('wardenCrush', 'Warden\'s Crush', 2, 'Attack', '⬣', [{ damage: 12 }, { damage: 14 }, { damage: 17 }, { damage: 20 }]);
tieredCard('witherThorn', 'Withering Thorn', 1, 'Attack', '🥀', [{ damage: 5, blight: 2 }, { damage: 6, blight: 2 }, { damage: 8, blight: 3 }, { damage: 10, blight: 3 }], { element: 'earth' });
// Round 686: the Lunar Enforcer's and the Crown Sentinel's cards.
tieredCard('tideCleaver', 'Tide Cleaver', 1, 'Attack', '☾', [{ damage: 6, pierce: true }, { damage: 7, pierce: true }, { damage: 9, pierce: true }, { damage: 11, pierce: true }]);
tieredCard('moonShackle', 'Moon Shackle', 1, 'Skill', '⛓', [{ bind: 3, draw: 1 }, { bind: 4, draw: 1 }, { bind: 5, draw: 1 }, { bind: 6, draw: 1 }]);
tieredCard('crescentGuard', 'Crescent Guard', 1, 'Defense', '◗', [{ block: 6, draw: 1 }, { block: 7, draw: 1 }, { block: 9, draw: 1 }, { block: 11, draw: 1 }]);
tieredCard('tidalSurge', 'Tidal Surge', 2, 'Water Attack', '🌊', [{ damage: 4, hits: 3 }, { damage: 5, hits: 3 }, { damage: 6, hits: 3 }, { damage: 7, hits: 3 }], { element: 'water' });
tieredCard('lunarRally', 'Lunar Rally', 0, 'Healing', '🌕', [{ heal: 3, energy: 1 }, { heal: 4, energy: 1 }, { heal: 5, energy: 1 }, { heal: 7, energy: 1 }]);
tieredCard('crownEdict', 'Crown Edict', 1, 'Attack', '♔', [{ damage: 5, draw: 1 }, { damage: 6, draw: 1 }, { damage: 8, draw: 1 }, { damage: 10, draw: 1 }]);
tieredCard('staticVerdict', 'Static Verdict', 1, 'Air Attack', '⚖', [{ damage: 3, hits: 2 }, { damage: 4, hits: 2 }, { damage: 5, hits: 2 }, { damage: 6, hits: 2 }], { element: 'air' });
tieredCard('sentinelAegis', 'Sentinel Aegis', 2, 'Defense', '◈', [{ block: 11 }, { block: 13 }, { block: 15 }, { block: 18 }]);
tieredCard('judgementBolt', 'Judgement Bolt', 2, 'Attack', '⚡', [{ damage: 12 }, { damage: 14 }, { damage: 17 }, { damage: 20 }]);
tieredCard('sentinelRepair', 'Sentinel Repair', 1, 'Healing', '⚙', [{ heal: 4, draw: 1 }, { heal: 5, draw: 1 }, { heal: 7, draw: 1 }, { heal: 9, draw: 1 }]);
// Round 687: each duel boss's own basics (instead of your Strike and Guard) and its finisher (revealed at half health).
tieredCard('thornJab', 'Thorn Jab', 1, 'Attack', '🌵', [{ damage: 6 }, { damage: 7 }, { damage: 9 }, { damage: 11 }], { element: 'earth' });
tieredCard('barkWall', 'Bark Wall', 1, 'Defense', '🪵', [{ block: 5 }, { block: 6 }, { block: 8 }, { block: 10 }]);
tieredCard('nightBaton', 'Night Baton', 1, 'Attack', '🌙', [{ damage: 6 }, { damage: 7 }, { damage: 9 }, { damage: 11 }]);
tieredCard('tideWard', 'Tide Ward', 1, 'Defense', '💧', [{ block: 5 }, { block: 6 }, { block: 8 }, { block: 10 }]);
tieredCard('gauntletBlow', 'Gauntlet Blow', 1, 'Attack', '✊', [{ damage: 6 }, { damage: 7 }, { damage: 9 }, { damage: 11 }]);
tieredCard('crownWard', 'Crown Ward', 1, 'Defense', '👑', [{ block: 5 }, { block: 6 }, { block: 8 }, { block: 10 }]);
tieredCard('thicketsWrath', 'Thicket\'s Wrath', 2, 'Poison Attack', '🌳', [{ damage: 13, poison: 3 }, { damage: 15, poison: 3 }, { damage: 18, poison: 4 }, { damage: 22, poison: 4 }], { element: 'earth' });
tieredCard('eclipseTide', 'Eclipse Tide', 2, 'Water Attack', '🌑', [{ damage: 5, hits: 3 }, { damage: 6, hits: 3 }, { damage: 7, hits: 3 }, { damage: 8, hits: 3 }], { element: 'water' });
tieredCard('finalJudgement', 'Final Judgement', 2, 'Attack', '⚖', [{ damage: 15 }, { damage: 17 }, { damage: 20 }, { damage: 24 }]);
tieredCard('wardenBloom', 'Warden\'s Bloom', 1, 'Healing', '❀', [{ heal: 5, draw: 1 }, { heal: 6, draw: 1 }, { heal: 8, draw: 1 }, { heal: 10, draw: 1 }]);

// His copies. kind: the enemy move it makes; mult: x his normal hit of that kind; guard: Block = x his attack (from next
// turn, like Rootguard); heal: x his max HP; draw: extra cards; rider: an affliction it carries; text: his card's rules.
const DUEL_BOSSES = {
  thornWarden: { hp: 0.51, ramp: 0.25, gifts: ['briarLash', 'strangleRoots', 'thornCarapace', 'wardenCrush', 'wardenBloom', 'witherThorn'],
    finisher: { id: 'thicketsWrath', kind: 'heavy', mult: 1.5, rider: 'bleed' }, deck: [
    { id: 'thornJab', n: 2, kind: 'attack', mult: 0.9, basic: true },
    { id: 'barkWall', n: 2, kind: 'guard', guard: 0.45, basic: true },
    { id: 'briarLash', n: 2, kind: 'attack', mult: 0.85, rider: 'bleed' },
    { id: 'strangleRoots', n: 2, kind: 'guard', guard: 0.5, rider: 'frail', heal: 0.03 },
    { id: 'thornCarapace', n: 1, kind: 'guard', guard: 0.9, rider: 'barrier', heal: 0.03 },
    { id: 'wardenCrush', n: 3, kind: 'heavy', mult: 1.15, rider: 'rend', split: 0.5 }, // (Round 853: Rend, an affliction, instead of Crushing Blow)
    { id: 'witherThorn', n: 2, kind: 'attack', mult: 0.9, blight: 2 },
    { id: 'wardenBloom', n: 2, kind: 'charge', heal: 0.06 } // (Round 852: Rot, afflictions backed by healing)
  ] },
  // Round 686: Neon Aftermath's two mini-bosses fight the same way.
  moonKnight: { hp: 0.8, ramp: 0.2, finisher: { id: 'eclipseTide', kind: 'elemental', mult: 1.4, rider: 'rend' }, deck: [
    { id: 'nightBaton', n: 2, kind: 'attack', mult: 0.9, basic: true },
    { id: 'tideWard', n: 2, kind: 'guard', guard: 0.45, basic: true },
    { id: 'tideCleaver', n: 3, kind: 'attack', mult: 0.85, rider: 'rend' },
    { id: 'moonShackle', n: 1, kind: 'attack', mult: 0.6, rider: 'shackle', draw: 1 },
    { id: 'crescentGuard', n: 2, kind: 'guard', guard: 0.5, draw: 1 },
    { id: 'tidalSurge', n: 2, kind: 'elemental', mult: 1 },
    { id: 'lunarRally', n: 2, kind: 'charge', draw: 1 } // (Round 852: Tide, quick attacks backed by card draw)
  ] },
  crownSentinel: { hp: 0.62, ramp: 0.2, finisher: { id: 'finalJudgement', kind: 'heavy', mult: 1.6 }, deck: [
    { id: 'gauntletBlow', n: 2, kind: 'attack', mult: 0.9, basic: true },
    { id: 'crownWard', n: 2, kind: 'guard', guard: 0.45, basic: true },
    { id: 'crownEdict', n: 1, kind: 'attack', mult: 0.8, rider: 'empower' },
    { id: 'staticVerdict', n: 1, kind: 'attack', mult: 0.85, rider: 'static' },
    { id: 'sentinelAegis', n: 3, kind: 'guard', guard: 0.8 },
    { id: 'judgementBolt', n: 3, kind: 'heavy', mult: 1.1 }, // (Round 852: Fortress, Block backed by heavy hits)
    { id: 'sentinelRepair', n: 1, kind: 'charge', heal: 0.05, draw: 2 }
  ] }
};
// --- Round 699 (owner: "apply the new boss battle system to every boss in the game"): the other seventeen bosses duel too.
// Each world has its own two basics; each boss its own finisher; the rest of its deck is its world's cards (and its unique
// card, for a mini-boss), so what it gives you is a card of that world. Rows: [id, copies, kind, mult or guard, extras].
tieredCard('duneJab', 'Dune Jab', 1, 'Attack', '🏜', [{ damage: 6 }, { damage: 7 }, { damage: 9 }, { damage: 11 }]);
tieredCard('sandstoneWard', 'Sandstone Ward', 1, 'Defense', '🧱', [{ block: 5 }, { block: 6 }, { block: 8 }, { block: 10 }]);
tieredCard('galeJab', 'Gale Jab', 1, 'Air Attack', '💨', [{ damage: 6 }, { damage: 7 }, { damage: 9 }, { damage: 11 }], { element: 'air' });
tieredCard('cloudGuard', 'Cloud Guard', 1, 'Defense', '☁', [{ block: 5 }, { block: 6 }, { block: 8 }, { block: 10 }]);
tieredCard('brambleStrike', 'Bramble Strike', 1, 'Attack', '🌿', [{ damage: 6 }, { damage: 7 }, { damage: 9 }, { damage: 11 }], { element: 'earth' });
tieredCard('mossGuard', 'Moss Guard', 1, 'Defense', '🍃', [{ block: 5 }, { block: 6 }, { block: 8 }, { block: 10 }]);
tieredCard('squallJab', 'Squall Jab', 1, 'Attack', '🌧', [{ damage: 6 }, { damage: 7 }, { damage: 9 }, { damage: 11 }]);
tieredCard('breakwaterWard', 'Breakwater Ward', 1, 'Defense', '🌊', [{ block: 5 }, { block: 6 }, { block: 8 }, { block: 10 }]);
tieredCard('cogStrike', 'Cog Strike', 1, 'Attack', '⚙', [{ damage: 6 }, { damage: 7 }, { damage: 9 }, { damage: 11 }]);
tieredCard('brassWard', 'Brass Ward', 1, 'Defense', '🛡', [{ block: 5 }, { block: 6 }, { block: 8 }, { block: 10 }]);
const DUEL_WORLD_BASICS = { elaris: ['duneJab', 'sandstoneWard'], sky: ['galeJab', 'cloudGuard'], wilds: ['brambleStrike', 'mossGuard'], vespera: ['squallJab', 'breakwaterWard'], chronospire: ['cogStrike', 'brassWard'] };
// Finishers: [id, name, icon, kind, mult, rider]: a heavy blow, announced two turns ahead. (A deck card never makes the 'elemental'
// move: that is a charged strike, telegraphed a turn ahead in the usual pattern; played from a hand it landed unannounced at about
// twice a plain hit, so the lab's first Cistern Warden won 0%.)
const DUEL_FINISHERS = {
  tidewardenElaris: ['cisternFlood', 'Cistern Flood', '🌊', 'heavy', 1.4, 'siphon'],
  galeSovereign: ['highNoon', 'High Noon', '☀', 'heavy', 1.4, 'sunstroke'],
  bloomTyrant: ['pharaohsEclipse', 'Pharaoh\'s Eclipse', '🌘', 'heavy', 1.4, 'frail'],
  stormbellWarden: ['bellOfThunder', 'Bell of Thunder', '🔔', 'heavy', 1.4, 'shackle'],
  featherMatriarch: ['matriarchsDive', 'Matriarch\'s Dive', '🦅', 'heavy', 1.4, 'rend'],
  zenithRoc: ['zenithStrike', 'Zenith Strike', '⚡', 'heavy', 1.4, 'frail'],
  tideboundWarden: ['drowningTide', 'Drowning Tide', '🌊', 'heavy', 1.4, 'siphon'],
  galeSovereignElaris: ['sovereignsTempest', 'Sovereign\'s Tempest', '🌪', 'heavy', 1.4, 'barrage'],
  elarisTyrant: ['tyrantsBloom', 'Tyrant\'s Bloom', '🌺', 'heavy', 1.4, 'bleed'],
  arcSentinel: ['arcOverload', 'Arc Overload', '⚡', 'heavy', 1.4, 'shackle'],
  resonantPhantom: ['phantomChorus', 'Phantom Chorus', '👻', 'heavy', 1.4, 'static'],
  stormTyrant: ['tempestFall', 'Tempest Fall', '⛈', 'heavy', 1.4, 'frail'],
  clockwarden: ['stoppedClock', 'Stopped Clock', '🕰', 'heavy', 1.4, 'shackle'],
  paradoxTwin: ['paradoxCollapse', 'Paradox Collapse', '⌛', 'heavy', 1.4, 'fog'],
  mainspringColossus: ['mainspringSnap', 'Mainspring Snap', '⚙', 'heavy', 1.4, 'crush'],
  hollowHour: ['hollowToll', 'Hollow Toll', '🔕', 'heavy', 1.4, 'frail'],
  chronarch: ['endOfTime', 'End of Time', '⏳', 'heavy', 1.4, 'frail']
};
for (const [, [id, name, icon, kind]] of Object.entries(DUEL_FINISHERS)) tieredCard(id, name, 2, kind === 'elemental' ? 'Attack' : 'Attack', icon, kind === 'elemental'
  ? [{ damage: 5, hits: 3 }, { damage: 6, hits: 3 }, { damage: 7, hits: 3 }, { damage: 8, hits: 3 }] : [{ damage: 15 }, { damage: 17 }, { damage: 20 }, { damage: 24 }]);
// Round 852 (owner: "make each boss deck unique in its approach"): every duel boss leans on its own ordered pair of card
// kinds (counter-cards.js, COUNTER_VS): the first is what most of its deck does, the second what backs it up. No two
// bosses share a pair, and each world's counter cards answer its bosses' kinds. tests/counter-cards.test.cjs measures the
// decks against DUEL_APPROACH.
const DUEL_APPROACH = {
  thornWarden: ['Rot', 'afflict', 'heal'], moonKnight: ['Tide', 'strike', 'draw'], crownSentinel: ['Fortress', 'guard', 'heavy'],
  tidewardenElaris: ['Cistern', 'heal', 'guard'], galeSovereign: ['Gale', 'strike', 'afflict'], bloomTyrant: ['Noon Charge', 'heavy', 'draw'],
  stormbellWarden: ['Thunder Bell', 'afflict', 'heavy'], featherMatriarch: ['Nest', 'heal', 'draw'], zenithRoc: ['Dive', 'heavy', 'strike'],
  tideboundWarden: ['Rootbound', 'guard', 'afflict'], galeSovereignElaris: ['Spore Storm', 'draw', 'afflict'], elarisTyrant: ['Old Growth', 'heal', 'heavy'],
  arcSentinel: ['Bulwark', 'guard', 'strike'], resonantPhantom: ['Echo', 'draw', 'strike'], stormTyrant: ['Tempest', 'afflict', 'strike'],
  clockwarden: ['Gearward', 'guard', 'draw'], paradoxTwin: ['Paradox', 'draw', 'heavy'], mainspringColossus: ['Mainspring', 'heavy', 'guard'],
  hollowHour: ['Hollow', 'afflict', 'guard'], chronarch: ['Last Second', 'heavy', 'heal']
};
const DUEL_DECKS = {
  // Solaris
  tidewardenElaris: ['elaris', [['cisternAegis', 3, 'guard', 0.6, { heal: 0.04, rider: 'barrier' }], ['oasisDraught', 2, 'charge', 0, { heal: 0.07 }], ['sandVeil', 2, 'guard', 0.55, { heal: 0.03 }], ['venom', 2, 'attack', 0.85], ['scarabSwarm', 1, 'attack', 1]]],
  galeSovereign: ['elaris', [['gale', 3, 'attack', 0.8, { rider: 'shackle' }], ['noonPeal', 2, 'attack', 0.8, { rider: 'scorch' }], ['sunflare', 2, 'attack', 0.85], ['scarabSwarm', 2, 'attack', 0.75, { rider: 'bleed' }], ['heatwave', 1, 'charge', 0, { heal: 0.03 }]]],
  bloomTyrant: ['elaris', [['solarLance', 3, 'heavy', 1, { rider: 'crush' }], ['noonBlaze', 2, 'heavy', 0.95], ['oasisDraught', 2, 'charge', 0, { draw: 2 }], ['scorchingSands', 1, 'attack', 0.9, { draw: 1 }], ['sandVeil', 1, 'guard', 0.5, { draw: 1 }]]],
  // Sky Isles
  stormbellWarden: ['sky', [['thunderclap', 3, 'attack', 0.8, { rider: 'static' }], ['chainLightning', 2, 'heavy', 0.95, { rider: 'seal' }], ['stormbellToll', 2, 'heavy', 1, { rider: 'frail' }], ['featherguard', 1, 'guard', 0.5], ['stormBattery', 1, 'charge', 0, { draw: 1 }]]],
  featherMatriarch: ['sky', [['featherfallGrace', 3, 'guard', 0.6, { heal: 0.04 }], ['updraft', 2, 'charge', 0, { draw: 1, heal: 0.05 }], ['cloudburst', 2, 'attack', 0.85, { draw: 1 }], ['skyfall', 1, 'heavy', 1], ['windWall', 1, 'guard', 0.45, { draw: 1 }]]],
  zenithRoc: ['sky', [['skydive', 3, 'heavy', 1.1, { rider: 'crush' }], ['tempestSurge', 3, 'heavy', 1.05], ['gustChain', 2, 'attack', 0.7, { rider: 'barrage' }], ['slipstream', 1, 'charge', 0, { heal: 0.04 }]]],
  // Elaris (the forest)
  tideboundWarden: ['wilds', [['tidebound', 3, 'guard', 0.65], ['rootbind', 3, 'guard', 0.55, { rider: 'shackle' }], ['thornlash', 2, 'attack', 0.85, { rider: 'bleed' }], ['elderRoot', 1, 'heavy', 0.95, { rider: 'venom' }], ['tidecall', 1, 'charge', 0, { heal: 0.03 }]]],
  galeSovereignElaris: ['wilds', [['verdantPact', 2, 'charge', 0, { draw: 2 }], ['sporeCloud', 3, 'attack', 0.75, { rider: 'blind', draw: 1 }], ['sovereignGale', 2, 'attack', 0.9, { draw: 1, rider: 'frail' }], ['wildfire', 1, 'heavy', 1, { rider: 'crush' }], ['barkskin', 1, 'guard', 0.45, { rider: 'frail' }]]],
  elarisTyrant: ['wilds', [['bloomMend', 2, 'charge', 0, { heal: 0.08 }], ['briarWall', 2, 'guard', 0.6, { heal: 0.05 }], ['ancientOak', 3, 'heavy', 1, { heal: 0.04 }], ['thornbreaker', 1, 'attack', 0.85], ['saplingStrike', 1, 'attack', 0.85, { rider: 'bleed' }]]],
  // Vespera
  arcSentinel: ['vespera', [['arcBulwark', 3, 'guard', 0.75, { rider: 'barrier' }], ['crystalWard', 2, 'guard', 0.55], ['crystalShard', 3, 'attack', 0.85], ['capacitorSpark', 2, 'attack', 0.85, { rider: 'seal' }]]],
  resonantPhantom: ['vespera', [['squallStep', 2, 'charge', 0, { draw: 2 }], ['phantomResonance', 2, 'attack', 0.95, { draw: 1, rider: 'blind' }], ['riptide', 3, 'attack', 0.8, { draw: 1 }], ['mirrorguard', 1, 'guard', 0.5, { draw: 1 }], ['lightningRod', 1, 'heavy', 0.95]]],
  stormTyrant: ['vespera', [['riptide', 3, 'attack', 0.85, { rider: 'static' }], ['thunderhead', 2, 'attack', 0.95, { rider: 'shackle' }], ['prismLance', 2, 'heavy', 1, { rider: 'rend' }], ['staticCoil', 2, 'attack', 0.8, { rider: 'dampen' }], ['crystalAegis', 1, 'guard', 0.5]]],
  // Chronospire
  clockwarden: ['chronospire', [['gearwardBulwark', 3, 'guard', 0.8, { draw: 1 }], ['delayedBulwark', 2, 'guard', 0.6], ['chronoSpike', 2, 'attack', 0.9], ['clockworkVolley', 1, 'attack', 0.9], ['rewindMend', 1, 'charge', 0, { heal: 0.04, draw: 1 }]]],
  paradoxTwin: ['chronospire', [['futureSight', 2, 'charge', 0, { draw: 2 }], ['paradoxEdge', 3, 'heavy', 1, { rider: 'rend', draw: 1 }], ['temporalBarrage', 2, 'heavy', 0.95], ['wardbreakerStep', 2, 'attack', 0.85, { draw: 1 }], ['afterimageWard', 1, 'guard', 0.5]]],
  mainspringColossus: ['chronospire', [['temporalBarrage', 3, 'heavy', 1, { rider: 'crush' }], ['chronoSpike', 1, 'heavy', 0.95], ['delayedBulwark', 3, 'guard', 0.65], ['clockworkVolley', 2, 'attack', 0.85], ['accelerate', 1, 'charge', 0, { heal: 0.04 }]]],
  hollowHour: ['chronospire', [['wardbreakerStep', 2, 'attack', 0.9, { rider: 'blind' }], ['chronoSpike', 1, 'attack', 0.95, { rider: 'siphon' }], ['afterimageWard', 4, 'guard', 0.55, { rider: 'entomb' }], ['temporalBarrage', 1, 'heavy', 1, { rider: 'frail' }], ['rewindMend', 1, 'charge', 0, { heal: 0.05 }]]],
  chronarch: ['chronospire', [['temporalBarrage', 3, 'heavy', 1.05, { rider: 'rend' }], ['chronoSpike', 2, 'heavy', 0.95, { heal: 0.03 }], ['rewindMend', 2, 'charge', 0, { heal: 0.07 }], ['delayedBulwark', 1, 'guard', 0.6, { heal: 0.03 }], ['clockworkVolley', 2, 'attack', 0.85]]]
};
function duelBossWorld(id) { return DUEL_DECKS[id] ? DUEL_DECKS[id][0] : 'city'; }
// Health factors from the lab (Round 699): typical builds about 25-30%, as the first three.
// Round 699: tuned in the Difficulty lab toward the owner's duel target (typical about 25-30%). hp scales his health, dmg every
// card's damage (a boss's cards needn't match the player's versions, owner).
const DUEL_HP = { tidewardenElaris: 0.41, galeSovereign: 0.655, bloomTyrant: 0.595, stormbellWarden: 0.453, featherMatriarch: 0.62, zenithRoc: 0.5625, tideboundWarden: 0.59, galeSovereignElaris: 0.655, elarisTyrant: 0.66, arcSentinel: 0.625, resonantPhantom: 0.39, clockwarden: 0.95, mainspringColossus: 0.89, paradoxTwin: 1.08, hollowHour: 0.95, chronarch: 1.23 }, // Round 827: the Chronospire's three re-tuned once the lab spent every talent point (0.655 / 0.55 / 0.52 gave 68% / 76% / 80%); Round 849: all five x0.78 after real play won 3 of 21 tries; Round 853: raised again (with damage) for the Round 852 decks, to 13 of 33 tries
  DUEL_DMG = { tidewardenElaris: 0.78, galeSovereign: 1.02, bloomTyrant: 0.895, stormbellWarden: 0.76, featherMatriarch: 0.92, zenithRoc: 0.925, tideboundWarden: 1.05, galeSovereignElaris: 0.955, elarisTyrant: 0.72, arcSentinel: 0.925, resonantPhantom: 0.8, clockwarden: 1.21, chronarch: 1.14, mainspringColossus: 1.32, paradoxTwin: 1.2, hollowHour: 1.39 }; // Round 853: the Chronospire's five raised until real play from its gate won about 4 tries in 10
for (const [boss, [world, rows]] of Object.entries(DUEL_DECKS)) {
  if (!enemies[boss] || DUEL_BOSSES[boss]) continue;
  const [atk, def] = DUEL_WORLD_BASICS[world], [fid, , , fkind, fmult, frider] = DUEL_FINISHERS[boss];
  const deck = [{ id: atk, n: 2, kind: 'attack', mult: 0.9, basic: true }, { id: def, n: 2, kind: 'guard', guard: 0.45, basic: true }];
  for (const [id, n, kind, x, extra = {}] of rows) if (defs[id]) deck.push({ id, n, kind, ...(kind === 'guard' ? { guard: x } : kind === 'charge' ? {} : { mult: x }), ...extra });
  DUEL_BOSSES[boss] = { hp: DUEL_HP[boss] || 0.55, dmg: DUEL_DMG[boss] || 0.85, ramp: 0.2, finisher: { id: fid, kind: fkind, mult: fmult, rider: frider }, deck };
}
// Each duel boss's gifts: its own cards (not its basics, not its finisher).
for (const B of Object.values(DUEL_BOSSES)) if (!B.gifts) B.gifts = [...new Set(B.deck.filter(e => !e.basic).map(e => e.id))].filter(id => id !== 'strike' && id !== 'guard');
function duelOf(b) { return b && b.duel && DUEL_BOSSES[b.id] ? b.duel : null; }
function duelSpec(b, id) { const B = b && DUEL_BOSSES[b.id]; return B && (B.deck.find(e => e.id === id) || (B.finisher && B.finisher.id === id ? B.finisher : null)) || null; }
// --- Round 687: the turning point. At half health a duel boss reveals its finisher face up: it can't be played for two
// turns, then it must be (stunned, it waits). Played once; Silver Mirror-style snatches throw it away for good.
const DUEL_FIN_UID = 'duel-finisher', DUEL_FIN_WAIT = 2;
function duelFinCard(b) { const d = duelOf(b); return d && d.hand.find(c => c.uid === DUEL_FIN_UID) || null; }
function duelCheckFinisher(b) {
  const d = duelOf(b), B = d && DUEL_BOSSES[b.id];
  if (!B || !B.finisher || d.fin || b.phase !== 'fight' || !(b.enemy.hp > 0) || b.enemy.hp > b.enemy.maxHp / 2) return;
  d.fin = { ready: b.turn + DUEL_FIN_WAIT }; d.hand.push({ uid: DUEL_FIN_UID, id: B.finisher.id });
  // Round 699 (owner): no announcement; the finisher simply appears in his hand, its countdown on the card.
}
// The cards it may play on `turn`: the finisher alone once it is ready, otherwise the rest of the hand.
function duelPlayable(b, turn = b.turn) {
  const d = b.duel, out = duelPlayableRaw(b, turn), r = d.ruled; // Round 700: ⛔ Veto (aetherlink-abilities.js) rules one card out for this turn
  if (r && r.turn === turn && out.length > 1) return out.filter(c => c.uid !== r.uid);
  return out;
}
function duelPlayableRaw(b, turn = b.turn) {
  const d = b.duel, fin = d.hand.find(c => c.uid === DUEL_FIN_UID);
  if (!fin) return d.hand;
  if (turn >= d.fin.ready) return [fin];
  const rest = d.hand.filter(c => c !== fin); return rest;
}
// Round 699: a duel boss draws a fresh hand of DUEL_HAND cards each turn and plays one of them.
const DUEL_HAND = 3;
function duelShuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function duelNew(id) {
  const B = DUEL_BOSSES[id]; let n = 0;
  const deck = duelShuffle(B.deck.flatMap(e => Array.from({ length: e.n }, () => ({ uid: 'duel-' + (++n), id: e.id }))));
  const d = { draw: deck, hand: [], discard: [], choice: null, last: null, played: 0 };
  return d;
}
function duelDraw(b, k) {
  const d = b.duel;
  for (let i = 0; i < k; i++) {
    if (!d.draw.length) { d.discard = d.discard.filter(c => c.uid !== DUEL_FIN_UID); if (!d.discard.length) return; d.draw = duelShuffle(d.discard); d.discard = []; d.shuffles = (d.shuffles || 0) + 1; } // (silent: the cards' own numbers show the ramp)
    d.hand.push(d.draw.pop());
  }
}

// The plan for one of his cards: the usual engine, with his pattern steered to the card's kind.
const enemyPlanBeforeDuel = enemyPlan;
function duelPlanFor(b, card, turn = b.turn) {
  const d = b.duel, was = d.choice; d.choice = { uid: card.uid, id: card.id, turn };
  try { return enemyPlan(b, turn); } finally { d.choice = was; }
}
function duelThreat(b, turn = b.turn) { let n = 0; for (const c of duelPlayable(b, turn)) { const p = duelPlanFor(b, c, turn); n = Math.max(n, (p.damage || 0) * (p.hits || 1)); } return n; }
enemyPlan = function (b = state.battle, turn = b?.turn) {
  const d = duelOf(b); if (!d) return enemyPlanBeforeDuel(b, turn);
  const ch = d.choice;
  if ((!ch || ch.turn !== turn) && d.fin && turn >= d.fin.ready && duelFinCard(b)) { const fp = duelPlanFor(b, duelFinCard(b), turn); return { ...fp, name: '⚠ ' + fp.name, finisher: true }; }
  if (!ch || ch.turn !== turn) return { kind: 'hidden', hidden: true, name: 'Plays one of ' + d.hand.length + ' cards', element: b.enemy.element, damage: d.hand.length ? duelThreat(b, turn) : 0 };
  const spec = duelSpec(b, ch.id); if (!spec) return enemyPlanBeforeDuel(b, turn);
  const element = b.enemy.element, pat = BOSS_PATTERNS[b.id] || (element ? ['attack', 'charge', 'elemental', 'guard'] : ['attack', 'guard', 'heavy']);
  const i = pat.indexOf(spec.kind), keep = b.patternShift, own = BOSS_PATTERNS[b.id];
  if (i >= 0) b.patternShift = (((i - (turn - 1)) % pat.length) + pat.length) % pat.length;
  else BOSS_PATTERNS[b.id] = [spec.kind]; // Round 686: a card whose kind his usual pattern lacks
  let p; try { p = enemyPlanBeforeDuel(b, turn); } finally { b.patternShift = keep; if (i < 0) { if (own) BOSS_PATTERNS[b.id] = own; else delete BOSS_PATTERNS[b.id]; } }
  const out = { ...p, name: defs[ch.id] ? defs[ch.id].name : p.name, duelCard: ch.id };
  if (out.damage > 0 && spec.mult) out.damage = Math.max(1, Math.round(out.damage * spec.mult * (DUEL_BOSSES[b.id].dmg || 1) * (1 + (DUEL_BOSSES[b.id].ramp || 0) * (d.shuffles || 0))));
  let r = spec.rider && (typeof sideUnlocked !== 'function' || sideUnlocked()) ? spec.rider : null; // (no afflictions before the side deck opens)
  if (r && !AFFLICTIONS[r]) { if (globalThis.DUEL_DEBUG) console.error('bad rider', b.id, ch.id, r); r = null; }
  if (r && AFFLICTIONS[r].type === 'strike' && !(out.damage > 0)) r = null;
  if (r && b.anchor) { out.anchored = r; r = null; }
  if (r === 'crush') out.damage = Math.round(out.damage * 1.3);
  if (b.barkTurn === turn && out.damage > 0) out.damage = Math.max(1, Math.round(out.damage / 2));
  out.rider = r; if (r) out.name += ' + ' + AFFLICTIONS[r].name;
  return out;
};
intent = function () { const p = enemyPlan(); return (p.damage || 0) * (p.hits || 1); };
// No scheduled afflictions and no boss twist in a duel: his cards carry them.
const scheduledRiderBeforeDuel = scheduledRider;
scheduledRider = function (b) { return duelOf(b) ? null : scheduledRiderBeforeDuel.apply(this, arguments); };
if (typeof bossTwist === 'function') { const bossTwistBeforeDuel = bossTwist; bossTwist = function (b = state && state.battle) { return duelOf(b) ? null : bossTwistBeforeDuel.apply(this, arguments); }; }

// What he plays: a lethal hit first; otherwise the damage that gets through, riders, Block or healing when they pay.
const DUEL_RIDER_VALUE = { bleed: 6, frail: 5, barrier: 7, crush: 0 };
function duelScore(b, c) {
  const p = duelPlanFor(b, c), spec = duelSpec(b, c.id) || {}, plating = scaledRank('plating'), block = (b.block || 0) - (spec.split ? Math.floor((b.block || 0) * spec.split) : 0), hits = p.hits || 1;
  const through = p.damage > 0 ? Math.max(0, p.damage - plating - block) + (hits - 1) * Math.max(0, p.damage - plating) : 0;
  let s = through;
  if (through > 0 && through >= state.hp) s += 1000;
  if (p.rider) s += DUEL_RIDER_VALUE[p.rider] ?? 4;
  if (spec.guard) s += b.enemy.attack * spec.guard * (b.enemy.hp < b.enemy.maxHp * 0.6 ? 0.6 : 0.35);
  if (spec.blight) s += 2 + 3 * duelHealers(b);
  if (spec.heal) s += Math.min(b.enemy.maxHp - b.enemy.hp, b.enemy.maxHp * spec.heal) * 0.9 + 3 * (spec.draw || 0);
  return s;
}
// How much the player leans on healing: Siphon Edge, Second Wind and healing cards in the deck.
function duelHealers(b) {
  let n = (typeof hasTalent === 'function' ? (hasTalent('leech') ? 2 : 0) + (hasTalent('secondWind') ? 1 : 0) : 0);
  for (const c of [...b.hand, ...b.draw, ...b.discard]) if ((stat(c).heal || 0) > 0) n++;
  return Math.min(n, 5) * (b.blight > 0 ? 0.3 : 1);
}
function duelChoose(b) {
  let best = null, bs = -Infinity;
  for (const c of duelPlayable(b)) { const s = duelScore(b, c) + Math.random() * 3; if (s > bs) { bs = s; best = c; } }
  return best;
}

const startBattleBeforeDuel = startBattle;
startBattle = function () {
  const r = startBattleBeforeDuel.apply(this, arguments), b = state && state.battle;
  if (b && b.phase === 'fight' && DUEL_BOSSES[b.id] && !b.pair && !b.duel && !globalThis.NO_DUEL) {
    const B = DUEL_BOSSES[b.id]; if (B.hp) { b.enemy.maxHp = Math.max(1, Math.round(b.enemy.maxHp * B.hp)); b.enemy.hp = Math.min(b.enemy.hp, b.enemy.maxHp); }
    b.duel = duelNew(b.id); duelDraw(b, DUEL_HAND);
    save(); renderBattle();
  }
  return r;
};
const endTurnBeforeDuel = endTurn;
endTurn = function () {
  const b = state && state.battle; if (!b || b.phase !== 'fight' || !duelOf(b)) return endTurnBeforeDuel.apply(this, arguments);
  const d = b.duel; duelCheckFinisher(b); if (!d.hand.length) duelDraw(b, DUEL_HAND);
  const frozen = b.freeze > 0, pick = !frozen && d.hand.length ? duelChoose(b) : null, spec = pick && duelSpec(b, pick.id);
  const name = pick && defs[pick.id].name, start = b.logs.length, maxHp = b.enemy.maxHp;
  if (pick) { d.choice = { uid: pick.uid, id: pick.id, turn: b.turn }; d.shown = { id: pick.id, turn: b.turn }; }
  const bark = b.barkTurn === b.turn;
  if (spec && spec.split && b.block > 0 && !bark) { const cut = Math.floor(b.block * spec.split); if (cut > 0) { b.block -= cut; b.logs.push(name + ' splits your Block: −' + cut + '.'); } }
  try { endTurnBeforeDuel.apply(this, arguments); } finally { d.choice = null; }
  if (pick) {
    d.hand = d.hand.filter(c => c.uid !== pick.uid); if (pick.uid === DUEL_FIN_UID) d.fin.done = true; else d.discard.push(pick); d.played++; d.last = pick.id;
    b.logs.splice(start, 0, '🂠 ' + b.enemy.name + ' plays ' + name + '.');
    for (let i = start; i < b.logs.length; i++) if (/^Rootguard primed|Gathering .* energy/.test(b.logs[i])) { b.logs.splice(i, 1); i--; }
  }
  if (state.battle !== b || b.phase !== 'fight') return;
  if (pick) {
    if (spec.guard) { b.enemy.guard = Math.max(1, Math.round(b.enemy.attack * spec.guard)); b.logs.push(name + ': ' + b.enemy.guard + ' Block from next turn.'); }
    if (spec.blight && !bark) { b.blight = Math.max(b.blight || 0, spec.blight); b.blightMark = state.hp; b.logs.push(name + ': 🥀 Blight ' + b.blight + ': your healing is halved for ' + b.blight + ' turns.'); }
    if (spec.heal) { const heal = Math.min(maxHp - b.enemy.hp, Math.round(maxHp * spec.heal)); if (heal > 0) { b.enemy.hp += heal; b.logs.push(name + ': ' + b.enemy.name + ' heals ' + heal + '.'); } }
    // Round 699 (owner: "have bosses only draw 3 cards per turn from the deck"): the cards he didn't play go to his discard
    // pile and he draws a fresh three (a card that draws adds to it); a revealed finisher stays in his hand until played
    const keep = d.hand.filter(c => c.uid === DUEL_FIN_UID); d.discard.push(...d.hand.filter(c => c.uid !== DUEL_FIN_UID)); d.hand = keep;
    duelDraw(b, DUEL_HAND + (spec.draw || 0));
  }
  duelCheckFinisher(b);
  save(); renderBattle();
};

// His reward: one card from his deck (one you don't own yet, if any).
const winBattleBeforeDuel = winBattle;
winBattle = function () {
  const b = state && state.battle, out = winBattleBeforeDuel.apply(this, arguments);
  if (b && b.duel && b.phase === 'reward' && !b.duelGift) {
    const B = DUEL_BOSSES[b.id], ids = B.gifts || [...new Set(B.deck.map(e => e.id))], owned = new Set(state.pool.map(c => c.id)), fresh = ids.filter(id => !owned.has(id));
    const pool = fresh.length ? fresh : ids, id = pool[Math.floor(Math.random() * pool.length)], card = make(id);
    state.pool.push(card); b.duelGift = id; (b.special = b.special || []).push('🂠 From ' + b.enemy.name + '\'s deck: ' + defs[id].name + ' joins your collection.'); save();
  }
  return out;
};

// --- His side of the table: the hand face up, the last card he played, and "up to N" instead of his intent ---
function duelCardText(b, c) {
  const p = duelPlanFor(b, c), spec = duelSpec(b, c.id) || {}, bits = [];
  if (p.damage > 0) bits.push((p.hits > 1 ? p.hits + '×' : '') + p.damage + ' dmg');
  if (spec.guard) bits.push(Math.round(b.enemy.attack * spec.guard) + ' Block');
  if (spec.heal) bits.push('heal ' + Math.round(b.enemy.maxHp * spec.heal));
  if (spec.draw) bits.push('draw ' + spec.draw);
  if (spec.split) bits.push('halves your Block');
  if (spec.blight) bits.push('halves your healing ' + spec.blight + ' turns');
  if (p.rider) bits.push(AFFLICTIONS[p.rider].icon + ' ' + AFFLICTIONS[p.rider].name);
  else if (p.anchored) bits.push('⚓ ' + AFFLICTIONS[p.anchored].name + ' prevented');
  return bits.join(' · ');
}
function duelPanelHTML(b) {
  const d = b.duel, fin = c => c.uid === DUEL_FIN_UID, wait = c => Math.max(0, d.fin.ready - b.turn);
  const tag = c => fin(c) ? '<em>' + (wait(c) ? '⚠ in ' + wait(c) + ' turn' + (wait(c) > 1 ? 's' : '') : '⚠ this turn') + '</em>' : '';
  const ruled = c => d.ruled && d.ruled.turn === b.turn && d.ruled.uid === c.uid; // Round 700: ⛔ Veto
  const card = c => '<div class="duel-card' + (fin(c) ? ' duel-fin' : '') + (ruled(c) ? ' duel-ruled' : '') + '" title="' + defs[c.id].name + ': ' + duelCardText(b, c).replace(/"/g, '') + '"><img src="' + cardArtPath(c.id, 1) + '" alt=""><div><b>' + defs[c.id].name + '</b>' + (ruled(c) ? '<em>⛔ can\'t play this turn</em>' : tag(c)) + '<span>' + duelCardText(b, c) + '</span></div></div>';
  const mini = c => '<div class="duel-card duel-next" title="' + defs[c.id].name + ': ' + duelCardText(b, c).replace(/"/g, '') + '"><img src="' + cardArtPath(c.id, 1) + '" alt=""><div><b>' + defs[c.id].name + '</b><span>' + duelCardText(b, c) + '</span></div></div>';
  // Round 700: 🔮 Glimpse shows his next hand: the top of his deck, in the order he draws it (the rest from a reshuffle)
  const next = d.peek === b.turn ? d.draw.slice(-DUEL_HAND).reverse() : null;
  const nextRow = next ? '<div class="duel-head duel-nexthead"><b>🔮 His next hand</b>' + (next.length < DUEL_HAND ? '<span>+ ' + (DUEL_HAND - next.length) + ' from his reshuffled discard pile</span>' : '') + '</div><div class="duel-hand">' + next.map(mini).join('') + '</div>' : '';
  return '<div class="duel-head"><b>🂠 ' + b.enemy.name + '\'s hand</b><span>' + d.hand.length + ' in hand · ' + d.draw.length + ' in deck · ' + d.discard.length + ' played</span>' + (d.last ? '<span class="duel-last">Last: ' + defs[d.last].name + '</span>' : '') + '</div>'
    + '<div class="duel-hand">' + d.hand.map(card).join('') + '</div>'
    + nextRow
    ; // Round 699 (owner): no summary or forecast; the player reads the cards and decides.
}
if (typeof document !== 'undefined' && document.head) {
  const st = document.createElement('style');
  // Round 687: a slim strip across the battle screen, above your hand, so your hand keeps its one row.
  st.textContent = '#duelPanel{margin:4px 0 6px;padding:6px 8px;border:1px solid #6fbf5a88;border-radius:10px;background:linear-gradient(145deg,#0f2416e6,#111a24e6);color:#dff5d2;font:12px/1.3 system-ui,sans-serif;max-width:100%;box-sizing:border-box}'
    + '#duelPanel .duel-head{display:flex;flex-wrap:wrap;gap:2px 12px;align-items:baseline;margin-bottom:4px}#duelPanel .duel-head span{color:#9fbf92}#duelPanel .duel-last{color:#ffd98a!important}'
    + '#duelPanel .duel-hand{display:flex;flex-wrap:nowrap;gap:6px;overflow-x:auto}#duelPanel .duel-card{flex:1 1 0;min-width:118px;max-width:210px;display:flex;gap:6px;align-items:flex-start;padding:4px;border:1px solid #a1dc6b66;border-radius:8px;background:#0a140dcc;box-sizing:border-box}'
    + '#duelPanel .duel-card img{width:40px;height:40px;flex:0 0 40px;object-fit:cover;border-radius:5px}#duelPanel .duel-card>div{min-width:0;display:flex;flex-direction:column;gap:1px}#duelPanel .duel-card b{font-size:11px;line-height:1.15}#duelPanel .duel-card span{font-size:10.5px;color:#cfe8c0}'
    + '#duelPanel .duel-card em{font-style:normal;font-size:10.5px;font-weight:700;color:#ffb36b}#duelPanel .duel-fin{border-color:#ff9a4a;box-shadow:0 0 8px #ff7a2a88;background:#2a140acc}'
    + '#duelPanel .duel-ruled{opacity:.55;border-style:dashed;filter:grayscale(.6)}#duelPanel .duel-ruled em{color:#ff9a9a}#duelPanel .duel-nexthead{margin:6px 0 4px}#duelPanel .duel-next{border-color:#7fd8ff66;background:#0a1420cc}'
    + '@media (max-width:600px){#duelPanel{padding:5px}#duelPanel .duel-hand{gap:4px}#duelPanel .duel-card{flex:0 0 124px;min-width:0;padding:3px;gap:4px}#duelPanel .duel-card img{width:28px;height:28px;flex-basis:28px}#duelPanel .duel-card b{font-size:9.5px}#duelPanel .duel-card span,#duelPanel .duel-card em{font-size:9px}}';
  document.head.append(st);
}
const renderBattleBeforeDuel = renderBattle;
renderBattle = function () {
  const out = renderBattleBeforeDuel.apply(this, arguments), b = state && state.battle;
  if (typeof document === 'undefined' || !document.getElementById) return out;
  const old = document.getElementById('duelPanel'); if (old) old.remove();
  if (!b || !b.duel || b.phase !== 'fight') return out;
  const modal = document.getElementById('battleModal'); if (!modal || typeof modal.contains !== 'function' || typeof modal.append !== 'function') return out;
  // Round 699 (owner): a duel boss announces nothing: the usual forecast bubbles are hidden; everything is on his cards.
  const box = typeof modal.querySelector === 'function' ? modal.querySelector('.intent') : null;
  if (box && box.style) box.style.display = 'none';
  const el = document.createElement('div'); el.id = 'duelPanel'; el.innerHTML = duelPanelHTML(b);
  const title = typeof modal.querySelector === 'function' ? modal.querySelector('.hand-title') : null, hand = document.getElementById('hand'), anchor = title || (hand && modal.contains(hand) ? hand : null);
  if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(el, anchor); else modal.append(el);
  return out;
};

// --- 🥀 Blight (Withering Thorn): healing is halved for N turns, on either side of the table ---
// Player side (b.blight, from his copy): HP you gain during your turn, over what you had when it began, is halved when you end it.
// Enemy side (b.enemyBlight, from yours): what the enemy heals during its turn is halved. Each counts down after the enemy's turn.
if (typeof rules === 'function') { const rulesBeforeBlight = rules; rules = function (c) { const out = rulesBeforeBlight.apply(this, arguments), d = stat(c); return d.blight ? out + ' Blight ' + d.blight + ': the enemy\'s healing is halved for ' + d.blight + ' turns.' : out; }; }
const cardEffectBeforeBlight = cardEffect;
cardEffect = function (c) {
  const out = cardEffectBeforeBlight.apply(this, arguments), b = state && state.battle, n = stat(c).blight;
  if (b && n && b.enemy && b.enemy.hp > 0) { b.enemyBlight = Math.max(b.enemyBlight || 0, n); b.logs.push('🥀 Blight ' + b.enemyBlight + ': ' + b.enemy.name + '\'s healing is halved.'); }
  return out;
};
const endTurnBeforeBlight = endTurn;
endTurn = function () {
  const b = state && state.battle; if (!b || b.phase !== 'fight') return endTurnBeforeBlight.apply(this, arguments);
  if (b.blight > 0 && b.blightMark != null && state.hp > b.blightMark) { const cut = Math.floor((state.hp - b.blightMark) / 2); if (cut > 0) { state.hp -= cut; b.logs.push('🥀 Blight: ' + cut + ' of your healing withers.'); } }
  const e = b.enemy, hp0 = e && e.hp, had = b.blight > 0, out = endTurnBeforeBlight.apply(this, arguments);
  if (state.battle !== b || b.phase !== 'fight') return out;
  if (b.enemyBlight > 0) { if (e.hp > hp0) { const cut = Math.floor((e.hp - hp0) / 2); if (cut > 0) { e.hp -= cut; b.logs.push('🥀 Blight: ' + cut + ' of ' + e.name + '\'s healing withers.'); } } b.enemyBlight--; }
  if (had && b.blight > 0) b.blight--;
  b.blightMark = b.blight > 0 ? state.hp : null;
  if (typeof renderBattle === 'function') renderBattle();
  return out;
};

// --- Round 683: counter cards (owner: "if a player finds a perfect counter, they should be rewarded"; "with counter cards we want
// win to be above 50%"). Each boss gets one to three cards that beat what makes it hard; they are loot in the boss's own world.
// The Thorn Warden's: ✂ Pruning Shears strips the enemy's Block before it hits and cuts back his reshuffle ramp one step.
tieredCard('pruningShears', 'Pruning Shears', 1, 'Attack', '✂', [{ damage: 6, prune: 1 }, { damage: 7, prune: 1 }, { damage: 9, prune: 1 }, { damage: 11, prune: 1 }]);
tieredCard('thornproofBark', 'Thornproof Bark', 1, 'Defense', '🛡', [{ block: 7 }, { block: 8 }, { block: 10 }, { block: 12 }]); // (Round 852: its counter is a kind, counter-cards.js)
if (typeof rules === 'function') { const rulesBeforePrune = rules; rules = function (c) { const out = rulesBeforePrune.apply(this, arguments); return stat(c).prune ? 'Strip enemy Block; a boss\'s reshuffled cards lose their extra strength. ' + out : out; }; }
const cardEffectBeforePrune = cardEffect;
cardEffect = function (c) {
  const b = state && state.battle, d = stat(c);
  if (b && d.prune && b.enemy) {
    if (b.enemy.guard > 0) { b.logs.push('✂ ' + d.name + ' strips ' + b.enemy.guard + ' Block.'); b.enemy.guard = 0; }
    const D = duelOf(b); if (D && D.shuffles > 0) { D.shuffles = 0; b.logs.push('✂ Pruned: ' + b.enemy.name + '\'s cards are back to their normal strength.'); }
  }
  return cardEffectBeforePrune.apply(this, arguments);
};
// Counter cards are loot in their boss's world: quests, its vault, hidden chests and battle rewards (VARIETY_POOLS).
const COUNTER_CARDS = { city: ['pruningShears', 'thornproofBark'] };
if (typeof VARIETY_POOLS !== 'undefined') for (const [w, ids] of Object.entries(COUNTER_CARDS)) for (const id of ids) if (VARIETY_POOLS[w] && !VARIETY_POOLS[w].includes(id)) VARIETY_POOLS[w].push(id);

// Round 687: the finisher is revealed the moment a card of yours brings it to half health.
const cardEffectBeforeFinisher = cardEffect;
cardEffect = function () {
  const out = cardEffectBeforeFinisher.apply(this, arguments), b = state && state.battle;
  if (b && duelOf(b)) duelCheckFinisher(b);
  return out;
};
