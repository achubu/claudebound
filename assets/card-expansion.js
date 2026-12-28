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
    ['venomBloom', 'Toxic Blossom', 2, 'Skill', '✺', [{ poison: 8, venomSurge: true }, { poison: 10, venomSurge: true }, { poison: 12, venomSurge: true }, { poison: 15, venomSurge: true }]],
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
// Round 889 (owner: "we do need more cards though"): a second wave of 72, twelve a world, so every world's booster-pack pool
// holds 36 cards of its own. Like the first wave, each is built only from effects the game already resolves.
const EXPANSION_WAVE_2 = {
  city: [
    ['bitFlip', 'Bit Flip', 0, 'Attack', '⌁', [{ damage: 2, hack: 1 }, { damage: 3, hack: 1 }, { damage: 4, hack: 2 }, { damage: 5, hack: 2 }]],
    ['proxyShield', 'Proxy Shield', 1, 'Defense', '⛉', [{ block: 6, hack: 1 }, { block: 7, hack: 1 }, { block: 9, hack: 1 }, { block: 11, hack: 2 }]],
    ['packetStorm', 'Packet Storm', 2, 'Attack', '⁂', [{ damage: 3, hits: 3, hack: 1 }, { damage: 4, hits: 3, hack: 1 }, { damage: 4, hits: 3, hack: 2 }, { damage: 5, hits: 3, hack: 2 }]],
    ['neonBaton', 'Neon Baton', 1, 'Attack', '⤳', [{ damage: 6, follow: { after: 'Defense', damage: 3 } }, { damage: 7, follow: { after: 'Defense', damage: 4 } }, { damage: 9, follow: { after: 'Defense', damage: 4 } }, { damage: 10, follow: { after: 'Defense', damage: 5 } }]],
    ['kernelPanic', 'Kernel Panic', 2, 'Skill', '⌁', [{ hack: 5, bind: 3 }, { hack: 6, bind: 3 }, { hack: 6, bind: 4 }, { hack: 7, bind: 5 }]],
    ['firmwarePatch', 'Firmware Patch', 1, 'Healing', '✚', [{ heal: 5, drawNext: 1 }, { heal: 6, drawNext: 1 }, { heal: 8, drawNext: 1 }, { heal: 10, drawNext: 1 }]],
    ['spikeDriver', 'Spike Driver', 1, 'Attack', '⟟', [{ damage: 7, breach: 1 }, { damage: 8, breach: 1 }, { damage: 10, breach: 2 }, { damage: 12, breach: 2 }]],
    ['ghostRoute', 'Ghost Route', 0, 'Skill', '⇢', [{ draw: 1, hack: 1 }, { draw: 1, hack: 1, block: 2 }, { draw: 2, hack: 1 }, { draw: 2, hack: 2 }]],
    ['chromeBreaker', 'Chrome Breaker', 3, 'Attack', '✹', [{ damage: 17, hack: 3 }, { damage: 20, hack: 3 }, { damage: 24, hack: 4 }, { damage: 28, hack: 4 }], { pierce: true }],
    ['signalJam', 'Signal Jam', 1, 'Skill', '◇', [{ modes: [{ hack: 3 }, { block: 6 }] }, { modes: [{ hack: 4 }, { block: 7 }] }, { modes: [{ hack: 4, draw: 1 }, { block: 9 }] }, { modes: [{ hack: 5, draw: 1 }, { block: 11 }] }]],
    ['overchargedShot', 'Overcharged Shot', 1, 'Attack', '⚡', [{ damage: 5, amplify: { damage: 6 } }, { damage: 6, amplify: { damage: 7 } }, { damage: 8, amplify: { damage: 8 } }, { damage: 9, amplify: { damage: 10 } }]],
    ['nullRoute', 'Null Route', 2, 'Defense', '⛨', [{ block: 11, hack: 2 }, { block: 13, hack: 2 }, { block: 16, hack: 3 }, { block: 19, hack: 3 }]]
  ],
  elaris: [ // Solaris
    ['sunspark', 'Sunspark', 0, 'Fire Attack', '✶', [{ damage: 3, burn: 2 }, { damage: 4, burn: 2 }, { damage: 5, burn: 2 }, { damage: 6, burn: 3 }], { element: 'fire' }],
    ['sandshroud', 'Sandshroud', 1, 'Defense', '◌', [{ block: 7, bind: 2 }, { block: 8, bind: 3 }, { block: 10, bind: 3 }, { block: 12, bind: 4 }]],
    ['furnaceHeart', 'Furnace Heart', 1, 'Skill', '♨', [{ heat: 3, aether: 1 }, { heat: 3, aether: 1, block: 3 }, { heat: 4, aether: 1 }, { heat: 4, aether: 2 }]],
    ['obsidianEdge', 'Obsidian Edge', 1, 'Attack', '◆', [{ damage: 7, breach: 1 }, { damage: 8, breach: 1 }, { damage: 10, breach: 2 }, { damage: 12, breach: 2 }]],
    ['pyreVolley', 'Pyre Volley', 2, 'Fire Attack', '⁂', [{ damage: 4, hits: 3, heat: 1 }, { damage: 5, hits: 3, heat: 1 }, { damage: 5, hits: 3, heat: 2 }, { damage: 6, hits: 3, heat: 2 }], { element: 'fire' }],
    ['dawnMend', 'Dawn Mend', 1, 'Healing', '☀', [{ heal: 6, heat: 1 }, { heal: 7, heat: 1 }, { heal: 9, heat: 1 }, { heal: 11, heat: 2 }]],
    ['sirocco', 'Sirocco', 1, 'Attack', '⤳', [{ damage: 5, follow: { after: 'Attack', damage: 5 } }, { damage: 6, follow: { after: 'Attack', damage: 5 } }, { damage: 7, follow: { after: 'Attack', damage: 6 } }, { damage: 9, follow: { after: 'Attack', damage: 7 } }]],
    ['searingBrand', 'Searing Brand', 2, 'Fire Attack', '✺', [{ damage: 9, sear: 4 }, { damage: 11, sear: 4 }, { damage: 13, sear: 5 }, { damage: 15, sear: 6 }], { element: 'fire' }],
    ['sunwellBulwark', 'Sunwell Bulwark', 2, 'Defense', '⛨', [{ block: 10, heal: 3 }, { block: 12, heal: 3 }, { block: 14, heal: 4 }, { block: 17, heal: 5 }]],
    ['meltdown', 'Meltdown', 3, 'Fire Attack', '☄', [{ damage: 14, burn: 5 }, { damage: 17, burn: 5 }, { damage: 20, burn: 6 }, { damage: 23, burn: 7 }], { element: 'fire' }],
    ['mirageStep', 'Mirage Step', 0, 'Defense', '◌', [{ block: 3, draw: 1 }, { block: 4, draw: 1 }, { block: 5, draw: 1 }, { block: 6, draw: 1 }]],
    ['crucible', 'Crucible', 1, 'Skill', '◇', [{ modes: [{ damage: 7, heat: 1 }, { block: 7 }] }, { modes: [{ damage: 8, heat: 1 }, { block: 8 }] }, { modes: [{ damage: 10, heat: 1 }, { block: 10 }] }, { modes: [{ damage: 12, heat: 2 }, { block: 12 }] }]]
  ],
  sky: [
    ['gustKick', 'Gust Kick', 1, 'Air Attack', '➶', [{ damage: 5, tailwind: { damage: 2 } }, { damage: 6, tailwind: { damage: 2 } }, { damage: 7, tailwind: { damage: 3 } }, { damage: 9, tailwind: { damage: 3 } }], { element: 'air' }],
    ['cirrusStep', 'Cirrus Step', 0, 'Skill', '≫', [{ block: 2, draw: 1 }, { block: 3, draw: 1 }, { block: 4, draw: 1 }, { block: 4, draw: 1, aether: 1 }]],
    ['stormLance', 'Storm Lance', 2, 'Lightning Attack', '⚡', [{ damage: 11, shock: true }, { damage: 13, shock: true }, { damage: 15, shock: true }, { damage: 18, shock: true }], { element: 'lightning' }],
    ['galeForce', 'Gale Force', 2, 'Air Attack', '⇶', [{ damage: 5, hits: 2, tailwind: { damage: 2 } }, { damage: 6, hits: 2, tailwind: { damage: 2 } }, { damage: 7, hits: 2, tailwind: { damage: 3 } }, { damage: 8, hits: 2, tailwind: { damage: 3 } }], { element: 'air' }],
    ['mistGuard', 'Mist Guard', 1, 'Defense', '☁', [{ block: 7, tailwind: { block: 1 } }, { block: 8, tailwind: { block: 1 } }, { block: 10, tailwind: { block: 2 } }, { block: 12, tailwind: { block: 2 } }]],
    ['hawksEye', 'Hawk\'s Eye', 1, 'Skill', '👁', [{ draw: 1, drawNext: 1, aether: 1 }, { draw: 1, drawNext: 1, aether: 1, block: 3 }, { draw: 2, drawNext: 1, aether: 1 }, { draw: 2, drawNext: 1, aether: 2 }]],
    ['highAltitude', 'High Altitude', 1, 'Attack', '⚒', [{ damage: 5, amplify: { damage: 7 } }, { damage: 6, amplify: { damage: 8 } }, { damage: 8, amplify: { damage: 9 } }, { damage: 9, amplify: { damage: 11 } }]],
    ['cycloneFury', 'Cyclone Fury', 3, 'Air Attack', '🌀', [{ damage: 6, hits: 3, tailwind: { damage: 2 } }, { damage: 7, hits: 3, tailwind: { damage: 2 } }, { damage: 8, hits: 3, tailwind: { damage: 3 } }, { damage: 9, hits: 3, tailwind: { damage: 3 } }], { element: 'air' }],
    ['skyAnchor', 'Sky Anchor', 2, 'Defense', '⚓', [{ block: 12, bind: 3 }, { block: 14, bind: 3 }, { block: 17, bind: 4 }, { block: 20, bind: 5 }]],
    ['breezeMend', 'Breeze Mend', 1, 'Healing', '✚', [{ heal: 6, aether: 1 }, { heal: 7, aether: 1 }, { heal: 9, aether: 1 }, { heal: 11, aether: 1 }]],
    ['sonicBoom', 'Sonic Boom', 2, 'Attack', '✷', [{ damage: 10, breach: 2 }, { damage: 12, breach: 2 }, { damage: 14, breach: 3 }, { damage: 17, breach: 3 }]],
    ['feintSpiral', 'Feint Spiral', 1, 'Skill', '◇', [{ modes: [{ damage: 6, shock: true }, { block: 7 }] }, { modes: [{ damage: 7, shock: true }, { block: 8 }] }, { modes: [{ damage: 9, shock: true }, { block: 10 }] }, { modes: [{ damage: 11, shock: true }, { block: 12 }] }]]
  ],
  wilds: [ // Elaris
    ['mossDart', 'Moss Dart', 0, 'Poison Attack', '☘', [{ damage: 2, poison: 2 }, { damage: 3, poison: 2 }, { damage: 3, poison: 3 }, { damage: 4, poison: 3 }]],
    ['taprootGuard', 'Taproot Guard', 1, 'Defense', '❦', [{ block: 7, grow: { block: 2 } }, { block: 8, grow: { block: 2 } }, { block: 10, grow: { block: 3 } }, { block: 12, grow: { block: 3 } }]],
    ['thornVolley', 'Thorn Volley', 2, 'Earth Attack', '⁂', [{ damage: 4, hits: 3, poison: 1 }, { damage: 5, hits: 3, poison: 1 }, { damage: 5, hits: 3, poison: 2 }, { damage: 6, hits: 3, poison: 2 }], { element: 'earth' }],
    ['sapMend', 'Sap Mend', 1, 'Healing', '✿', [{ heal: 5, grow: { heal: 2 } }, { heal: 6, grow: { heal: 2 } }, { heal: 8, grow: { heal: 3 } }, { heal: 10, grow: { heal: 3 } }]],
    ['overgrowthCrush', 'Overgrowth Crush', 2, 'Earth Attack', '🌲', [{ damage: 11, grow: { damage: 3 } }, { damage: 13, grow: { damage: 3 } }, { damage: 15, grow: { damage: 4 } }, { damage: 18, grow: { damage: 4 } }], { element: 'earth' }],
    ['toxinBurst', 'Toxin Burst', 1, 'Poison Attack', '✺', [{ damage: 4, poison: 4 }, { damage: 5, poison: 4 }, { damage: 6, poison: 5 }, { damage: 7, poison: 6 }]],
    ['bramblehide', 'Bramblehide', 2, 'Defense', '⛨', [{ block: 11, poison: 2 }, { block: 13, poison: 2 }, { block: 16, poison: 3 }, { block: 19, poison: 3 }]],
    ['seedVault', 'Seed Vault', 0, 'Skill', '✾', [{ draw: 1, aether: 1 }, { draw: 1, aether: 1, block: 2 }, { draw: 2, aether: 1 }, { draw: 2, aether: 2 }]],
    ['creeperLash', 'Creeper Lash', 1, 'Earth Attack', '⤳', [{ damage: 5, follow: { after: 'Defense', damage: 4 } }, { damage: 6, follow: { after: 'Defense', damage: 5 } }, { damage: 8, follow: { after: 'Defense', damage: 5 } }, { damage: 9, follow: { after: 'Defense', damage: 6 } }], { element: 'earth' }],
    ['forkedPath', 'Forked Path', 1, 'Skill', '◇', [{ modes: [{ poison: 5 }, { block: 7 }] }, { modes: [{ poison: 6 }, { block: 8 }] }, { modes: [{ poison: 7 }, { block: 10 }] }, { modes: [{ poison: 9 }, { block: 12 }] }]],
    ['rotFang', 'Rot Fang', 1, 'Attack', '⟟', [{ damage: 6, breach: 1, poison: 1 }, { damage: 7, breach: 1, poison: 1 }, { damage: 8, breach: 1, poison: 2 }, { damage: 10, breach: 2, poison: 2 }]],
    ['groveColossus', 'Grove Colossus', 3, 'Earth Attack', '🌳', [{ damage: 16, bind: 3, grow: { damage: 4 } }, { damage: 19, bind: 3, grow: { damage: 4 } }, { damage: 22, bind: 4, grow: { damage: 5 } }, { damage: 26, bind: 4, grow: { damage: 5 } }], { element: 'earth' }]
  ],
  vespera: [
    ['staticTap', 'Static Tap', 0, 'Lightning Attack', 'ϟ', [{ damage: 2, stormcharge: 1 }, { damage: 3, stormcharge: 1 }, { damage: 4, stormcharge: 2 }, { damage: 5, stormcharge: 2 }], { element: 'lightning' }],
    ['brineWall', 'Brine Wall', 1, 'Defense', '≈', [{ block: 7, heal: 2 }, { block: 8, heal: 2 }, { block: 10, heal: 3 }, { block: 12, heal: 4 }]],
    ['maelstrom', 'Maelstrom', 2, 'Water Attack', '🌊', [{ damage: 5, hits: 2, bind: 2 }, { damage: 6, hits: 2, bind: 2 }, { damage: 7, hits: 2, bind: 3 }, { damage: 8, hits: 2, bind: 4 }], { element: 'water' }],
    ['conduit', 'Conduit', 1, 'Skill', '➰', [{ stormcharge: 4, block: 3 }, { stormcharge: 5, block: 3 }, { stormcharge: 5, block: 5 }, { stormcharge: 6, block: 6 }]],
    ['overloadBurst', 'Overload Burst', 3, 'Lightning Attack', '⫯', [{ discharge: 8 }, { discharge: 10 }, { discharge: 12 }, { discharge: 15 }], { element: 'lightning', pierce: true }],
    ['tidalHook', 'Tidal Hook', 1, 'Water Attack', '⤳', [{ damage: 5, follow: { after: 'Defense', damage: 5 } }, { damage: 6, follow: { after: 'Defense', damage: 5 } }, { damage: 7, follow: { after: 'Defense', damage: 6 } }, { damage: 9, follow: { after: 'Defense', damage: 7 } }], { element: 'water' }],
    ['seaSpray', 'Sea Spray', 0, 'Healing', '✚', [{ heal: 3, aether: 1 }, { heal: 4, aether: 1 }, { heal: 5, aether: 1 }, { heal: 6, aether: 2 }], { exhaust: true }],
    ['coralBastion', 'Coral Bastion', 2, 'Defense', '⬡', [{ block: 12, bind: 3 }, { block: 14, bind: 3 }, { block: 17, bind: 4 }, { block: 20, bind: 5 }]],
    ['ripCurrent', 'Rip Current', 1, 'Water Attack', '≋', [{ damage: 6, breach: 1 }, { damage: 7, breach: 1 }, { damage: 9, breach: 2 }, { damage: 11, breach: 2 }], { element: 'water' }],
    ['stormDrum', 'Storm Drum', 1, 'Lightning Attack', '⚡', [{ damage: 4, hits: 2, stormcharge: 2 }, { damage: 5, hits: 2, stormcharge: 2 }, { damage: 5, hits: 2, stormcharge: 3 }, { damage: 6, hits: 2, stormcharge: 3 }], { element: 'lightning' }],
    ['galeWatch', 'Gale Watch', 1, 'Skill', '👁', [{ draw: 2, stormcharge: 2 }, { draw: 2, stormcharge: 3 }, { draw: 2, stormcharge: 3, block: 3 }, { draw: 3, stormcharge: 3 }]],
    ['leviathansCall', 'Leviathan\'s Call', 3, 'Water Attack', '🐋', [{ damage: 19, heal: 4 }, { damage: 23, heal: 4 }, { damage: 27, heal: 5 }, { damage: 31, heal: 6 }], { element: 'water' }]
  ],
  chronospire: [
    ['clockTap', 'Clock Tap', 0, 'Attack', '⏱', [{ damage: 3, drawNext: 1 }, { damage: 4, drawNext: 1 }, { damage: 5, drawNext: 1 }, { damage: 6, drawNext: 1 }]],
    ['escapement', 'Escapement', 1, 'Defense', '⚙', [{ block: 6, charge: { block: 5 } }, { block: 7, charge: { block: 6 } }, { block: 9, charge: { block: 7 } }, { block: 11, charge: { block: 8 } }]],
    ['minuteVolley', 'Minute Volley', 2, 'Attack', '⁂', [{ damage: 3, hits: 3, follow: { after: 'Attack', damage: 3 } }, { damage: 4, hits: 3, follow: { after: 'Attack', damage: 3 } }, { damage: 4, hits: 3, follow: { after: 'Attack', damage: 4 } }, { damage: 5, hits: 3, follow: { after: 'Attack', damage: 4 } }]],
    ['skipAhead', 'Skip Ahead', 1, 'Skill', '⏩', [{ draw: 2, drawNext: 1 }, { draw: 2, drawNext: 1, block: 3 }, { draw: 3, drawNext: 1 }, { draw: 3, drawNext: 2 }]],
    ['frozenSecond', 'Frozen Second', 2, 'Defense', '⧗', [{ block: 9, bind: 4 }, { block: 11, bind: 4 }, { block: 13, bind: 5 }, { block: 16, bind: 6 }]],
    ['woundSpring', 'Wound Spring', 1, 'Attack', '⌛', [{ damage: 6, charge: { damage: 6 } }, { damage: 7, charge: { damage: 7 } }, { damage: 9, charge: { damage: 8 } }, { damage: 11, charge: { damage: 9 } }]],
    ['hourHand', 'Hour Hand', 3, 'Attack', '⏳', [{ damage: 15, breach: 3 }, { damage: 18, breach: 3 }, { damage: 22, breach: 4 }, { damage: 26, breach: 4 }]],
    ['recoilSpring', 'Recoil Spring', 1, 'Attack', '↺', [{ damage: 5, block: 4 }, { damage: 6, block: 5 }, { damage: 8, block: 6 }, { damage: 10, block: 7 }]],
    ['tempoShift', 'Tempo Shift', 1, 'Skill', '◇', [{ modes: [{ damage: 8 }, { block: 8 }] }, { modes: [{ damage: 9 }, { block: 9 }] }, { modes: [{ damage: 11 }, { block: 11 }] }, { modes: [{ damage: 13 }, { block: 13 }] }]],
    ['entropyRay', 'Entropy Ray', 2, 'Attack', '✷', [{ damage: 8, poison: 4 }, { damage: 10, poison: 4 }, { damage: 12, poison: 5 }, { damage: 14, poison: 6 }]],
    ['mainspringGuard', 'Mainspring Guard', 2, 'Defense', '⛨', [{ block: 12, drawNext: 1 }, { block: 14, drawNext: 1 }, { block: 17, drawNext: 1 }, { block: 20, drawNext: 2 }]],
    ['zeroHour', 'Zero Hour', 3, 'Attack', '✹', [{ damage: 8, hits: 3 }, { damage: 9, hits: 3 }, { damage: 11, hits: 3 }, { damage: 13, hits: 3 }], { pierce: true }]
  ]
};
for (const [w, list] of Object.entries(EXPANSION_WAVE_2)) EXPANSION_CARDS[w].push(...list);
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
