# Owner notes: ideas for later

Things the owner (Aleksey) asked to be reminded about later. They are not to be built until the owner says so. When the
owner asks what is in the notes, list these. When one is done, move it to CHANGES.md under its round.

- **Quest NPCs (Round 611)**: prompts in `tools/art-refresh/quest-npc-prompts.md`, one sheet of six per world, given one at a time; Rounds 612-617: every world's cast is cut and in play (`assets/quest-npcs.js`); for each new sheet, cut it with `tools/cut_npc_sheet.py` and add the world (names and stories) to `QUEST_NPC_WORLDS`.
- **Vespera on the generator: done in Round 610.** Its sea-rock bank strip waits, like Elaris's reed bank.
- **Hero gear (Round 603)**: rolled back to the original hero (`protagonist-walk9.png`) with no looks. The owner is adding armour one frame at a time with Gemini (a frame enlarged to 1024 x 1024 on green; Claude cuts the armour out by colour, the hero's outline stays the same, and adds it with `tools/hero_look_add.py`; Round 604: `tools/armor_frames.py`, Round 607: Gemini's frames scrapped as inconsistent; every armour item on all 36 frames asked of ChatGPT, see CHATGPT-NOTES.md). The four-step hero and its looks are in `unused assets/characters/hero-four-step/`. The Gear Studio (aethercede.com/gear) is still on the old 36-frame process (`gear/legacy-looks.js`). Round 618: ChatGPT's 36-frame `cyber-chest` is the first look in the game; the other slots follow the same way. Round 634 (owner): the right-to-left walk's back leg looks strange; ChatGPT is to redraw that row as the left-to-right walk's mirror, with the Aetherlink moved back to his left arm (Round 635) and refit the six looks' row 2 (`CHATGPT-NOTES.md`).
- **Designed gear (vector shapes + textures), on hold** (Round 580, 2026-11-26): "we aren't quite getting the results we need,
  let's scrap this idea, maybe we will revisit it at a later time". Everything is kept: `assets/gear-recipe.js`, the Gear Studio's
  Designer and Sets, `gear/recipes/`, the nine textures in `assets/items/gear-textures/` and `tools/gear_texture_cut.py`. To bring
  it back, set `HERO_WEAR_USE_RECIPES = true` in `assets/hero-wear.js`. Last state: Goldline (Rounds 573-579). Until then ChatGPT
  draws all the gear.
- **Aetherlink battle abilities** (Round 681, 2026-12-08; started in Round 684: Foresight and Disrupt, more abilities can follow in `ABILITY_CRYSTALS`): "we are going to add battle abilities to the aetherlink such as, see
  enemies next move, make enemy discard a card, etc, these can only be acquired through aether crystals, otherwise the gauntlet
  has no in battle ability". Fits the Thorn Warden's duel (Round 681): seeing his next card and making him discard one work on
  `b.duel` (`duelChoose`, `d.hand`).
- **Card duels for more bosses** (Round 681): Round 686 gave all of Neon Aftermath's bosses duels (the Lunar Enforcer and the
  Crown Sentinel too); the later worlds' bosses get a `DUEL_BOSSES` entry when the owner asks.
- **Cards that use both Aether and Energy** (Round 433, 2026-11-14): done in Round 680: six Aetherbloom cards in Elaris, the
  fourth world (`assets/hybrid-cards.js`). They have placeholder art; Canva paintings can replace it.
