# Hero looks (Round 603)

Worn gear drawn on the hero: one folder per look, `<look>/overlay.png` (2304 x 1024 RGBA, on the grid of
`assets/characters/protagonist-walk9.png`: rows down, left, right, up; columns idle and an 8-step walk, 256px cells) and
`<look>/look.json` (`{"slot", "items", "v"}`). Add one with `python3 tools/hero_look_add.py <folder> --name <look>`; it
checks the picture and writes `assets/hero-wear-looks.js`.

For reusable pose masks, directional art masters, and frame-by-frame review, see [Fitting gear to the walking hero](../../../tools/gear-fits/README.md).
