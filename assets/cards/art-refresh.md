# Card illustration refresh

Replaces the procedural emblems imported from Claudebound with detailed
pixel-art scenes. Images are generated with the built-in image generation tool,
then packaged as 512 × 512 WebP files with `tools/art-refresh/package.py`.

Exact prompts, output paths, references where used, and completion status are
tracked in `tools/art-refresh/prompts.json`. The original style reference is
`assets/cards/level0/strike.png`: crisp pixel clusters, richly shaded materials,
dark navy shadows, jewel-tone magic, and atmospheric cyan/violet lighting.

## Current status (Round 624, 2026-12-02)

**Every card has its own picture at every level.** A check of all 98 cards against the picture the game shows
(`cardArtPath`) found no missing files, no placeholders, no pictures shared between cards and no copied levels, except
Static, a curse card that never upgrades and shows one picture at every level on purpose.

- Round 620: Scorching Sands, Skydive, Wind Wall and Stormbell Toll had only placeholder symbols; their base paintings
  (Canva) are in. Rounds 622-623: all 12 of their upgrade pictures.
- Round 624: Elder Root's base (level 0) painting (Canva, drawn from its level 1 as a calmer version); until now level 0
  showed level 1's picture.
- The Mirrorguard, Prism Lance, Arc Bulwark, Lunar Edict, Phantom Resonance, Sovereign Gale and Tidebound upgrades, and all
  four stages of the seven Chronospire cards, listed here as remaining in October, were done since (Round 180 and later).
- 17 starter cards (Strike, Guard, Focus, ...) keep their original illustrations (`.png`, a gold-tinted level 3); they are
  full paintings, not emblems. **Owner (Round 625): "older style is fine, its actually better": keep them; don't propose
  redrawing them.**

To add or replace a picture: package it as a 512px WebP at `assets/cards/level<N>/<id>.webp`, list its stage in
`refreshedCardArt` (`assets/cards.js`; a missing stage shows the one below) and in `tests/card-art.test.cjs`, and bump the
`cards.js?v=` tag in `index.html` and `compendium.html`. Canva (connector) is the current generator for card art: give it the
card's existing picture as the reference so the levels match.

## Round 878: 62 new cards on stand-in art

These show an archived painting (`tools/expansion_standins.py`) until their own art is drawn. When one gets real art, add it to `refreshedCardArt` and take it out of the tool's table.

- **Neon Aftermath**: Firewall Breaker (`firewallBreaker`), Neon Rush (`neonRush`), Rootkit (`rootkit`), Holo Decoy (`holoDecoy`), Pulse Cannon (`pulseCannon`), System Overload (`systemOverload`), Data Siphon (`dataSiphon`)

- **Solaris**: Ember Dash (`emberDash`), Mirage Ward (`mirageWard`), Solar Flare (`solarFlare`), Dune Strider (`duneStrider`), Sunforged Aegis (`sunforgedAegis`), Kiln Burst (`kilnBurst`), Helios Lance (`heliosLance`), Glass Storm (`glassStorm`), Caravan Cache (`caravanCache`), Scorch Mend (`scorchMend`)

- **Sky Isles**: Feather Dart (`featherDart`), Cloud Piercer (`cloudPiercer`), Storm Veil (`stormVeil`), Sky Hook (`skyHook`), Jetstream (`jetstream`), Zenith Dive (`zenithDive`), Wind Rider (`windRider`), Arc Storm (`arcStorm`), Aero Barrier (`aeroBarrier`), Skyforge Hammer (`skyforgeHammer`), Thermal Lift (`thermalLift`), Crosswind (`crosswind`)

- **Elaris**: Canopy Crash (`canopyCrash`), Spore Lance (`sporeLance`), Vine Snare (`vineSnare`), Photosynthesis (`photosynthesis`), Venom Bloom (`venomBloom`), World Tree's Wrath (`worldTreeWrath`)

- **Vespera**: Ion Shell (`ionShell`), Volt Lash (`voltLash`), Surge Tide (`surgeTide`), Thunder Release (`thunderRelease`), Crystal Lattice (`crystalLattice`), Stormglass Blade (`stormglassBlade`), Undertow (`undertow`), Lighthouse Beam (`lighthouseBeam`), Squall Surge (`squallSurge`), Tide Turner (`tideTurner`), Galvanic Mend (`galvanicMend`), Thunder Siege (`thunderSiege`)

- **Chronospire**: Tick Strike (`tickStrike`), Gear Guard (`gearGuard`), Pendulum Swing (`pendulumSwing`), Time Loop (`timeLoop`), Stasis Field (`stasisField`), Epoch Cleave (`epochCleave`), Second Hand (`secondHand`), Chrono Ward (`chronoWard`), Hourglass Bolt (`hourglassBolt`), Rewind Strike (`rewindStrike`), Gearstorm (`gearstorm`), Paradox Shield (`paradoxShield`), Overwind (`overwind`), Temporal Echo (`temporalEcho`), Causality Break (`causalityBreak`)
