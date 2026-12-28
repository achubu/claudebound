# Aethercede: notes for Claude sessions

Aethercede is a browser card-battler/exploration game in vanilla JS with no
build step. Open `index.html` directly. `compendium.html` is the card
gallery; `arena.html` is a standalone prototype and is left untouched.

**`CODEX-NOTES.md`** records Codex's generation review and recommendations for Claude; check its pinned baseline before acting.

**`NOTES.md`** holds the owner's ideas for later (not to build until asked); remind the owner of them when
relevant. **Read `CHANGES.md` first.** Every round of work (Round 1 to Round 897) is
logged there with its reasoning. Add a new `## Round N:` entry for each
change set.

## How the code is put together

- **Script order matters (see `index.html`):**
  - `save-migration.js` (copies old `cardbound-` storage keys to
    `aethercede-`), then `neon-city.js`, then `cards.js`, then the inline game script, which holds
    the `rooms` literal for Neon Aftermath.
  - Then `elaris-wildlife`, `expansion`, `encounter-depth`, `boss-tactics` (Round 687: non-duel bosses choose each move by rules, decided once when forecast; 95% health; off in the harness unless `TACTICS=1`), `talent-matrix`,
    `aether-deck` (Round 637: the side deck, Pitch/Aether and enemy afflictions are locked in Neon Aftermath until the Thorn
    Warden falls, `sideUnlocked`; the harness unlocks them unless `SIDE_LOCK=1`), `card-variety`, `battle-hud`, `sun-revenant`.
  - Then `combined-rooms`, `diagonals`, `city-paintings`, `organic-paths`, `plazas` (Round 232),
    `organic-areas`, `exploration`, `neon-world`, `solaris`, `chronospire`,
    `sky-data`, `wilds-data`, `vespera-data`, `chronospire-data`, `tile-worlds`, `chrono-gen` (Round 377: the Chronospire's rooms are generated from `state.seed`), `world-cards`, `world-mechanics`, `stagger`, `card-mechanics`, `chain` (Round 261: ⛓ Chain N bonuses after N cards played this turn), `card-expansion` (Round 878: 62 more cards; Round 889: 72 more, `EXPANSION_WAVE_2`; Round 892, owner: the same number of cards in each world: 68 more, `EXPANSION_WAVE_3`, so every world holds 56 cards counting packs, counters and its bosses' cards (`tests/card-expansion.test.cjs`); `EXPANSION_CARDS`; each built from effects the game already resolves; archived paintings stand in, `tools/expansion_standins.py`, until their own art is drawn), `pressure`, `pickups`, `cardsmith`, `gear`, `armor-scale` (Round 262: your Armor grows with the world), `gear-rules` (Round 284: each gear piece also changes a rule; bosses a little tougher while you wear gear), `waypoints` (Round 229: each world's first Nexus Waypoint stands three rooms in, alone in its room), `boss-waypoints` (Round 640: a third waypoint two rooms from each final boss, `lateWaypointRoom`, `nexusKeys`; use `nexusKeys(world)` wherever all of a world's waypoints are meant), `deck-choice` (Round 233: new cards wait in the collection; +1 deck slot per boss), `deck-presets` (Round 256: three favorite decks), `room-preload`, `item-reach` (Round 275: walkable pads around every item, for player movement only), `npc-greetings` (Round 281: the merchant and Cardsmith greet you once), `bounty-plan` (Round 286: each patrol's bounty is fixed before the fight and shown on its map label; bounties pay XP), `boss-doors` (Round 645: switch, quest and puzzle locks on the boss doors; loads after `quest-npcs`), `hack-guide` (Round 665: Patch, the Refuge's hacker, alone in the city's third quiet room, `hackGuideRoom`; her first talk gives Packet Sniff and Ghost Protocol, which no battle gives any more, and explains Hack), `room-objects` (Round 663: `roomObjects(key)`, every object a room holds from every system, one list for the rules and tests; **a new kind of object is added there**; `roomFits(key, type)` says whether a room has a spot that breaks no rule, so systems choosing a room for an object take one that fits), `bounty-boards` (Round 894, owner: one contract per board, the board near its target, bounties in every world: three Wanted rogues per world (`WANTED` in `city-nights.js`, rewards by `WANTED_SCALE`), each rogue's room and its own board's chosen together, `bountyPlan`, the board in a free room next door (or the rogue's own room); loads right after `room-objects`, whose list it joins; `tests/bounty-boards.test.cjs`), `world-materials` (Round 895, owner: a material per world, `WORLD_MATERIALS`, scattered one piece to a room near the room's outer edge (`matRooms`, `matSpot`; small pickups, not objects: not solid, not in `roomObjects`, kept `MAT_OBJECT_GAP` from objects), growing back after `MAT_REGROW_MS`; the world's Cardsmith trades `MAT_PACK_COST` for a booster pack of that world; `tests/world-materials.test.cjs`), `quest-tracker` (Round 656: after `boss-doors`; a narrower HUD panel, 260px, with tracked quests under it, `questTrack`, up to three, new quests tracked while there is room; a Track button on each quest), `quests` (Round 287: quests from shrines, campfires and caches; **Round 613: where a world has a drawn cast (every world since Round 617), its six quests come from NPCs instead** (`assets/quest-npcs.js`, `QUEST_NPC_WORLDS`, art in `assets/characters/npcs/`, cut with `tools/cut_npc_sheet.py`), each alone in a room near the start, holding only quests (owner: rewards stay on the objects), each with a short half-funny, half-serious story; the Quests screen, one log per world since Round 289; Round 381: six per world, each paying a loot card; Round 522: the quest mark is a drawn gold "!", `questMarkSVG`), `city-nights` (Round 298: Neon Aftermath only: the Wanted Board and three rogues, the Blackout breakers and the Afterlight Vault, four more city events), `world-relays` (Round 345: the Blackout puzzle themed for every other world: three switches open a vault; Round 350: each start-room object moved to its own room near the start, `quietItemRooms`, so no room holds more than one object and no first room any), `spot-fixes`, `chrono-locks` (Round 379), `city-gen`, `world-routes` (Round 857: each world is routed (Round 865: the Chronospire on its own generator, `chronoGraph`: a corridor of `CHRONO_CORRIDOR` rooms, each step of its chain ahead of the last, levels rising by wing toward each mini-boss, its plan read off the map by `chronoRoutePlan`; Round 866, owner: its quest givers may stand inside a sealed wing, never in a boss room): a corridor from the start to a hub, a road to each boss in the order met with levels rising along it, bands with their own loops, a shortcut after each mini-boss locked until it falls (`route:<room>`); doors are rewritten once at load in the source tables, so read `ROUTES[world]` for the plan, never assume the old open grid; `regionDistanceFrac` follows the route's levels; Round 860: `route-placement` (after `hack-guide`) puts objects in route play order, `routePlayOrder`: the corridor and hub hold only the first waypoint, Patch and the hunt giver at the hub (`routeReserved`); givers before their bosses, one switch per boss road). (`solaris-data.js` loads just before `expansion.js`.)
  - Then `touch-controls`, `map-terrain`, `enemy-labels`, `layout-polish` (Round 187: room camera/placement
    on desktop and phones, phone battle layout; styles in `layout-polish.css`, loaded last), `cycle-card` (Round 236: Sift and
    its discard choice), `enemy-drops` (Round 380: each regular enemy drops its one card, `ENEMY_CARD`; the rest of a world's pool is its loot, `worldLootPool`, given by its quests, vault and hidden chests in turn; give a new enemy a card there and keep new loot sources on `worldLootCard`; Round 513: a hidden chest's rewards show in one pop-up, `showChestRewards`), `hybrid-cards` (Round 680: Elaris's six Aetherbloom cards cost energy and Aether, `aetherCost`, shown only as the ◆ badge on the card; each adds a side-deck effect; loot only; `tests/hybrid-card-face.cjs` checks nothing on the card is covered), `sky-storm` and `status-dots` (Round 237), `attack-boost` (Round 240), `charge-swipe` (Round 242),
    `enemy-pairs` (Round 243: two enemies at once from the Sky Isles on), `enemy-boxes` and `hit-boxes` (Round 858: a fight starts when the hero's body touches the creature as drawn, `enemyDrawnBox` from `ENEMY_BOX`, measured by `tools/enemy-boxes.cjs`, re-run it when creature sheets or their map CSS change; a tap on an object's picture is aimed at it, `tapAimAt`, and opens it on reaching it; a tapped enemy is followed), `enemy-armor` (Round 244; doubled in Round 262; Vespera +10% in Round 266), `armor-hud` (Round 262: enemy Armor beside its health, 🛡 −N popups), `enemy-traits` (Round 265: every enemy has its own move pattern and trait; none repeat within a world), `boss-twists` (Round 283: each boss's signature twist, Phase 2 at half health, Overdrive; off in the harness unless `BOSS_TWISTS=1`), `enemy-temper` (Round 253: 🔥 Fierce / 🛡 Hardy tempers and ±15% attack rolls), `battle-recap`
    (Round 211: the final turn on the victory screens), `tutorial` (Round 226: a new journey's guide and
    starting-deck pick; it hangs off the New journey buttons, not `newGame()`), `battle-chips` (Round 254: every
    battle-screen effect as a one- or two-word chip with a hover/tap bubble; keep new battle text short or it gets chipped), `juice` (Round 285: floating numbers, shake, flashes and Web Audio sounds; 🔊 mutes), `talent-tree` loads right after `ui-clarity` (Round 640: the compact talent tree, one branch at a time, `.tt-*`); `ui-clarity` (Round 292: six top-bar buttons, with Save in the Menu; Round 295: the Aetherlink Gauntlet is a section of the Gear screen; End turn glows when nothing is playable; Round 293: no encounter bar, one-line forecasts, slim Pitch buttons; Round 294: a ✕ on every top-bar screen, a compact Character page and Deck screen; Round 296: the Character stat breakdown and the quest log's exploration panel; Round 344: the stats open from a 📊 Stats button), `item-names` (Round 325: no name labels under interactable objects and a softer glow; the name pops up above the object
    when you interact with it), `world-font` (Round 326: all text in the world view, HUD and buttons included, is one
    style and one on-screen size, 10% smaller than the old enemy labels; menus and battle keep their own type), `hero-wear-looks` and `hero-wear` (Rounds 554-555: worn gear
    drawn on the hero; **Round 703 (owner: gear just covers the base, it isn't a precise fit): gear is placed by `tools/gear_place.py`: ChatGPT draws one clean picture per view (`tools/gear-art/<look>/`), the tool places each whole, turned to the frame and one size per view, choosing angle, spot and picture so the hero's part is covered (`COVER` colours; boots cover the shoe and go over the pants); placements in `tools/gear-place/<look>.json`; `tests/gear-place.test.cjs`; cyber-boots are its first look. `tools/fit_gear_look.py` (traced outlines, stretched pictures) is retired. Round 704 (owner: resize, don't cut): `size`/`--resize`; keep one size per direction (sizes per frame flicker); nothing may leave the cell. Round 705 (owner: distort or transform gear to fit): `sx`/`sy`/`skew` per part, `--stretch`; a shape chosen freely per frame flickers, so keep boots at one shape per direction; stretching is for pieces that follow a limb. **Round 706 (owner): boots are laid on the hero's soles, bent to his foot and cut at the trouser hem**: `--soles --fit foot --reach 6 --shift 5 --warp 2 --under pants --ymin 170` (in that order; `spec.under` makes the cut when drawing). **Round 707 (owner): ChatGPT draws the hero wearing each piece in all 36 frames** (`tools/gear-sheets/README.md`: reference grids, prompt, `tools/gear-sheets/<look>/<dir>.png`); only the piece is lifted onto the game's hero (never the drawn head, except a helmet's). **Round 709: `tools/gear_sheet_lift.py <look> --cover <part>` lifts it (what ChatGPT changed is the piece); the live cyber-boots come from it; `tests/gear-sheet-lift.test.cjs`. Round 711 (owner): only the boots until all 36 frames are right; review in `tools/gear-sheets/cyber-boots/review/`. Round 712 (owner): the simple hero's hips are wrong (`tools/hero_hips_check.py` against the original); a new base is being made from the original, belt and pouch removed six frames at a time (`tools/hero-sheets/`); Round 713 (owner): by ChatGPT, one small task at a time, reviewed 1-6 frames at a time; Round 714: `tools/hero_task_review.py <task>` numbers them 1-6 and the owner signs off on each (`tools/hero-sheets/r712/signoff.json`). Round 715 (owner): from scratch: ChatGPT draws a new base hero in the same 36 poses, no belt, pouch, wristbands or gauntlet, clean divisions between garments (sleeve hem, waistline, trouser hem, shoe top), so each gear slot has its own area; `CHATGPT-NOTES.md` Round 715.** **Round 753 (owner): the walk is redrawn by ChatGPT one view at a time so arms and legs alternate (`tools/build_walk_redo.py`, `tools/hero-sheets/walk753/out-<view>.png`, used by `build_new_base_hero.py`); gear waits for it. Round 757 (owner: "only use gpt graphics"): ChatGPT's frames go in unedited, only keyed off magenta and halved; never patch, fill or outline them; send flaws back to ChatGPT. Round 758 (owner: "your 36 frames are choppy and missing pieces"): the key clears only near-pure magenta (`LO, HI = 20, 60`, specks under 8px) so every pixel he drew stays, and the hero is drawn smoothed (`image-rendering:auto`), not pixelated. Round 764 (owner: cuts where the arm swings, "fixed permanently"): ChatGPT draws each frame whole (never the old body kept pixel for pixel with new arms pasted on; whatever a moving limb uncovers is redrawn with its outline), and every sheet he sends is checked with `python3 tools/hero_join_review.py <sheet> <out.png>` (close-ups of the arm-swing band) before it goes in. Round 765 (owner: front and back look different): the front is the model; a view's redrawn standing frame goes in as `out-<view>-idle.png` (one 384x512 cell, column 0).** **Round 779 (owner: old gear was drawn on the redrawn hero; "make sure this can't happen again"): every worn look carries the hero sheet it was fitted to (look.json `hero`, `tools/hero_look_add.py --stamp`); a look fitted to another sheet is left out of the game and fails `--check` (`tests/look-stamp.test.cjs`), so whenever the hero is redrawn, rebuild or redraw every look and stamp it; Round 863: the fingerprint covers only where a look sits (look.json `heroArea`, `look_area`), so redrawing a few frames flags only the looks on those pixels (`--check` names them). Boots drawn by ChatGPT on the walk frames go in with `tools/build_sheet_look.py <look>` (`tools/gear-sheets/<look>/sheets.json` says which game cell each frame is; it refuses frames the game no longer draws; a look may have only some rows, look.json `rows`). Round 784: overlapping pieces: a look drawn on the hero already wearing another (`sheets.json` `"_on"`, look.json `for`/`with`) replaces its piece and is drawn after the other when both are worn; `clash` leaves a piece off until that pair exists (`heroWearPairs`, `tests/look-pairs.test.cjs`). **Round 786 (owner): ChatGPT uploads the gear picture as he generated it (`gen-<n>.png`, any size); `tools/sheet_register.py` lines each frame up and the piece is taken within the look's `"_band"`; never ask him for a sheet at the input's size or grid (fitting it pasted his picture over the input, and the old clothes showed through). Round 787: frames are lined up on the rows outside `"_band"`; `"_near": 3` (chest) drops his redrawn skin, khaki and belt a pixel off, so one piece never covers another with old clothes.** The pants, chest, gloves and belt looks were deleted (cut for an earlier hero; their loot pictures stay, `GEAR_LOOT_ITEMS`), and so were the old fitting tools (`gear_place`, `gear_sheet_lift`, `fit_gear_look`, `build_base_hero`, `armor_frames`, `gear_front_art`): what is said of them below is history.** **Round 752: a piece ChatGPT drew on all frames goes in with `tools/build_drawn_look.py <look>` (overlay plus `erase.png`, what it hides, cleared before the overlay; `"drawn": true`; the Neon Helm first; `tests/drawn-look.test.cjs`; Round 769: when a hero frame is redrawn, rebuild the look: each frame's piece follows the head in whole pixels).** **Round 734 (owner: "put the new base character sheet in game"): the game draws ChatGPT's new base hero** (no belt, pouch, wristbands or gauntlet), built by `tools/build_new_base_hero.py` from `tools/hero-sheets/r712/out-*.png` (keyed off magenta, halved into the 256px cells; the right-facing row is the signed-off left row mirrored; all 36 frames drawn since Round 735; never use a drawing warped to fill the guide's outline, Round 735); the original hero is in `unused assets/characters/protagonist-walk9-r695.png`, which `tools/base_hero_check.py` measures against; the helmets' backs are fitted to the new head (`tools/helm_back_fit.py`; Round 791: one size for the whole back row, `tests/helm-steady.test.cjs`); Round 770: `tools/helm_hair_erase.py` (run by `helm_back_fit.py` and `build_drawn_look.py`; `--check` in `tests/helmets.test.cjs`) hides the hero's hair, and anything above the helmet's top, wherever it would show outside a worn helmet (Round 771: and small scraps of him cut off beside it); Round 771 (owner: side helmets too long): `tools/helm_side_fit.py` fits each older helmet's side rows, and since Round 772 (owner: cover the chin; fronts like the black one) its front rows too, one size per row, the smallest that covers what the Neon Helm covers in each frame, chin included, then refits the backs (`--check` in `tests/helmets.test.cjs`). **Round 731 (owner: "put the clean 36 frame main character back in"): the game drew the original hero again** (`assets/characters/protagonist-walk9.png`, the pre-Round 698 sheet); the simple hero with the gauntlet is kept in `unused assets/characters/protagonist-walk9-r709.png`, and `tools/gear_sheet_lift.py`, `tools/gear_place.py` and `tools/build_base_hero.py` read or write that copy, since the gear is drawn on the simple hero. **Round 698 (history since Round 731): the game drew the simple hero (ChatGPT's Round 696 sheet `protagonist-walk9-simple.png`, plain tee and trousers) with the Aetherlink gauntlet (`looks/aetherlink/overlay.png`) over it, built into `protagonist-walk9.png` by `tools/build_base_hero.py`; every look is to be refitted to it, covering all it should in all 36 frames and following each frame's angle (owner); `CHATGPT-NOTES.md` Round 698.** **Round 603: the gear was rolled back: the game draws the original hero** `assets/characters/protagonist-walk9.png` (2304x1024, 9 columns: idle + an 8-step walk) with each worn look as one plain overlay in slot order (looks in `assets/characters/looks/`; Round 618: the first, ChatGPT's graphite `cyber-chest`; Round 621: `cyber-pants`; Round 626: `cyber-boots`, `cyber-gloves`, `cyber-belt`; Round 627: `neon-helm`; Rounds 598-602's four-step hero is in `unused assets/characters/hero-four-step/`); armour is being added one frame at a time with Gemini; **add a look with `tools/hero_look_add.py <hand-off folder> --name <look>`** (writes `assets/hero-wear-looks.js`); Round 676: after adding a helmet look run `python3 tools/helm_back_fit.py` (its back view fitted to the head as its front is); everything below about the 36-frame sheet, clear patches, default layers and `tools/wearable_add.py` is now the Gear Studio's legacy process only (`gear/legacy-looks.js`); **adding a look is `tools/wearable_add.py`, the whole process in `tools/art-refresh/wearable-gear.md`**; Round 559: looks are fitted on the beltless base `protagonist-walk9-base.png`, the brown belt is the belt slot's default look; Round 562: the **Gear Studio** at aethercede.com/gear, `gear/index.html`, and `--from`/`--review`; Round 563: fit templates per slot and the Aetherlink mask in `gear/templates/`; **Round 593: the layered hero** (`tools/wearable_add.py`: `layered_parts`): the game draws on `protagonist-walk9-layered.png` (today's hero, with ChatGPT's bare underlayer `tools/art-refresh/wearable/underlayer/` only inside the gear slots' areas) and, for each empty slot, its default layer (`assets/characters/wearable/default-layers/<slot>.png`, today's hero's own pixels there; overlaps go to the earlier slot, the belt's are exactly the brown belt), so nothing worn looks like today's hero (`--check`) and new gear is one overlay per slot; the underlayer is never shown alone; Round 590: the helmet template reaches `HELM_CHIN` (16px) below the head for cheek and chin guards, and ChatGPT's rig (`tools/art-refresh/wearable/rig/`) sizes a helmet by the head and keeps its own outline below; Round 564: `gear-recipe` (loaded before `hero-wear`) draws designed gear from `gear/recipes/<itemId>.json`; Round 580: **designed gear is on hold**, `HERO_WEAR_USE_RECIPES = false`, ChatGPT draws all gear; see NOTES.md), then `duel-boss` (Round 681: the Thorn Warden fights as a card player, `DUEL_BOSSES`: a deck, a face-up hand, one card a turn, unseen choice; **Round 700: every boss and mini-boss in the game duels** (`DUEL_DECKS`: each world's own basics and cards, `DUEL_FINISHERS`, health and card damage tuned per boss in `DUEL_HP` / `DUEL_DMG`; a boss's cards needn't match the player's numbers, owner), **he draws a fresh hand of three each turn** (`DUEL_HAND`), and **he announces nothing** (owner): no forecast bubbles, summary or log lines; everything, the finisher's countdown included, is on the cards in his hand, and the player decides what to do with it; his cards ramp each reshuffle; his reward is one of his cards; off in the harness unless `DUEL=1`; Round 686: the Lunar Enforcer and the Crown Sentinel too; Round 687: each has its own basics (`basic: true`) and a finisher revealed at half health, played two turns later (`finisher`, `duelCheckFinisher`); the panel is a strip above the hand; Round 682: 🥀 Blight, Withering Thorn; Round 683: **counter cards**, ⚑ on the card, loot in their world via `COUNTER_CARDS` (Round 857: given by that world's quests, each by the quest finished just before its boss, `questCounterPlan`; never chest or vault loot); owner: a deck with one should win over 50%; **Round 852 (owner): a counter never names a boss: it answers a kind of card (`counterVs`, `COUNTER_VS`: heavy, strike, guard, heal, draw, afflict, finisher) and works against any enemy for the rest of the fight; every boss deck leans on its own pair of kinds, `DUEL_APPROACH`, no two alike**), `boss-loss` (Round 682; Round 827, owner: after ANY defeat, boss or regular, lose 1 random card (Round 828: a gamble, never shown before it's taken) or 3 cards of your choice from the active deck, `lossKeepRandom`/`lossChooseCards`, offered when the deck has 3+ non-Soulbound cards; a defeat pays no XP), `aetherlink-abilities` (Round 684: ability crystals, 👁 Foresight and ✖ Disrupt, once per fight each from the battle screen's Aetherlink panel, which appears only once you own one; first defeat of each world boss and a quarter of elite crystals; add new abilities to `ABILITY_CRYSTALS`; Round 700: ⛔ Veto and 🔮 Glimpse, for duels only, `duelOnly`), `counter-cards` (Round 685: counter cards, `COUNTER_DEFS`; Round 852: each answers a kind (`counterVs`) from its first play to the end of the fight; guard, heal and draw are cut when his card resolves, so a countered card is a wasted turn; a new boss gets an approach in `DUEL_APPROACH` and its world a counter for its first kind (`tests/counter-cards.test.cjs`); the sim bot plays a counter whose kind the enemy uses, `counterUseful`), `blind-seal` (Round 854: 🕶 Blind, his hand face down for your next 2 turns, and ⊘ Aether Seal, no side deck for 2 turns; afflictions carried by boss cards), `boss-return` (Round 867, owner: each defeat of a boss makes its next fight 2% stronger, compounded, and adds one card to its duel deck, `state.bossWins`, `bossReturnCards`), `booster-packs` (Round 869: every card's power, `cardPower`, and rarity by rank within its home world, `cardRarity` (Round 875, owner: Common 40% / Rare 28% / Super Rare 18% / Ultimate Rare 10% / Transcendent 4%, `CARD_RARITIES`; hand-set ones in `CARD_RARITY_SET`), shown as the card's border colour; the elite and species quests pay a 3-card booster pack (Round 874, owner) from this world and earlier ones, rarer cards rarer (`PACK_ODDS`), opened with a tear-and-flip animation; pack art per world in `PACK_ART`, shown as drawn with no crimps or lettering (owner, Round 872), prompts in `tools/art-refresh/booster-pack-prompts.md`), `leaders` (Round 890, owner: like One Piece TCG's leader, "loose", and "call it something other than leader card": shown to players as **Vanguards**, code names `leader*`: a card outside the deck, chosen on the Deck screen (`state.leader`), that opens each fight (`opening`), gives its own world's cards +2 damage or Block (`cardHomeWorld`, any card still allowed) and acts once a turn for 1 energy from a strip above the hand (`useLeader`); the Wayfarer from the start, each world's own from its final boss's first defeat, waiting until chosen; openings and abilities play as short-lived hidden cards through `playCard` (`b.firingUid`), never in a pile or in `defs` after; emblems until portraits exist, `LEADER_ART`; `tests/leaders.test.cjs`), `card-twists` (Round 891, owner: "a lot are the same, try to add new mechanics to duplicates": eleven mechanics (Execute, Mark, Last Stand, Salvage, Leech, Recall, Recoil, Thorns, Delayed, Brace, Surge) on 35 new cards, `TWIST_CARDS`; it twists `attackBoostBase` too, since attack cards are rescaled per world from that snapshot; `tests/card-twists.test.cjs` fails if two new cards at one cost play alike), `audio` (Round 896, owner: "fits the techno world vibe with bass": all sound made in the browser; a techno track per world, `WORLD_MUSIC`, in three modes, `MUSIC_MODES` explore/battle/boss, built live by a step sequencer (`musicSong`/`musicStep`, crossfaded by `audioReconcile`), bass-heavy effects for every action, `AUDIO_SFX` (it takes over `juiceSound`); Music/Effects sliders in the Menu, and a small music player beside the Menu button (play/pause, skip: Auto then each world's track, volume; `audioSettings().pick`/`paused`); real files go in `AUDIO_TRACKS[world][mode]` / `AUDIO_SFX_FILES`; Round 897: the owner's songs in `AUDIO_SONGS` (file, title, level; `assets/audio/music/<world>-<mode>.mp3`), each resuming where it stopped; `tests/audio.test.cjs`, browser `tests/audio-render.cjs` (renders every track, checks bass share)), then
    `god-mode` (Round 198: any card wins, all waypoints and maps open; Round 788: every locked door open, every gear piece owned; while it is on, writes to the
    save keys are ignored, so leaving rolls back).
- **Features wrap earlier functions:** `const fBefore = f; f = function () {...}`.
  Prefer `function` declarations for new globals that other files test with
  `typeof`.
- **Six worlds, in `WORLD_ORDER` (Round 175), swapped in by `configureRegion(region)`:**
  - `city` is Neon Aftermath.
  - `elaris` is shown to players as **Solaris** (Round 149): 51 rooms built from
    flipped tiles by `tools/build_solaris.py` into `assets/solaris-data.js`. Round 192 cut three
    corner rooms and joined their neighbours with diagonal roads (`CUT`, `SOLARIS_DIAG`). Round 228: a new
    top-down look (`tools/prepare_solaris_tiles.py` first; tiles named `-s1` bring their own masks); the old
    landmark paintings are retired (`USE_LANDMARKS`).
  - `sky` is the **Sky Isles** and `wilds` is **Elaris** (the forest). Both are tile-built
    like Solaris by `tools/build_tile_world.py` into `assets/<id>-data.js`, and run by
    `assets/tile-worlds.js`. Stand-in tiles come from `tools/paint_placeholder_tiles.py`.
    Every new world is built this way. Round 197: the Sky Isles use the owner's top-down tiles
    (51 rooms, three cut for diagonal walkways: `cut`/`diag` in the data); since Round 204 they
    are a dense floating city walked on a glass deck. Run `tools/prepare_sky_tiles.py`
    (walk masks; Round 235: the owner's tiles in `src/owner/`, glass terraces) before building it. Round 225: Elaris uses the owner's
    forest (three lakes crossed by boardwalks); run `tools/prepare_wilds_tiles.py` before
    building it. It makes missing shapes by blending arms between tiles that share one base
    painting. Round 227: Vespera uses the owner's storm coast (three sea inlets crossed by piers);
    run `tools/prepare_vespera_tiles.py` before building it. Bump `TILE_ART_VERSION` in
    `assets/tile-worlds.js` when tile paintings change, so browsers fetch the new ones (Round 208).
  - `vespera` (levels 37-45) and `chronospire` (46-54) were rebuilt the same way in
    Round 179 (Chronospire is the layout turned on its side: 6 wide, 9 tall).
    `tile-worlds.js` swaps their room tables in place.
  - Round 377: **the Chronospire is generated, not painted** (`assets/chrono-gen.js`). The room graph, names, levels and roles
    stay as built; each room's roads, squares and buildings come from the journey's seed on a 16x10 grid of 50px
    cells, read by the walk mask (`chronoWalk`) and `plazas`; rooms are planned on first use. `paintChronoRoom()` draws it from three
    seamless textures and sixteen props (`assets/environment/chronospire/gen/`, `tools/prepare_chrono_gen.py`; bump
    `CHRONO_ART_VERSION` when they change; Round 536: a picture that fails to load is drawn empty, never waited on for ever). A seed change rebuilds it and `chronoFlushCaches()` clears the caches that
    don't carry the seed: add any new world-and-room cache there. Bump `CHRONO_GEN_VERSION` when the generator changes
    layouts (saves then restart the Chronospire at its gate). Round 378: pipe beds and chasms from world-wide noise
    (`chronoTerrain`), floor inlays, large set pieces.
  - Round 379: **the Chronospire's room map is generated too** (`chronoGraph`): three wings joined by two sealed doors,
    with the roles placed for a fixed order of play (Breaker 1 → Clockwarden's gear → Boss room 1, the Mainspring
    Colossus → Breaker 2 → Paradox Twin's gear → Boss room 2, the Hollow Hour → Breaker 3 → The Last Second).
    `chronoApplyGraph` rewrites the world's tables in place, so **read `TILE_WORLD_DATA.chronospire.roles` only after
    `configureRegion('chronospire')`**. `assets/chrono-locks.js` (after `spot-fixes`) puts `requires: 'chrono:<token>'` on
    the five doors, makes the relay switches the breakers, and writes the objective.
  - Round 383: the Chronospire's 54 rooms grow on an **8x11 grid** (an irregular shape; room keys run past `5,8`), and a
    room's floor is **shapes on a 25px grid** (`FG_COLS` x `FG_ROWS` = 32x20; `plan.shapes` for the painter, `plan.floor`
    for the mask): door stubs, roads in straight and 45-degree legs, eight-sided hubs and squares, loops and spurs.
    The owner rejected curved roads and round squares: keep the straight-edged look. `chronoMapTile` draws the Map screen's
    tile for a room from the same shapes. **Owner's plan: every world will eventually be built this way**; the Chronospire
    is where it is being ironed out. **Round 642 (owner: "have it built more like neon city"): the Chronospire is next onto the
    city's generator; prompts in `tools/art-refresh/chronospire-gen-prompts.md`.** **Round 673: the Chronospire is played on the city's generator** (`GEN_THEMES.clockwork`, `GEN_REGIONS.chronospire` / `GEN_CHRONO_LIVE`; art in `assets/environment/chronospire-gen/`; catwalk bridges cut by `tools/cut_chrono_bridges.py`; chasms a road crosses from `genLakeSet`, shared with Vespera); its room map, roles and locks still come from `chronoGraph` and `chrono-locks.js`, and **Round 679 retired the old generator** (its own plans, walk mask, scenery and art, `GEN_THEMES.chronospire`, `GEN_CHRONO_LIVE`; art in `unused assets/environment/chronospire/gen/`): everything below about `chronoPlan`/`chronoWalk`/the Chronospire's own layout and art is history. Round 679 (owner): the road is calmed (`tools/calm_texture.py`) and the Chronospire has no garden pictures (`parkpic-*` empty; parks are generated). A region's theme is `GEN_REGIONS[id].theme`, never its id. Its gates are
    sized to their door stubs; since Round 647 every world's gates are drawn by `doorGateBox` in `assets/boss-doors.js`.
  - Round 385: **scenery follows the streets** (`chronoRoomProps`): a district per room (`chronoDistrict`, four quarters
    with their own buildings in `CHRONO_DISTRICTS`), one landmark, rows of buildings on street-front lots with cobbled
    yards, lamps along the kerbs, clutter in the back lots. Add new building art to a district's table.
- **Rounds 387-389: Neon Aftermath is generated too** (`assets/city-gen.js` on the Chronospire's generator, theme
  `GEN_THEMES.city`; art in `assets/environment/city-gen/`). Its room map, names, bosses, gear and events stay; its rooms'
  roads, squares, terrain and buildings come from the journey's seed. The painted rooms, traced mask, nooks and
  `ROOM_SPOT_FIXES` below are history, kept in the code but no longer used by the city; Round 391 moved the paintings
  (`environment/rooms/`, `environment/world/`) to `unused assets/`.
- **Round 420: the top-down city's surfaces** are listed, with their rules, in `CITY_SURFACES` (`assets/chrono-gen.js`):
  sea, waterfront, waterfront edge, sidewalk, road (with lanes), curb, lot (under buildings), park, park edge, roof, wall,
  shop. Art is sorted in `assets/environment/city-gen/surfaces/<surface>/` and `props/<kind>/` (old 3/4 art in `legacy/`);
  add art with `tools/prepare_city_art.py`; `tools/art-refresh/city-surfaces.md` is the readable list and
  `tests/city-surfaces.test.cjs` keeps the registry, folders and walk rules in step. Never stretch art; no drawn stand-ins.
  Round 424: slots for park grasses, rubble, street lights, traffic lights, traffic signs and ruins (`cityStreetFurniture`,
  `cityParkRubble`, `cityIsRuin`); an empty slot places nothing, so nothing invisible blocks the way.
  Round 425: a storey is 36px on screen (the hero is ~60px tall; owner: get buildings close to the hero's scale without
  shrinking the hero); walls up to 62% of a lot; cars 72px, rooftop props 1.4x. Round 427: at least 3 floors (owner),
  storeys 42px; a shallow lot drops floors instead of squeezing them. Round 428: every block is filled (open rectangles of
  3x3+ cells left by the splitting become lots), each room is scored for bare paving (`genWorldScore`) and the lots are
  re-drawn when the worst room is over 20%; `tests/city-fill.test.cjs`. Round 430 (owner): **never mix two textures without
  a border between them**; every road and alley is the one `road-wet` texture. Round 436: cargo yards on the docks
  (`cityIsYard`, `cityYardCargo`; open ground, each piece blocks) and the homes quarter's own walls and roofs. Round 437: textures that don't tile were taken out; run
  `python3 tools/tile_check.py` after adding art (seam score; tiled previews to judge repeats by eye). Round 439: each
  quarter's walls, roofs and street floors in `CITY_DISTRICT_ART`; a ruin is an ordinary roof with a hole (`props/roof-hole/`). Round 441: storeys 50px; city objects 42px
  (merchant/Cardsmith 58px) via `#world.td-city`. Round 442: cars 61px; rooftop props keep 18px from a roof's edge;
  no roof texture with objects painted into it (an edge would cut them). Round 443 (owner): only art that fits the
  futuristic neon city (no old-world brick, cobbles, terracotta, clapboard, present-day cars); one traffic light per crossing;
  lamps evenly spaced along each kerb.
  **Round 445: the city's layout rules** (`genWorld`, pinned by `tests/city-layout.test.cjs`): a 25px sidewalk along every
  main road; lots cut from the buildable ground along the streets (rows 7-13 cells deep, lots 5-11 wide); a lot with room for
  three storeys of 42-50px is a building (`cityLotFloors`), a smaller one a yard (`cityYardPieces`: cargo, rubble or a
  parking lot) or a pocket park; nothing within 75px of the sea. A building's quarter, street side, wall and roof come from
  the city's plan (`l.district`, `l.south`, `l.wallN`, `l.roofN`), never per room: about half the buildings cross a room's
  edge. Ruins gather in blast zones (`l.zone`). Only ground joined to a room's streets is walkable. One paving per city;
  corners turn on `cornerR` (22px). `node tests/city-atlas.cjs [seed] [out.png] [x0,y0,cols,rows] [scale]` paints the whole
  city into one picture for checking by eye.
  Round 446: the coast is drawn from smooth fields over the world's sea cells (bays and headlands, shallows, wet sand,
  foam: the `coast` block in `paintChronoRoom`); `CITY_ROOF_KIT` says what rooftop kit each roof takes (none on glass or
  garden roofs); the city's Map-screen roads come from its street plan (`mapRoadNet`).
  Round 447: landmarks (`use: 'landmark'`, about 1 room in 4, `cityLandmarkBox`), street clutter on the main roads' sidewalks
  (`cityStreetFurniture`, `CITY_CLUTTER_H`), a lot's quarter from smooth noise at its own place (neighbourhoods), `l.south`
  looks past the sidewalk; soft edge bands on roads (gutters), parks, yards and building shadows.
  **Round 670: one scale rule for every world**: `GEN_SCALE` (sizes in hero heights by class of thing) and `GEN_SCALE_RULES` (a picture's class by its name) in `assets/chrono-gen.js`; `tests/scale.test.cjs` fails art drawn out of scale; `node tools/scale-sheet.cjs [world]` lines pictures up beside the hero. Give new yard, clutter or object art a class there. **Round 664: adding a world is `tools/new-world-checklist.md`: a tile world's room hooks come only from `genTileRooms(id)` (never copied by hand), and `GEN_REGIONS` (`rooms: 'city' | 'solaris' | 'tile'`) is the one list of generated worlds; nothing else names them.** **Round 663: `tests/gen-world-contract.test.cjs` holds every live generated world (read from `GEN_REGIONS`) to one contract (objects, doors, borders, trees, clutter, bridges, cars and furniture) on several seeds (`SEEDS=`): run it for any generator change and for any new world.** Round 448: **a new journey's seed is random, so check city changes on several seeds**: `SEED=<n> node
  tests/playtest-walk.cjs city` (seeds 1, 2, 9 and 77 found bugs before) and `tests/city-layout.test.cjs` (six seeds). Walkable
  ground must be joined to the streets through the part of the room that can be walked (not the edge strips); object squares
  keep clear of room edges and of where doors set you down.
  Round 449: the main roads' rows and columns come from the seed (`GEN_THEMES.city.mains`; `GEN.seedNow`); a room's
  edge is walkable only on street cells, so every door sits on its road. `tests/playtest-walk.cjs` applies `SEED` after its own `newGame()`.
  Round 697: the city's object squares are 125px with each spot fitted to the biggest object (`squareFit`, city only; other themes reset it in Solaris), and patrols keep 90px from squares. Round 450: **one mall a city** (`GEN.mall`): a four-room window holds one wide three-storey building (`l.mall === 'building'`)
  and parking lots with aisles (`l.mall === 'parking'`, `cityYardPieces`); its streets stay as planned. Round 453: its own art in the slots `mall-wall`, `mall-roof`, `mall-shop` (`cityLotSlots`).
  Round 457 (owner): **an interactable object's picture never overlaps a building or any other sprite** (cars, signs, lamps,
  clutter, landmarks, yard pieces): `citySpriteBoxes` / `cityItemBox`, enforced in `assets/city-gen.js` (`cityFixSpot`), which
  also keeps objects off the street; every room gets a square. Add new sprite kinds to `citySpriteBoxes`. Round 631 (owner): no street furniture's picture within 4px of a parked car's (`CITY_CAR_BOX`, `CITY_FURNITURE_ASPECT`,
  `cityBoxesTouch`; `tests/sprite-overlap.test.cjs`), and quest NPCs go through `cityFixSpot` too. Round 520 (owner): at least
  5px clear round every object (`CITY_ITEM_GAP`), from sprites and from other objects. Round 525: and from edges (kerbs, rims, sea
  wall: `edge:*` boxes), relaxed only where a room has no such spot (`cityEdgesSoft`); sprites stay absolute.
  Round 459: wall pictures with doors
  (`CITY_DOOR_WALLS`) only on the ground floor; a new wall needs its gaps (`CITY_TD_GAPS`) checked by eye over a ruler, as the
  tool's measure misreads dark or lit windows; floors step their windows (`fitRow`'s `prev`).
  Round 460 (owner): the edges (kerbs, park and yard rims, shore: art and `cityEdgeAlong`) are as in Round 457; the Round 458
  strips and Round 459's mitred drawing looked worse to the owner. Don't change edges without showing the owner first.
  Round 461 (owner chose it): the beach's edge is a drawn concrete lip (`GEN.coastLip`), its masks at full resolution
  (`GEN.coastCrisp`), sand at 0.4 scale, small bare-paving pockets by the sea turned to sand. Round 462: streets meeting the
  sand get the lip too and kerbs stop short of it (never an edge on an edge); rooftop kit only on the plain roofs in
  `CITY_ROOF_KIT` (owner), 24px from a roof's edge. Rounds 463-464 (owner): **3x3 bitmasking** for streets (`cityGridRoad`) and
  for kerbs and park/yard rims (`cityGridKerb`, `GEN.gridKerb`): edges on the 25px cell grid, the strip centred on the seam,
  one piece per straight run and an arc per corner. Use it for any new cell-aligned edge. Round 465 (owner): **one edge per
  seam** (`cityRimKeep`): streets own their kerb, buildings their wall, two yards/parks share one rim. Round 466: buildings stand 8px in from their lot, paving round them.
  Round 469 (owner): every side of a yard or park has a kerb or a rim (tested); rims lie inside their lot, with space round them. Round 470: a 1px black outline round every building. Round 471: a rim's open end meets the kerb (no gap, no overlap).
  Round 473 (owner): objects sized to the hero by kind (`CITY_ITEM_PX`; screen sizes, overlap rule and tests all read it).
  Round 474 (owner): street clutter's picture never over a building (posts may be). Round 475: touching yards (or parks)
  are one area with one rim (`wl.rimLead`); roof holes follow the rooftop-kit rule; no scale animations on the hero (blur). Round 480: rims are drawn per room by the
  area's first lot there, after all ground (`rimDone`, `rimQueue`).
  Round 483: **Solaris on the generator, as a preview** (`GEN_THEMES.solaris`, art in `assets/environment/solaris-gen/`; not
  played yet): the city's art tables read the theme in use (`genThemed`: `GEN.tdArt`, `GEN.districtArt`, ...); oases with pools
  (`cityOasisPool`); `THEME=solaris node tests/city-atlas.cjs` paints it; `tests/solaris-gen.test.cjs`. Round 484 (owner): no lamps in the desert. Round 485 (owner): sand roads, monuments on merged lots (`GEN.landmarkSpan`); density is right. Round 541 (owner: blurry when drawn too large): landmarks re-cut at full size; never drawn wider than half their picture (`landmarkPx`; the city too since Round 543, with its five enlarged landmarks redrawn at a higher resolution). Round 514 (owner): rivers (`GEN_THEMES.solaris.rivers`, the sea's machinery, sandy banks, `softBanks`) and
  roads paved in sandstone, never the ground's sand (Round 792, owner: swapped; Round 794, owner: new Gemini textures and edges in the buildings' colours: ivory slab ground, caramel-bronze road, teal glass rails). Round 516: the owner's desert ground, edges (`yard-edge` mud-brick wall, `bridge-edge`
  parapet on river crossings), caravan and market yards (`GEN.yardKind`; no car parks), clutter, ruins and gardens. Round 517: a bridge is one straight
  deck bank to bank with the parapet down both sides and corner piers (`cityBridgeSpans`, `cityBridgeDraw`). Round 519: the owner's grand bridge (`props/bridge/`, `cityBridgeGrand`). Round 526: 1.3 x the road's width (`CITY_BRIDGE_COVER`), drawn last (on top). Round 528: north-south bridges have their own tilted pieces (`cityBridgeGrandV`, `CITY_BRIDGE_V`). Round 544: **every world on the generator passes one contract** (`tests/gen-theme-contract.test.cjs`); the Sky Isles are next (art prompts in `tools/art-refresh/sky-gen-prompts.md`; Round 545: their art cut into `assets/environment/sky-gen/`, see its README; Elaris's prompts in `elaris-gen-prompts.md`). **Round 548: the Sky Isles are played on the generator** (`GEN_THEMES.sky`, `GEN_REGIONS.sky` / `GEN_SKY_LIVE`; open sky as its rivers, glass bridges with their own measurements `bridgeDeck`/`bridgeV`; no diagonal walkways, `extraLinks` where one's loss would cut rooms off); check it with `SEED=<n> node tests/playtest-walk.cjs sky`. **Round 553 (owner): the Sky Isles float**: open sky with islands made of whole road-enclosed blocks (`isleShare`), small islands at junctions, every road over the sky a clean glass bridge, about 48% land (`tests/sky-isles.test.cjs`; Round 886, owner: more land with gaps exposing the sky: `isleShare` 0.3 (Round 887: raised until buildings outnumber yards on every test seed, land cap 58%), `isleGaps` cut open sky through the bigger islands, a ring of island kept round each); small islands build nearer the edge (`shoreGap`, `buildD`, theme settings). Round 581: yard lots try a building picture first (`yardsBuild`), so more islands are built on; textures line up across rooms by their own repeat (`fill` in `paintChronoRoom`), so the clouds have no seams (`node tests/seam-check.cjs sky`). **Round 583 (owner): the Sky Isles are blue and cool steel, never pink or purple** (`tests/sky-art.test.cjs`). **Round 841: the Sky Isles are the owner's white, silver and sapphire floating city** (`tools/art-refresh/sky-v2/`; art from `assets/environment/sky-gen/src/v2/`, its README says which tool cut what; nothing is recoloured any more, `recolor_sky.py` is gone): rail bridges with their own `railDims` (`tools/cut_sky_rails.py`), rock undersides under the islands' south edges and distant islets (`genSkyUndersides`, `genSkyIslets`, `tools/cut_sky_undersides.py`); `sky-gen` holds exactly what the theme names. **Round 843: Elaris is the owner's overgrown techno city** (`tools/art-refresh/elaris-v2/`, `assets/environment/wilds-gen/src/v2/`): on the Sky Isles' machinery (lakes with a shore wall on the grid, rail bridges, lake pieces in `skyFlyers`), with more ruins and gardens (`blastShare`, `ruinOut`, `parkShare`) and denser clutter (`clutterGap`, `clutterTake`); `tests/elaris-art.test.cjs`. **Round 844: overgrowth for any world** (`GEN.overgrowth`: dual-grid tiles with drawn ragged edges laid from world noise, a seamless fill inside, colour drift, flat pieces in the growth; `genGrowthCorner`/`genPaintGrowth`; `tests/overgrowth.test.cjs`); owner: other worlds would use their own textures; Round 845: Elaris has no yards, a swatch of overgrowth where each was (`GEN.yardsGrow`), and clearings (`overgrowth.holes`); Round 846: the owner's 30 pieces in the growth (`props/growth/`, no piece twice in a room); Round 847: winding moss trails, the owner's edge tiles (`overgrowth.trails`, `genTrailOn`, `tools/cut_moss_trails.py`). **One ground picture, one size**: `genTexScale(name)` is the scale the painter draws a ground picture at (a theme's own setting first, then the sidewalk default in `CITY_SURFACES`), and `tests/gen-theme-contract.test.cjs` fails any world drawing the same picture (by content) at two sizes side by side; `GEN.samePics` lists files that are copies of one picture. **Sky edges** (`GEN.skyEdge`): a floating world's island ends at its rail, with no beach; Round 584 (owner: straight cuts): the sky is exactly the cells that aren't land (`genSkyEdgeLand`, shared by the painter and the walk mask), the edge is the flat `deck-rim` on the grid with square corners mitred like a picture frame (`cityGridKerb` with r = 0), the edge picture trimmed to its drawn rows (`genEdgeTrim`). **Bridges reach at most 100px past the water or sky on each side** (`genBridgeFit`, `CITY_BRIDGE_REACH`; every world): a short crossing drops the extra half section, then the whole bridge scales down by one factor. **Round 587 (owner): a bridge never overlaps another edge**: it is its road's width plus the kerbs (`genBridgeWide`, `GEN.bridgeKerbPad`), and on land each side reaches only along its own road's straight run, with no side street (`b.runA`/`b.runB` from `cityBridgeSpans`), and at least `GEN.bridgeLand` (20px) onto each bank so it covers the edge it crosses. Pieces are drawn with their ends on whole pixels so joins show no line. **Round 608 (owner): a bridge is never narrower than its road**: a short crossing cuts its end pieces' plain deck inside the pylons (`genBridgeEnds`, `bridgeTrim`; never the landing plates) before it would shrink the bridge, and parked cars and street furniture keep `CITY_BRIDGE_CLEAR` (12px) from every bridge (`genBridgeBoxes`); check with `node tests/sky-bridges.cjs [seeds]`. The Sky Isles' bridges are the owner's blue set, cut by `tools/cut_sky_bridges.py`. Round 549: Elaris's art cut into `assets/environment/wilds-gen/` (magenta sheets: `KEY=magenta`). **Round 552: Elaris is played on the generator** (`GEN_THEMES.wilds`, `GEN_REGIONS.wilds` / `GEN_WILDS_LIVE`; the room hooks shared with the Sky Isles, `genTileExtraLinks`; three lakes from the seed, placed after the roads so every road over one is a clean boardwalk crossing; 125px object squares, `squareCells`); check it with `SEED=<n> node tests/playtest-walk.cjs wilds` and `tests/wilds-gen.test.cjs`. **Round 610: Vespera is played on the generator** (`GEN_THEMES.vespera`, `GEN_VESPERA_LIVE`; art in `assets/environment/vespera-gen/`, prompts in `tools/art-refresh/vespera-gen-prompts.md`; Elaris's machinery with three sea inlets crossed by piers); check it with `SEED=<n> node tests/playtest-walk.cjs vespera`. Round 486: **Solaris is played on the generator** (`GEN_REGIONS` / `genLive()` / `genTheme()` in `assets/city-gen.js`;
  no diagonal roads; alleys with a sand verge, `GEN.alleyVerge`); check it with `SEED=<n> node tests/playtest-walk.cjs elaris`.
  Round 489 (owner: missing edges, cut-off textures): **a tree's whole canopy stands inside its park** (`CITY_TREE_INSET`), and (Round 490, owner) **no palm's trunk in a pool** (`cityTreeFootInPool`); **a room
  draws its neighbours' street furniture that reaches into it** (`cityFurnitureNear`); **one answer to where the road is painted**
  (`roadDrawnCell`), used by the coast. Anything drawn near a room's edge must be drawn by every room it reaches into; check with
  `node tests/seam-check.cjs [city|elaris] [seed] [dir]` (a stretch it lists may be an edge that just falls on the seam).
  Round 491: a **massing prototype** for buildings (podium + tower, setbacks, wings, L; towers over the building behind), off
  (`GEN.massing`; `CITY_FLAGS='{"massing":true}'` with `tests/city-atlas.cjs` to see it); not an improvement with the current art.
  Round 496: **the owner's whole buildings** (`props/building-<quarter>/`, `CITY_BUILDING_PX`, `cityLotSprite`, cut with
  `tools/cut_building_sheet.py`) stand on the building lots they fit; the rest stay generated. Round 498 (owner): **no grass parks in the
  city** (`GEN.noParks`; Solaris keeps its oases). Round 499: Solaris has the owner's desert buildings the same way.
  **Round 501 (owner): no generated buildings** (`GEN.spriteWorld`): every building lot is built around one of the owner's pictures
  (chosen in `genWorld`, the lot shrunk to it, leftovers yards or paving); the mall is off until there is art for it. Round 502: ruins are the owner's
  ruin pictures (`ruinpic-*`, `l.ruinPic`) and about one lot in twelve is a walkable park picture (`use: 'parkpic'`, `parkpic-*`). New building art goes in `building-<quarter>` slots with its size in `CITY_BUILDING_PX`. Round 540: a picture already within `CITY_BUILDING_SPREAD` (360px) is avoided when another of the best fits fits; random orders use `seededShuffle` (never `sort(() => rand() - .5)`; saves from before keep the old order, `shuffleV: 1`); `genFinalCoverage()` reports the finished world's ground by kind. **Owner rule: never distort a
  building (or any art) to make it fit; scale it by one factor for both sides, or don't place it.** `tests/city-buildings.test.cjs`.
  Round 505: the owner's kerb (`kerb-neon`) and yard railing (`rim-rail`). Round 506: the beach's edge is the owner's sea wall strip
  (`surfaces/waterfront-edge/seawall`, `GEN.coastWall`; without the art, the Round 461 drawn lip). Round 507: the wall
  stands on the grid: a straight-edged beach (`sandReach`) and the 3x3 bitmask (`cityGridKerb`), never a strip bent round a curve. Round 508: no paving finger one or two cells wide into the sand.
  **Rounds 509-510 (owner): the coast** (`genCoastSand`, once per city; `tests/coast-wall.test.cjs`): a walkway of `coastWalk` cells
  round every street and `coastLotGap` round every lot stay paving; the coast is decided in world blocks of `wallMinRun` (4) cells,
  so the wall is straight (owner: "i like it straight") with runs of 100px+ and never meets another edge; the beach is
  `beachWide` px deep with an uneven water's edge (`beachWobble`). Never overlap edges. Round 511: the walk mask's sea is the sea as
  drawn (`genSeaDrawn`, shared by the painter and `cityBlockers`): never draw ground where you can't walk, or sea where you can. Round 512: kerbs are
  stamped again over yard and park ground (`cityKerbLayer`), so a yard's ground never cuts a kerb where a railing meets it.
  Round 468 (owner): **no shadows** in the city (`GEN.noShadows`): don't add cast shadows, gutters or dark halos.
  Round 421: the **Textures page** (`sprites/index.html`, aethercede.com/sprites) lists all of it by category from
  `sprites/manifest.json`; after adding art run `node tools/build-sprites-manifest.cjs` (`tests/sprites-page.test.cjs` checks it).
- **Neon Aftermath is one painted world map** (Round 91+):
  - 6 district images in a 3×2 grid, cut into 9×6 rooms. Room keys are
    `cx,(cy+4)` and the start room is `'0,5'`.
  - The walk mask lives in `assets/neon-world.js` (8px cells). The foot point
    is y+22.
  - Round 100+: rooms are being repainted one image each in
    `assets/environment/rooms/room-X-Y.webp` (16:10, about 2000x1250). After
    adding room images, run `python3 tools/build_room_masks.py`. It traces the
    streets into the walk mask and lists the rooms in `NEON_ROOM_ART`.
    Crossings to or from these rooms are loose: any street reaching the edge
    lands on the nearest street across (`neonLandingFrom`). Rooms without an
    image use the old district slices.
  - Round 339: `BRIDGE_CUTS` / `STREET_LINKS` in `tools/build_room_masks.py` are hand fixes for automatic bridges that
    run through buildings; `tools/nook_view.py` draws a room with its walk mask and footpaths. **Open owner note:**
    recheck every route for this problem, starting with the list in `tools/route-review.md`.
  - Round 343: in **every world** the Map screen and minimap don't use the paintings or traced blobs. Each room's main roads are vector
    paths (`mapRoadNet` / `mapRoadSvg` in `assets/map-terrain.js`): one road per exit at a 40px-snapped shared edge
    point, straight or with one 45° jog, meeting at the room's hub, drawn like the owner's example (asphalt, pale kerbs,
    dashed centre line, rounded turns). Objects show as small paintings beside the nearest road (`mapRoomObjects`).
    Round 540 (owner): **one map style for every world**, the city's (dark ground, pale roads with a kerb, objects); colour
    schemes may differ (`MAP_LOOK` in `assets/chrono-gen.js` for Solaris and the Chronospire); room names small and faint, each placed off the road just above one (`placeMapLabels`, `tests/map-labels.cjs`); Round 549 (owner): no dotted guide lines between room centres.
    Round 355: hubs are aligned across rooms (`mapRoadAlign`: one height per east-west chain, one column per north-south
    chain), so roads never jog at a seam.
  - Round 101+: each painted room also lists hand-checked open-ground spots
    beside the street (`NOOKS` in the build tool), each with a footpath.
    Chests, relics and points of interest stand there as small markers. When
    adding rooms, pick 2-3 spots on open ground 30-100px off the road (never on
    roofs, props or water), add them to `NOOKS`, and re-run the tool.
  - Old rebuild pipeline (district paintings): `tools/build_world_map.py`, then
    `tools/build_world_rooms.py`, then the step that writes the rooms literal
    and mask into `index.html` and `neon-world.js`. Paths are widened with
    `tools/widen_paths.py`.
- **Organic engine** (`assets/organic-paths.js`): painted and tile worlds walk on traced
  masks through it (`ORGANIC_AREAS['world:<id>']`). The old joined districts in
  `assets/organic-areas.js` are no longer used by any world (Round 179):
  - Doors sit where paths meet room edges.
  - Pockets are tracked; reachability is checked.
  - `organicItemSpot()` places items beside the paths.
- **Gear** (Round 176, `assets/gear.js`): two pieces per world; **Round 645: each mini-boss drops its piece when first beaten**
  (`rooms[k].gearDrop`, `grantGear`), nothing lies in its room, and **gear opens no door**. The boss doors (`gate:<world>`, the
  Chronospire's `chrono:loot1`/`loot2`) have locks in `assets/boss-doors.js` (`BOSS_DOOR_LOCKS`, owner: a mix): switches (the city's
  Blackout breakers, Elaris's lanterns), a quest given by the sealed door (three pieces in rooms of their own: Solaris, Vespera,
  Chronospire wing 2) or a rune-ring puzzle near the door (Sky Isles, Chronospire wing 1); `bossDoorOpen(token)`. Round 647: each locked door draws a gate from the owner's sheet (`tools/cut_gate_sheet.py` → `assets/items/poi/<world>-gate-*.webp`, `doorGateBox`): front gates on north/south doors sized so the pillars stand on the kerbs, the narrow side-on piece on east/west doors; Round 651: the owner's second sheet; a side door is a pillar on each kerb with the doors edge-on between them (`GATE_SIDE`), its open picture the pillars alone; Rounds 648-649's grey fade is gone; Round 654: Elaris's, Vespera's and the Chronospire's edge-on doors are the owner's one-picture doors (`tools/art-refresh/gates/<world>-door-edge.png`, read by the cutter). Its rooms are
  picked after every other object system has placed its own. Round 644: bosses respawn ten minutes after a win (`state.bossBackAt`). Round 657: gear a battle gives (`b.gearWon`) shows on the victory screen as a card-sized tile in its quality colour (`gearCardElement`), with its front view (`gearFrontArt`: the worn look's front frame, `tools/gear_front_art.py` → `assets/items/gear-front/`, until clean loot pictures exist; Round 658: ChatGPT's uncropped loot pictures go in `assets/items/gear-loot/<look>.png`, listed in `GEAR_LOOT_PICS`). Round 885: the **Voidsteel set** (`assets/voidsteel.js`, loads after `radiant-gear`; off until its pictures exist, `VOIDSTEEL_LIVE`): six Chronospire endgame pieces, one per slot (`GEAR[id].set`, never door pieces), one dropped by each Chronospire boss or mini-boss win after its final boss has fallen, a set bonus at 2/4/6 worn (`voidsteelWorn`, Void Surge); `tests/voidsteel.test.cjs`. Round 663: radiant copies (`assets/radiant-gear.js`, id + `Radiant`, `GEAR[id].base`; a 15% drop from a boss fought again; never door pieces), the Gear screen's Equipment / Aetherlink tabs (`gearTab`, `uiGearTabs` in `ui-clarity.js`) and Show helm (`state.hideHelm`). Worn in 6 slots via the Gear screen (Round 629: a World of Warcraft-style character pane, `showGear`: paper-doll slots, quality colours `gearQuality`, tooltips `gearTooltip`, bags, drag to equip; Round 571: a helm per
  world from its final boss, `bossDrop`, or a 6% elite drop; never a door piece).
- **Interactables** (chests, relics, POIs, merchant, Nexus Waypoints) sit just
  off the walkable path, 12–28px from reachable street, clear of the HUD/minimap corners
  (`screenCovered`) and of patrols. In Solaris and the Sky Isles, where off the path is all buildings,
  they stand on the walkable ground 22–40px inside its edge instead (Round 212, `itemsOnGround()`). Round 232: in the tile worlds
  they stand in hand-picked open squares beside the road first (`tools/plazas.py`, opened up to the walk mask by the builders;
  `assets/plazas.js`). When adding tile paintings, pick 2-3 such spots for each in `PLAZAS` and rebuild. Enemies and bosses stand on paths. On a tap route only
  the tapped item opens (Round 184). Map-object paintings (Cardsmiths, lore stones, waypoints, events, merchants, chests, portals: `WORLD_POI_ART`, `EVENT_ART`, `WORLD_CHEST_ART` and `WORLD_PORTAL_ART` in `assets/cardsmith.js`, Rounds 307–342) are keyed off green with `tools/key_object.py` (`--keep-green` for art with real greens,
  `--clear-enclosed` when glow-tinted background is trapped inside the art, `--warm-olive` for see-through parts that
  key to olive). Round 383: objects are 56px (the merchant and the Cardsmith 76px; `ITEM_BOX` matches). Round 358: objects draw at real size, centred on their spot (no half `scale`); beside a street they reach
  onto it by at most 10% of its width (`ITEM_ROAD_SHARE`, `roadWidthAt`); on open ground (Solaris, Sky Isles, plaza squares)
  the whole picture stands on it (`itemGroundCover`); only waypoints and chests glow. In Neon Aftermath every room's object
  stands at its owner-reviewed spot (`assets/spot-fixes.js`, `ROOM_SPOT_FIXES`; loads after `world-relays`). **Open owner note:**
  the positions still feel random; revisit them. Round 640: **one interaction rule**, `nearObject(obj, kind)` in `assets/item-reach.js`: an object opens when the hero's body is within `INTERACT_GAP` px of its picture box; use it for any new object. **Round 699: objects and NPCs are solid at their base** (`objectSolidBox`, `objectBlocks` in `collides()`; tap routes go round them, `solidGridMask`); a new kind of object is solid once it is in `roomObjects`. Round 275: each item also has a walkable pad (`assets/item-reach.js`) that only player
  movement uses (`collides()`), so placement code must keep using `walkable()`/`NeonCity.blocked`.
- **World card mechanics** (Round 185, `assets/world-mechanics.js`): Neon Aftermath ⌁ Hack, Solaris ☀ Heat,
  Sky Isles 🪶 Tailwind, Elaris 🌱 Growth, Vespera ⚡ Stormcharge; Chronospire's ⏳ Suspend is in `chronospire.js`.
  Each has 4 cards in its world's pool, an arrival gift of 2 (city: first win), a battle tray with a guide, a tag after
  each card's description (Round 238),
  and an affliction that works against it.
- **⚔ Pressure** (Round 226, `assets/pressure.js`): on a turn where you gain no Block from a card, every
  `pressurePer()` damage you deal (2.2 in the first two worlds, rising to 6.7 late) takes 1 off the enemy's
  attack that turn, up to 45% (Round 280 made it 10% weaker: `PRESSURE_STRENGTH`). It makes decks without Block viable; boss HP was re-tuned for it.
- **Concept-lab card mechanics** (Round 206, `assets/card-mechanics.js`): ⤳ Follow-through, ⚡ Amplify and
  ◇ Choose one, via a `stat` wrapper reading `b.chain`, `b.amplifyUid` and `b.modePick`.
- **Creature sprite sheets** (4 frames, one row; magenta or, since Round 222, green background): cut generated art with `tools/cut_sprite_sheet.py`,
  then run `tools/pad_sprite_frames.py` on the result so no art touches a frame's edge (Round 200).
  When an image has more poses than 4 (often two rows), key it, then pick four with
  `tools/compose_sprite_sheet.py` (Round 224).
  Bump `SPRITE_VERSION` in `assets/elaris-wildlife.js` when sheets change. Sheets drawn on black: key with a
  filled silhouette (Round 234). A creature with battle poses and a walk lists `poses: { attack, hurt, walk }` (`sun-revenant.js`).
  Creature art faces right (the map flips it when walking left, battle flips it to face the player); mirror
  left-facing art per frame (Round 257). Round 351: after adding or re-cutting sheets, run `python3 tools/enemy_sizes.py`
  (it writes `assets/enemy-sizes.css`, which scales each creature on the map toward one painted size; Round 859: its rules name the sheet without the extension, so they match the WebP the map loads), then `node tools/enemy-boxes.cjs` (Round 858: the hit boxes, with the server on :8123), then
  `python3 tools/sprite_webp.py` (Round 678: the game loads a WebP copy of each sheet), then `python3 tools/sprite_audit.py` (Round 352: stray fragments, clipped edges, keying fringe, pale matte). Round 356: a draft that is
  one image with eight walk frames in a row on green goes through `python3 tools/strip_to_sheet.py draft.jpeg assets/monsters/<world>/<name>.png`;
  Round 357: a 2×2 grid of four frames adds `--grid 2 --align 1`. The Gemini prompt that works is `tools/art-refresh/creature-walk-prompt.md`.
- **Card art** comes from `cardArtPath()` in `assets/cards.js`. The refreshed
  WebP illustrations are listed in `refreshedCardArt`. Status and pending
  prompts: `assets/cards/art-refresh.md` and `tools/art-refresh/`. When art
  paths change, bump the `cards.js?v=` tag in `index.html` and
  `compendium.html`.

## Folder layout

- Repo root: `index.html`, `compendium.html`, `arena.html` and the design
  notes (`*.md`).
- `assets/`: everything the game loads. That is the scripts and stylesheets,
  plus image folders `cards/`, `characters/`, `environment/`, `items/`,
  `monsters/` and `talents/`.
- `unused assets/`: only what tools or tests still read (its README lists it). Round 780 (owner: "Delete old graphics if we
  don't use them"): graphics the game stops using are deleted (git history keeps them), not moved here. Round 782 (owner): **except card
  art, which is archived here** (`cards/`, `assets/cards/`), and archived card art may stand in as placeholder art while new
  graphics are made (copy it into `assets/`; the game never loads from here). Don't reference it
  from game code.
- `tests/` and `tools/`.
- Don't add top-level copies of `assets/` folders. Owner uploads sometimes
  create them, so fold the files into `assets/` instead.

## Tests

- Real-script Node harness: `tests/expansion.test.cjs` loads the page
  scripts in order. `HARNESS_ONLY=1` exports `{run, context}` without running
  its own checks. `run(code)` returns the value of the code it runs. It turns enemy tempers off
  unless `TEMPER=1` (Round 253), so tests see exact numbers; Difficulty lab runs should set it. Enemy traits and species patterns
  (Round 265) are off the same way unless `TRAITS=1`, and so are the merchant/Cardsmith greetings (Round 281) unless `NPC_GREET=1`, and the side deck's world 1 lock (Round 637) unless `SIDE_LOCK=1`, and boss tactics (Round 687) unless `TACTICS=1`.
- Round 488: the harness gives every journey the same seed (`FIXED_SEED`: 77, or `SEED=<n>`; `RANDOM_SEEDS=1` for fresh
  ones), so each generated world is built once per test file. A new seed costs seconds (a whole city or Solaris): in a test,
  sweep a few seeds at most, and vary `Math.random` instead of the journey seed when only a roll should change.
- Run everything (about 40 minutes; every test should finish well inside its 300s):
  `for t in tests/*.test.cjs; do timeout 300 node $t || echo FAIL $t; done`
- Key suites:
  - `neon-world`, `neon-world-pathing` (crossings, tap routes, fuzz; ~1 min)
  - `organic-paths`
  - `item-placement`
  - `card-art`
  - `room-art` (per-room Neon Aftermath paintings)
  - `exploration`
  - `rebalance`
- Browser check: serve with `python3 -m http.server 8123` and drive it with
  Playwright. `node tests/playtest-walk.cjs [world]` walks every door and item with tap routes. `SEED=<n>` fixes the
  journey's seed (Round 448); without it each run walks a different city.
- Difficulty: compendium → Difficulty lab, or `node tests/difficulty-report.cjs [fights] [world]`
  (shared code in `assets/sim/`; `POLICY: 'naive'` plays cards left to right with no counters or combos, and should lose, Round 262).
  **Win-rate targets (Round 288, owner: 20% lower than the Round 263 Solaris benchmark of 72% / 41%):** about 58% on
  regular fights and 33% on bosses for the average build, in every world (`BALANCE.targetHp` in `expansion.js`; the naive
  player should still lose). Tune each world toward these. Tune bosses with the lab (it wears gear and, since Round 253, plays full
  decks of each world's cards, `SIM_DECKS`); `tests/balance-sim.cjs` plays without gear (and has an older script list).
  Round 643: **`tests/world1-build-test.cjs`** measures one fight for six decks (starter and combined builds) averaged over talent
  builds, with a player who uses Hack well; the owner's rule: later fights should need a build (Hack combined with talents and other
  cards, or another proper build), and the starter deck should lose most of them. Never give a sim player `SIM_SPILL` alone: it is only
  a talent plan's tail and spends nothing.
  Round 827: every lab plan ends with every talent at its maximum (`SIM_FILL`), so the lab spends all of a level's points.
- **XP (Round 827, owner, after the whole-game playthrough of Round 826):** `xpMultiplier` pays 100% at your level, then 60%,
  35%, 15% and nothing from four levels over, and +20% a level for enemies above you (to +60%, `XP_ABOVE_MULT`); quest, bounty
  and Wanted XP follow the same rule (`xpScaled`, by the fight that pays it); a defeat pays none. `node tests/full-campaign.cjs`
  plays all six worlds and reports levels against each world (Round 829: it spends Shards on card upgrades as a
  player would, `SPEND=0` not; `START=<world>` clears earlier worlds with health refilled; without upgrades it reads far too hard). Round 830: **the Node lab leaves out much of the battle code** (pairs,
  enemy armor, traits, tempers and more); `tests/browser-lab.cjs` fights the lab's encounters in the real page. **Round 831: the Node lab now loads the
  whole game** (`makeContext` in `tests/talent-sim.cjs` uses the test harness, with tempers, traits, tactics, twists and duels on;
  `LAB_PARTIAL=1` for the old list), plays with a player's kit (`SIM_KIT` in `assets/sim/lab.js`: Aetherlink and ability
  crystals and card levels measured by `START=all node tests/full-campaign.cjs`, earlier bosses' helmets), and its bot uses
  ability crystals and reads both enemies in a pair. Card levels swing win rates by 40+ points; a candidate re-tune is in
  `tools/balance/r831-tuning.patch`, not applied (owner to decide).

## Intended design (owner, Round 297): don't propose changing these

A playtest flagged these and the owner confirmed they are intended:
- HP carries over between fights, with little healing outside battle (campfires, potions, level-ups). Fights started
  hurt are meant to be much harder.
- Long boss and mini-boss fights in the later worlds (Vespera, Elaris, Chronospire).
- Losing a fight destroys a random non-Soulbound card (Round 827, owner: or 3 cards of your choice instead) and sends you back to the world's start at full HP.
- Potions heal a flat amount.
- Soulbinding costs ◇500.
- Solaris uses the forest's events.

## Working conventions

- Every round:
  1. Make the change.
  2. Update or add tests.
  3. Run the suite.
  4. Add a CHANGES.md entry.
  5. Commit.
  6. Push the branch.
  7. Open a pull request to `main` and merge it (squash). The owner asked for this every round:
     merge without asking, unless there is a specific concern, such as failing tests, a risky or
     unverified change, or something only the owner can decide. In that case say so and ask.
     After a squash merge, restart the working branch from `main`.
- Owner: Aleksey (GitHub `achubu`). Repos: `achubu/claudebound` is Claude's
  repo and the most up-to-date code; work and push here. `achubu/Cardbound`
  is worked on by ChatGPT; use it only as a source of up-to-date image assets
  and don't push code there. The repo keeps its old name; the game is
  Aethercede.
- **Pull requests are Claude's to handle (owner, Round 636: "you can handle that moving forward, i don't use PRs or read
  them").** Review ChatGPT's PRs, bring in what passes (Claude can't merge them; copy their files into a round of its own),
  and close every PR once its work is in the game or replaced, with a one-line comment saying where it went. Never leave the
  owner a PR to close or read; tell them in plain words what came in.
- **Who does what (owner, Round 537): ChatGPT/Codex fixes sprite animations and redraws art; Claude handles everything
  non-graphical** (code, rules, generation, balance, tests, saves). Claude still integrates art the owner hands over and writes
  prompts when asked. Round 538 (owner): when ChatGPT makes mistakes, write them in **`CHATGPT-NOTES.md`** (newest first, with
  how to avoid them) for it to learn from. **Round 754: ChatGPT's current task goes in `CHATGPT-TASK.md` (only the task in hand, with raw links to its attachments), and `CHATGPT-NOTES.md` keeps the last few rounds; move older rounds to `CHATGPT-NOTES-ARCHIVE.md` (its GitHub reader failed on the 144 KB file; `tests/chatgpt-notes-size.test.cjs`). Round references below may now be in the archive.**
- **Characters (owner, Round 665): "we want a conservative look for our characters"**: natural hair colours and ordinary cuts (no rainbow or neon hair), practical clothes in muted colours with glow as small accents, no uniforms or insignia that read as a political movement. Put it in every character prompt.
- **Gear art (owner, Round 692):** ChatGPT draws the whole piece in every frame with nothing extra, and cuts it only where something is really in front of it (`CHATGPT-NOTES.md`, `tools/gear-fits/README.md`).
- **Canva at full size (Round 665):** the connector shows only a 133x200 preview of a generated image. For the full picture: `create-design` with the image's media id as its one reference and a format of the image's own shape (1024x1536 portrait: `Pinterest Pin`), then `export-design` as PNG with `width` 1024, then `python3 tools/canva_fetch.py out.png <urls...> --expect=1024x1536` (keeps the page with the picture; exports often add a blank page). Then key it as usual. Round 744: after keying any cut-out art run `python3 tools/clear_key_green.py --check <files>` and, for buildings, ruins and parks, `python3 tools/fill_key_holes.py` (Round 817: fills key colour cut out inside a picture, so the road never shows through a building; `tests/key-holes.test.cjs`) (green pockets trapped inside a picture; `tests/key-green.test.cjs`). `.claude/settings.json` allows the Canva tools. Round 667: use the format `Instagram Post (Square)` for a square image (plain `Instagram Post` came out 4:5, once stretched) and say in the brief to add no title, text or background (one design turned a sheet into a poster); check every export's shape (`--expect`). The Canva connector's own tool permissions (claude.ai/customize/connectors) are what stop the approval prompts. Buildings: four to a square sheet (2x2, `GRID=2 tools/cut_building_sheet.py`) and the words "seen from HIGH ABOVE ... the roof fills the top half", or Canva draws them head-on; `tools/degreen_props.py` turns leftover keying green into cyan.
- Art comes from the owner's image generator (Gemini). When integrating, skip
  `.DS_Store` files and duplicate top-level folders.
- **Bridges (owner, Round 808): the technique for every bridge, past and future: the road continues over the water (lanes and kerbs drawn by the game), and bridge rail pieces are laid along both sides of it to make it look like a bridge.** Bridge art is side rails only (no deck, no landing plate over the road), straight inner edge flush with the road, posts on the outer side; prompt in `tools/art-refresh/solaris-future/texture-prompts.md` section 10. Round 809: Solaris is the first (`GEN.bridgeRails`, the rail scale; `cityBridgeRails`, `cityBridgeRailBox`; pieces `n-*`/`s-*`/`v-*` in `props/bridge/`, cut by `tools/cut_solaris_rails.py`; the span runs on over the sandy banks to the paving; Round 810 (owner): the road keeps its kerb over the water and the rails stand just outside it, `CITY_RAIL_GAP`, touching it; Round 811: the street kerb is drawn once over a rail bridge, and a span stops a cell short of a side road so a junction's kerb arc stays whole); the deck-picture bridges below (Rounds 517-807) are to be replaced world by world.
- **Bridge prompts (owner, Round 585):** one prompt makes both bridges (east-west and north-south) in one picture; the two ends are mirror images ending in a flat landing with nothing past it; every pylon, post and lamp stands upright in every piece (generators mirror the north end into an upside-down south end): say so, and check before cutting. See `tools/art-refresh/sky-gen-prompts.md`, Round 585.
- **Futuristic art (owner, Round 868): "Make all things futuristic when you design the prompts"**: every image prompt asks for a futuristic look, and even a rustic thing (a wooden chest, a fishing cart) gets futuristic elements (glowing light lines, holographic displays, energy cells, hover parts, smart locks). The art audit and its open fixes are in `tools/art-refresh/art-audit-868.md`.
- **Image prompts (owner, Round 494): every prompt is complete on its own.** Never split prompts into a shared part and
  per-sheet parts: repeat the shared text inside each prompt, so the owner can copy one whole block per image.
- Painted dead ends at room edges are intentional. A street that ends at an
  edge with no matching street on the other side is not a crossing.
