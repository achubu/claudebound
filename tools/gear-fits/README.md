# Fitting gear to the walking hero

> **Round 779:** `tools/fit_gear_look.py`, `tools/gear_place.py`, `tools/gear_sheet_lift.py` and their placements were deleted
> (they fitted gear to earlier heroes). A look drawn by ChatGPT on the walk frames goes in with `tools/build_sheet_look.py`.

**Round 703 (owner): this process is replaced.** "We just want to make the gear, turn it and cut as needed ... overlays that can
cover the entire arm or leg"; "the gear just needs to cover the base image, not be a perfect fit over it". `tools/fit_gear_look.py`
below stretched each picture into a hand-traced outline of the hero's own body in every frame and smeared edge colours to fill
it, which made the jagged edges and stray textures. Use **`tools/gear_place.py`** instead: each piece is a few clean pictures
(one per view, `tools/gear-art/<look>/`), placed whole in every frame, turned to that frame's angle, at one size per view, and
fitted automatically so it covers what it should (`--fit shoe`); the placement is saved in `tools/gear-place/<look>.json` and
can be corrected by hand. Run `python3 tools/gear_place.py --help` for its use. The old process is kept below for
reference only.

Use the approved loot picture as the design reference. The live hero has four rows (front, left, right, back), each with an idle followed by eight walking frames. A fit profile records where each visible part sits in those frames. A separate art folder holds the images that give the parts their appearance.

## Build and inspect the boot example

From the repository root, with Python, Pillow, NumPy and SciPy installed:

    python tools/fit_gear_look.py tools/gear-fits/boots tools/gear-art/cyber-boots /tmp/boots-review --loot assets/items/gear-loot/cyber-boots.png

Open the reference comparison and check the cuff, buckle, laces, toe lights and tread. Play the walk strip through the wrap from step eight to step one. Inspect the four numbered 4× sheets to compare the bare and equipped foot in every pose. Check where toes lift, heels leave the ground, legs cross or the underside faces the viewer. These are visual decisions. A coverage pass alone cannot approve them.

## The owner's rule (Round 692)

Draw the whole piece in every frame, and nothing beyond it: no extra slabs, cuffs or fill. Remove part of it only where
something is really in front of it (the other leg or boot, an arm, a hand, a hanging trouser hem). Where nothing is in front,
the piece shows whole.

## The new hero (Round 698)

Gear is fitted to `assets/characters/protagonist-walk9.png`. `tools/build_base_hero.py` builds it from the simple hero (Round 696)
with the Aetherlink gauntlet over it. Every look must cover what it is meant to cover in all 36 frames, with nothing of the hero's
own clothing showing past its edge. In each frame it follows that frame's angle: true side views in rows 2-3, the back in
row 4, tilting with the foot and swinging with the limb. Never paint over the gauntlet. `CHATGPT-NOTES.md`, Round 698, has the
whole brief.

## Make another piece

For another boot of similar proportions, copy the six transparent masters into a new art folder and replace their contents with the new design. Keep the same camera directions, facing and joint positions. Run the command with the new folder and loot image. The saved fit is shared. If the new piece has a different silhouette, copy the profile before editing its masks.

For another slot, author a profile against the current hero. In the two-channel grayscale-plus-alpha parts.png, grayscale zero is background and values 1, 2, etc. identify visible parts (for example, the two arms). Alpha is the final antialiased silhouette. Each cell is 256 pixels square. Trace it over that cell's hero, protecting foreground limbs and other slots. The 36 entries in fit.json follow sheet order. In each entry the first record is part 1, the second part 2, and so on. Each specifies the master filename without .png, an image-space rotation in degrees (positive clockwise), and an optional horizontal mirror applied before rotation. Supply a new master when a fundamentally different surface is showing. The renderer fits each part independently and clips it to the saved silhouette.

If a plate looks squeezed at a crossing, inspect the part labels first. If the sole looks flat, inspect the chosen master. If the entire piece rides high, fix the mask against the hero. Rebuild the review from those inputs so the next design inherits the correction.

For an existing look, copy the reviewed overlay.png into its look folder, increment its look.json version and run the commands below. For a new item mapping, use the handoff-folder command in tools/hero_look_add.py. Review the item worn alone and with adjacent slots before submitting.

    python tools/hero_look_add.py --rebuild
    python tools/hero_look_add.py --check

The boot profile is calibrated to the hero sheet SHA in fit.json. After a hero change, compare the affected cells before updating the recorded hash.
