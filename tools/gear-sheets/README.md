# Gear sheets: the hero drawn wearing one piece in every frame (Round 707)

> **Round 779:** the live pipeline is `tools/build_sheet_look.py <look>` (frames listed in `<look>/sheets.json`; it refuses frames
> the game no longer draws and stamps the look with the hero sheet). The 36-frame `front/left/right/back.png` sheets and
> `tools/gear_sheet_lift.py` below are history and were deleted.
>
> **Round 784:** overlapping pieces. A `sheets.json` with `"_on": "<look>"` holds input frames of the hero already wearing that
> look (its own out sheets, cells rearranged, never edited); the look built from it gets `"with"` and, with `"for": "<piece>"` in
> its look.json, replaces that piece and is drawn right after `with` when both are worn (`heroWearPairs` in
> `assets/hero-wear.js`). A look's `"clash"` leaves it off while a clashing look is worn and no pair is drawn. Missing out sheets
> are skipped (their rows wait). First use: `cyber-pants-booted` (the pants over the boots).

Owner (Round 707): "Maybe we need to generate all 36 frames of the character with each piece of gear on and overlay the
head as necessary". Placing one picture per view (`tools/gear_place.py`, Rounds 703-706) works for boots, but it cannot bend a
sleeve at the elbow or a trouser leg at the knee. So each piece is drawn on the hero, pose by pose, and Claude lifts only the
piece out of the drawing and lays it on the game's hero. The drawn head, face, arms and gauntlet are never used (except a
helmet's head), so the hero stays the same whatever he wears, and pieces still mix freely.


**Round 711 (owner): only the boots for now, until all 36 frames are right.** The current review is
`cyber-boots/review/frames-r711.png`; what to redo is in `CHATGPT-NOTES.md`, Round 711. Other looks wait.

## The reference grids (`ref/`)

The game's hero, `assets/characters/protagonist-walk9.png`, is 2304x1024: 9 frames (idle, then an 8-step walk) in 4 rows
(front, facing left, facing right, back), 256px each. An image generator can't draw that shape, so each row is laid out as a
3x3 grid on flat magenta at 1024x1024:

    ref/front-grid.png  ref/left-grid.png  ref/right-grid.png  ref/back-grid.png

Frame order in a grid is left to right, top to bottom: idle, walk 1-3 / walk 4-6 / walk 7-8, with the last cell the eighth
walk frame (cells 1-9 = the row's frames 1-9).

## What to hand back

For each look, four images, one per grid, the same size (1024x1024), the same layout and the same magenta background:

    tools/gear-sheets/<look>/front.png  left.png  right.png  back.png

`<look>` is the folder name in `assets/characters/looks/` (`cyber-boots`, `cyber-chest`, `cyber-pants`, `cyber-gloves`,
`cyber-belt`, `neon-helm`, ...). Start with `cyber-boots`: it is the trial against today's placed boots.

## The prompt (one per grid; the full text is repeated for each)

Edit the attached image. It is a sprite sheet of one game hero, <facing the viewer | walking to the left | walking to the
right | seen from behind>, in nine animation frames laid out in a 3x3 grid on a flat magenta (#FF00FF) background: an idle pose
and an eight-step walk. Keep everything exactly as it is: the same nine poses, the same frame positions and sizes, the same body
proportions, the same head, face and hair, the same arms and hands, the same glowing blue Aetherlink gauntlet on his arm, the
same plain tee, the same camera angle, the same light (from the same side, with the same soft shading as the rest of
the hero), the same level of detail and outline thickness, and the same flat magenta background. The only change: in every one of the nine frames the
hero now wears <the piece, described>. Draw it to follow each frame's body exactly: the same angle, the same bend and the same
place as the part it covers, so that part is completely covered. Draw nothing else: no extra props, shadows, text, frame lines
or labels, and do not move, resize or redraw any frame. Conservative, practical look in muted colours with glow only as small
accents.

Boots: "the cyber boots: chunky graphite-black armoured boots with a thick ridged sole and small cyan glow accents, reaching
just above the ankle, with the trouser legs falling over the top of them".

## Checks before handing back (Claude runs the same ones)

- Every frame stays where it was: lay the result over the grid; the head, hands and unworn clothes should not move.
- The piece covers its part in all nine frames (no brown shoe, bare ankle or old sleeve showing).
- One piece, the same design in every frame (no strap that comes and goes, no colour drift).
- Flat magenta background, nothing else added.
- Looked at game size too (the hero is drawn at about a third of the sheet's size, 84px for a 256px frame): no stray
  pixels, no detail that turns to noise, outlines as thick as the hero's own (Round 710, from the owner's notes on AI gear art).

## Bringing a look in (Claude, Round 709)

    python3 tools/gear_sheet_lift.py <look> --cover <part> --report

ChatGPT's picture is compared with each reference grid rebuilt from today's hero sheet; what changed, below the knee line
(`--ymin 140`; a helmet takes `--head`), is the piece. Around the part it replaces (`--cover`: `foot` for boots, the shoe
and bare ankle) every changed pixel is taken, even in a colour close to the old one; a one- to three-pixel sliver of the old
part's outline is filled from the piece; magenta at the piece's edge is taken out; nothing goes over the gauntlet, and pixels
ChatGPT left as they were (the trousers over a boot top) are not taken, so the piece goes under them. Then bump the look's
`v` in `look.json`, run `python3 tools/hero_look_add.py --rebuild`, and add the look to `tests/gear-sheet-lift.test.cjs`.
If the hero sheet changes, rebuild the reference grids (the same layout as `ref_grid` in the tool) before asking for more.
