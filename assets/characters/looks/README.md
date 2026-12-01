# Hero looks (Round 603)

Worn gear drawn on the hero: one folder per look, `<look>/overlay.png` (2304 x 1024 RGBA, on the grid of
`assets/characters/protagonist-walk9.png`: rows down, left, right, up; columns idle and an 8-step walk, 256px cells) and
`<look>/look.json` (`{"slot", "items", "v"}`). Add one with `python3 tools/hero_look_add.py <folder> --name <look>`; it
checks the picture and writes `assets/hero-wear-looks.js`. Empty since the Round 603 rollback: armour is being redrawn one
frame at a time with Gemini.
