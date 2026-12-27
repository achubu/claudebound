'use strict';
// =====================================================================
// Round 878 (owner: "we will also need to add more cards to the game"): 62 new cards, so every
// world's booster-pack pool holds 24 cards of its own. Each is built from effects the game
// already resolves (damage, hits, Block, healing, draw, Aether, Breach, Poison, Burn, Bind, Shock,
// Pierce, the world mechanics Hack / Heat / Tailwind / Growth / Stormcharge / Suspend, and the
// concept-lab Follow-through, Amplify and Choose one), so no new battle code is needed. They join
// their world's loot and pack pool (VARIETY_POOLS); rarity comes from power as for every card
// (assets/booster-packs.js). Art: archived card paintings stand in until new art is drawn
// (EXPANSION_ART_STANDIN).
// =====================================================================
const EXPANSION_CARDS = {
  city: [
    ['firewallBreaker', 'Firewall Breaker', 1, 'Attack', '⌁', [{ damage: 6, hack: 2, breach: 1 }, { damage: 7, hack: 2, breach: 1 }, { damage: 9, hack: 2, breach: 2 }, { damage: 10, hack: 3, breach: 2 }]],
    ['neonRush', 'Neon Rush', 0, 'Attack', '⚡', [{ damage: 3, draw: 1 }, { damage: 4, draw: 1 }, { damage: 5, draw: 1 }, { damage: 6, draw: 1 }]],
    ['rootkit', 'Rootkit', 1, 'Skill', '⌘', [{ hack: 3, drawNext: 1 }, { hack: 3, drawNext: 1, block: 3 }, { hack: 4, drawNext: 1 }, { hack: 4, drawNext: 1, block: 4 }]],
    ['holoDecoy', 'Holo Decoy', 1, 'Defense', '◈', [{ block: 7, bind: 3 }, { block: 8, bind: 4 }, { block: 10, bind: 4 }, { block: 12, bind: 5 }]],
    ['pulseCannon', 'Pulse Cannon', 2, 'Attack', '✹', [{ damage: 13 }, { damage: 16 }, { damage: 19 }, { damage: 23 }], { pierce: true }],
    ['systemOverload', 'System Overload', 2, 'Attack', '⌁', [{ damage: 10, hack: 4 }, { damage: 12, hack: 4 }, { damage: 14, hack: 5 }, { damage: 17, hack: 5 }]],
    ['dataSiphon', 'Data Siphon', 1, 'Attack', '⇋', [{ damage: 5, aether: 1, heal: 2 }, { damage: 6, aether: 1, heal: 3 }, { damage: 8, aether: 1, heal: 3 }, { damage: 9, aether: 2, heal: 4 }]]
  ],
  elaris: [ // Solaris
    ['emberDash', 'Ember Dash', 0, 'Fire Attack', '🔥', [{ damage: 3, heat: 1 }, { damage: 4, heat: 1 }, { damage: 5, heat: 1 }, { damage: 6, heat: 2 }], { element: 'fire' }],
    ['mirageWard', 'Mirage Ward', 1, 'Defense', '◌', [{ block: 6, heat: 1 }, { block: 7, heat: 1 }, { block: 9, heat: 2 }, { block: 11, heat: 2 }]],
    ['solarFlare', 'Solar Flare', 2, 'Fire Attack', '☀', [{ damage: 10, burn: 3 }, { damage: 12, burn: 3 }, { damage: 14, burn: 4 }, { damage: 17, burn: 4 }], { element: 'fire' }],
    ['duneStrider', 'Dune Strider', 1, 'Attack', '⤳', [{ damage: 5, follow: { after: 'Defense', damage: 4 } }, { damage: 6, follow: { after: 'Defense', damage: 5 } }, { damage: 8, follow: { after: 'Defense', damage: 5 } }, { damage: 10, follow: { after: 'Defense', damage: 6 } }]],
    ['sunforgedAegis', 'Sunforged Aegis', 2, 'Defense', '⛨', [{ block: 12, heat: 2 }, { block: 14, heat: 2 }, { block: 17, heat: 3 }, { block: 20, heat: 3 }]],
    ['kilnBurst', 'Kiln Burst', 1, 'Fire Attack', '✺', [{ damage: 6, sear: 3 }, { damage: 7, sear: 3 }, { damage: 9, sear: 3 }, { damage: 11, sear: 4 }], { element: 'fire' }],
    ['heliosLance', 'Helios Lance', 3, 'Fire Attack', '☼', [{ damage: 18, heat: 3 }, { damage: 22, heat: 3 }, { damage: 26, heat: 4 }, { damage: 30, heat: 4 }], { element: 'fire', pierce: true }],
    ['glassStorm', 'Glass Storm', 2, 'Attack', '⁂', [{ damage: 4, hits: 3, breach: 1 }, { damage: 5, hits: 3, breach: 1 }, { damage: 5, hits: 3, breach: 2 }, { damage: 6, hits: 3, breach: 2 }]],
    ['caravanCache', 'Caravan Cache', 0, 'Skill', '⛁', [{ draw: 1, heat: 1 }, { draw: 1, heat: 1, aether: 1 }, { draw: 2, heat: 1 }, { draw: 2, heat: 2, aether: 1 }]],
    ['scorchMend', 'Scorch Mend', 1, 'Healing', '❧', [{ heal: 5, heat: 1 }, { heal: 6, heat: 1 }, { heal: 8, heat: 2 }, { heal: 10, heat: 2 }]]
  ],
  sky: [
    ['featherDart', 'Feather Dart', 0, 'Air Attack', '➶', [{ damage: 2, tailwind: { damage: 2 } }, { damage: 3, tailwind: { damage: 2 } }, { damage: 4, tailwind: { damage: 2 } }, { damage: 4, tailwind: { damage: 3 } }], { element: 'air' }],
    ['cloudPiercer', 'Cloud Piercer', 2, 'Air Attack', '⇧', [{ damage: 9, tailwind: { damage: 3 } }, { damage: 11, tailwind: { damage: 3 } }, { damage: 13, tailwind: { damage: 4 } }, { damage: 15, tailwind: { damage: 4 } }], { element: 'air', pierce: true }],
    ['stormVeil', 'Storm Veil', 1, 'Defense', '⌇', [{ block: 6, shock: true }, { block: 7, shock: true }, { block: 9, shock: true }, { block: 11, shock: true }]],
    ['skyHook', 'Sky Hook', 1, 'Air Attack', '⤳', [{ damage: 6, follow: { after: 'Attack', damage: 4 } }, { damage: 7, follow: { after: 'Attack', damage: 5 } }, { damage: 9, follow: { after: 'Attack', damage: 6 } }, { damage: 11, follow: { after: 'Attack', damage: 7 } }], { element: 'air' }],
    ['jetstream', 'Jetstream', 1, 'Skill', '≫', [{ draw: 2, aether: 1 }, { draw: 2, aether: 1, block: 2 }, { draw: 3, aether: 1 }, { draw: 3, aether: 2 }]],
    ['zenithDive', 'Zenith Dive', 3, 'Air Attack', '⇩', [{ damage: 16, tailwind: { damage: 4 } }, { damage: 19, tailwind: { damage: 4 } }, { damage: 22, tailwind: { damage: 5 } }, { damage: 26, tailwind: { damage: 5 } }], { element: 'air' }],
    ['windRider', 'Wind Rider', 0, 'Defense', '〜', [{ block: 3, tailwind: { block: 2 } }, { block: 4, tailwind: { block: 2 } }, { block: 5, tailwind: { block: 3 } }, { block: 6, tailwind: { block: 3 } }]],
    ['arcStorm', 'Arc Storm', 2, 'Lightning Attack', '⚡', [{ damage: 5, hits: 2, shock: true }, { damage: 6, hits: 2, shock: true }, { damage: 7, hits: 2, shock: true }, { damage: 8, hits: 2, shock: true }], { element: 'lightning' }],
    ['aeroBarrier', 'Aero Barrier', 2, 'Defense', '⬡', [{ block: 11, bind: 4 }, { block: 13, bind: 4 }, { block: 15, bind: 5 }, { block: 18, bind: 6 }]],
    ['skyforgeHammer', 'Skyforge Hammer', 1, 'Attack', '⚒', [{ damage: 6, amplify: { damage: 6 } }, { damage: 8, amplify: { damage: 7 } }, { damage: 10, amplify: { damage: 8 } }, { damage: 12, amplify: { damage: 9 } }]],
    ['thermalLift', 'Thermal Lift', 0, 'Healing', '✚', [{ heal: 3, draw: 1 }, { heal: 4, draw: 1 }, { heal: 5, draw: 1 }, { heal: 7, draw: 1 }], { exhaust: true }],
    ['crosswind', 'Crosswind', 1, 'Skill', '◇', [{ modes: [{ damage: 6 }, { block: 5, draw: 1 }] }, { modes: [{ damage: 8 }, { block: 6, draw: 1 }] }, { modes: [{ damage: 10 }, { block: 8, draw: 1 }] }, { modes: [{ damage: 13 }, { block: 10, draw: 1 }] }]]
  ],
  wilds: [ // Elaris
    ['canopyCrash', 'Canopy Crash', 2, 'Earth Attack', '🌲', [{ damage: 7, hits: 2, grow: { damage: 2 } }, { damage: 8, hits: 2, grow: { damage: 2 } }, { damage: 9, hits: 2, grow: { damage: 3 } }, { damage: 10, hits: 2, grow: { damage: 3 } }], { element: 'earth' }],
    ['sporeLance', 'Spore Lance', 1, 'Poison Attack', '☘', [{ damage: 5, poison: 3 }, { damage: 6, poison: 3 }, { damage: 7, poison: 4 }, { damage: 9, poison: 5 }], { element: 'earth', pierce: true }],
    ['vineSnare', 'Vine Snare', 1, 'Defense', '❦', [{ block: 6, bind: 3, grow: { block: 2 } }, { block: 7, bind: 3, grow: { block: 2 } }, { block: 8, bind: 4, grow: { block: 3 } }, { block: 10, bind: 4, grow: { block: 3 } }]],
    ['photosynthesis', 'Photosynthesis', 0, 'Healing', '✿', [{ heal: 2, aether: 1, grow: { heal: 2 } }, { heal: 3, aether: 1, grow: { heal: 2 } }, { heal: 4, aether: 1, grow: { heal: 2 } }, { heal: 5, aether: 1, grow: { heal: 3 } }]],
    ['venomBloom', 'Venom Bloom', 2, 'Skill', '✺', [{ poison: 8, venomSurge: true }, { poison: 10, venomSurge: true }, { poison: 12, venomSurge: true }, { poison: 15, venomSurge: true }]],
    ['worldTreeWrath', 'World Tree\'s Wrath', 3, 'Earth Attack', '🌳', [{ damage: 15, poison: 4, grow: { damage: 6 } }, { damage: 18, poison: 4, grow: { damage: 6 } }, { damage: 21, poison: 5, grow: { damage: 7 } }, { damage: 25, poison: 6, grow: { damage: 8 } }], { element: 'earth' }]
  ],
  vespera: [
    ['ionShell', 'Ion Shell', 1, 'Defense', '➰', [{ block: 7, stormcharge: 2 }, { block: 8, stormcharge: 3 }, { block: 10, stormcharge: 3 }, { block: 12, stormcharge: 4 }]],
    ['voltLash', 'Volt Lash', 0, 'Lightning Attack', 'ϟ', [{ damage: 3, stormcharge: 2 }, { damage: 4, stormcharge: 2 }, { damage: 5, stormcharge: 3 }, { damage: 6, stormcharge: 3 }], { element: 'lightning' }],
    ['surgeTide', 'Surge Tide', 2, 'Water Attack', '≈', [{ damage: 10, heal: 3 }, { damage: 12, heal: 3 }, { damage: 14, heal: 4 }, { damage: 17, heal: 5 }], { element: 'water' }],
    ['thunderRelease', 'Thunder Release', 2, 'Lightning Attack', '⫯', [{ discharge: 4, block: 4 }, { discharge: 5, block: 5 }, { discharge: 7, block: 6 }, { discharge: 9, block: 7 }], { element: 'lightning', pierce: true }],
    ['crystalLattice', 'Crystal Lattice', 2, 'Defense', '⬡', [{ block: 13, shock: true }, { block: 15, shock: true }, { block: 18, shock: true }, { block: 21, shock: true }]],
    ['stormglassBlade', 'Stormglass Blade', 1, 'Lightning Attack', '✦', [{ damage: 7, breach: 2 }, { damage: 8, breach: 2 }, { damage: 10, breach: 3 }, { damage: 12, breach: 3 }], { element: 'lightning' }],
    ['undertow', 'Undertow', 1, 'Water Attack', '≋', [{ damage: 5, bind: 4 }, { damage: 6, bind: 5 }, { damage: 8, bind: 5 }, { damage: 9, bind: 6 }], { element: 'water' }],
    ['lighthouseBeam', 'Lighthouse Beam', 3, 'Attack', '✧', [{ damage: 20 }, { damage: 24 }, { damage: 28 }, { damage: 33 }], { pierce: true, pierceBarrier: true }],
    ['squallSurge', 'Squall Surge', 0, 'Skill', '☁', [{ stormcharge: 4, draw: 1 }, { stormcharge: 5, draw: 1 }, { stormcharge: 6, draw: 1 }, { stormcharge: 8, draw: 1 }], { exhaust: true }],
    ['tideTurner', 'Tide Turner', 1, 'Skill', '◇', [{ modes: [{ block: 8 }, { damage: 7 }] }, { modes: [{ block: 10 }, { damage: 9 }] }, { modes: [{ block: 12 }, { damage: 11 }] }, { modes: [{ block: 15 }, { damage: 14 }] }]],
    ['galvanicMend', 'Galvanic Mend', 1, 'Healing', '✚', [{ heal: 5, stormcharge: 3 }, { heal: 6, stormcharge: 4 }, { heal: 8, stormcharge: 4 }, { heal: 10, stormcharge: 5 }]],
    ['thunderSiege', 'Thunder Siege', 2, 'Lightning Attack', '⚡', [{ damage: 6, hits: 2, stormcharge: 4 }, { damage: 7, hits: 2, stormcharge: 4 }, { damage: 8, hits: 2, stormcharge: 5 }, { damage: 9, hits: 2, stormcharge: 6 }], { element: 'lightning' }]
  ],
  chronospire: [
    ['tickStrike', 'Tick Strike', 0, 'Attack', '⏱', [{ damage: 4, follow: { after: 'Attack', damage: 3 } }, { damage: 5, follow: { after: 'Attack', damage: 3 } }, { damage: 6, follow: { after: 'Attack', damage: 4 } }, { damage: 7, follow: { after: 'Attack', damage: 5 } }]],
    ['gearGuard', 'Gear Guard', 1, 'Defense', '⚙', [{ block: 7, drawNext: 1 }, { block: 8, drawNext: 1 }, { block: 10, drawNext: 1 }, { block: 12, drawNext: 1 }]],
    ['pendulumSwing', 'Pendulum Swing', 1, 'Attack', '⚡', [{ damage: 7, amplify: { damage: 7 } }, { damage: 9, amplify: { damage: 8 } }, { damage: 11, amplify: { damage: 9 } }, { damage: 13, amplify: { damage: 11 } }]],
    ['timeLoop', 'Time Loop', 1, 'Skill', '↺', [{ draw: 1, accelerate: 1 }, { draw: 1, accelerate: 1, block: 3 }, { draw: 2, accelerate: 1 }, { draw: 2, accelerate: 2 }]],
    ['stasisField', 'Stasis Field', 2, 'Defense', '⛨', [{ block: 10, bind: 5 }, { block: 12, bind: 5 }, { block: 14, bind: 6 }, { block: 17, bind: 7 }]],
    ['epochCleave', 'Epoch Cleave', 3, 'Attack', '⏳', [{ damage: 16, charge: { damage: 10 } }, { damage: 19, charge: { damage: 11 } }, { damage: 23, charge: { damage: 12 } }, { damage: 27, charge: { damage: 14 } }], { suspend: 2 }],
    ['secondHand', 'Second Hand', 1, 'Attack', '⟟', [{ damage: 4, hits: 2, follow: { after: 'Defense', damage: 2 } }, { damage: 5, hits: 2, follow: { after: 'Defense', damage: 2 } }, { damage: 6, hits: 2, follow: { after: 'Defense', damage: 3 } }, { damage: 7, hits: 2, follow: { after: 'Defense', damage: 3 } }]],
    ['chronoWard', 'Chrono Ward', 1, 'Defense', '⧗', [{ block: 5, charge: { block: 6 } }, { block: 6, charge: { block: 7 } }, { block: 8, charge: { block: 8 } }, { block: 10, charge: { block: 9 } }], { suspend: 1 }],
    ['hourglassBolt', 'Hourglass Bolt', 2, 'Attack', '⌛', [{ damage: 9, charge: { damage: 7 } }, { damage: 11, charge: { damage: 8 } }, { damage: 13, charge: { damage: 9 } }, { damage: 16, charge: { damage: 10 } }], { suspend: 1, pierce: true }],
    ['rewindStrike', 'Rewind Strike', 1, 'Attack', '↺', [{ damage: 6, heal: 3 }, { damage: 7, heal: 3 }, { damage: 9, heal: 4 }, { damage: 11, heal: 5 }]],
    ['gearstorm', 'Gearstorm', 2, 'Attack', '⚙', [{ damage: 3, hits: 4 }, { damage: 4, hits: 4 }, { damage: 5, hits: 4 }, { damage: 5, hits: 5 }]],
    ['paradoxShield', 'Paradox Shield', 2, 'Defense', '◑', [{ block: 11, mirrorBlock: true }, { block: 13, mirrorBlock: true }, { block: 16, mirrorBlock: true }, { block: 19, mirrorBlock: true }]],
    ['overwind', 'Overwind', 0, 'Skill', '⏩', [{ energy: 1 }, { energy: 1, draw: 1 }, { energy: 1, draw: 1, block: 3 }, { energy: 2, draw: 1 }], { exhaust: true }],
    ['temporalEcho', 'Temporal Echo', 1, 'Skill', '👁', [{ draw: 1, drawNext: 2 }, { draw: 1, drawNext: 2, block: 3 }, { draw: 2, drawNext: 2 }, { draw: 2, drawNext: 2, block: 4 }]],
    ['causalityBreak', 'Causality Break', 2, 'Attack', '✷', [{ damage: 10, breach: 3 }, { damage: 12, breach: 3 }, { damage: 14, breach: 4 }, { damage: 17, breach: 4 }]]
  ]
};
// The world mechanic each new card belongs to, by the effect it uses (for the mechanic's tag and tray).
const EXPANSION_MECH_KEY = { hack: 'city', heat: 'elaris', sear: 'elaris', tailwind: 'sky', grow: 'wilds', stormcharge: 'vespera', discharge: 'vespera' };
for (const [world, list] of Object.entries(EXPANSION_CARDS)) for (const [id, name, cost, kind, icon, tiers, extra] of list) {
  if (defs[id]) throw new Error('card-expansion: ' + id + ' already exists');
  tieredCard(id, name, cost, kind, icon, tiers, extra || {});
  VARIETY_POOLS[world].push(id); NEW_CARD_WORLD[id] = world;
  const mech = Object.keys(tiers[0]).map(k => EXPANSION_MECH_KEY[k]).find(Boolean);
  if (mech && mech === world && WORLD_MECHANICS[mech]) WORLD_MECHANICS[mech].cards.push(id);
}
function expansionCardIds(world) { return world ? (EXPANSION_CARDS[world] || []).map(c => c[0]) : Object.values(EXPANSION_CARDS).flat().map(c => c[0]); }
// Stand-in art (tools/expansion_standins.py): one archived painting at every level until the card's own art is drawn.
const EXPANSION_ART_STANDIN = new Set(expansionCardIds());
const cardArtPathBeforeExpansion = cardArtPath;
cardArtPath = function (id, level) { return EXPANSION_ART_STANDIN.has(id) && !refreshedCardArt[id] ? 'assets/cards/level0/' + id + '.webp' : cardArtPathBeforeExpansion(id, level); };
if (typeof window !== 'undefined') window.cardArtPath = cardArtPath;
