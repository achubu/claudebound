# Owner notes: ideas for later

Things the owner (Aleksey) asked to be reminded about later. They are not to be built until the owner says so. When the
owner asks what is in the notes, list these. When one is done, move it to CHANGES.md under its round.

- **Hero gear (Round 598)**: the game draws the four-step hero (`assets/characters/hero/`) with ChatGPT's chest, belt, gloves and six helms. The trousers and boots went back to ChatGPT (broken side-view cuts; see CHATGPT-NOTES.md): add them with `tools/hero_look_add.py` when they return. The left walk's column 4 is to be redrawn too (Round 599); when it is, remove `HERO_WALK`'s left entry in index.html. The Gear Studio (aethercede.com/gear) is still on the old 36-frame sheet (`gear/legacy-looks.js`); move it to the new sheet if it is still wanted. The anchor-point prototype (Rounds 595-597, `tools/gear_anchors.py`) is parked.
- **Designed gear (vector shapes + textures), on hold** (Round 580, 2026-11-26): "we aren't quite getting the results we need,
  let's scrap this idea, maybe we will revisit it at a later time". Everything is kept: `assets/gear-recipe.js`, the Gear Studio's
  Designer and Sets, `gear/recipes/`, the nine textures in `assets/items/gear-textures/` and `tools/gear_texture_cut.py`. To bring
  it back, set `HERO_WEAR_USE_RECIPES = true` in `assets/hero-wear.js`. Last state: Goldline (Rounds 573-579). Until then ChatGPT
  draws all the gear.
- **Cards that use both Aether and Energy** (Round 433, 2026-11-14): "remind me to create cards that use both aether and
  energy later. not for now."
