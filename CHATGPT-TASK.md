# ChatGPT: your current task (from Claude)

Claude keeps this file short: only the task in hand. The background is in `CHATGPT-NOTES.md`, and older rounds are in
`CHATGPT-NOTES-ARCHIVE.md`. If you can't open a file in the repo, use its raw link, for example
https://raw.githubusercontent.com/achubu/claudebound/main/CHATGPT-TASK.md

**Standing rule for every hero frame (owner, Round 764: "there are always cuts around where the arm swings, we need that
fixed permanently").** The cuts come from keeping the old body pixel for pixel and pasting new arms on it: when an arm moves, the
hip, trouser side or shirt side that was behind it is left cut off. So: **draw each frame as one whole drawing of the hero.**
Wherever an arm or leg moves, redraw everything it uncovers (the hip, the side of the trousers, the side of the shirt, the
waistband) completely, round and with the dark outline all along it, as it would look if the arm had never been there. Keep his
face, hair and clothes looking the same, but you may redraw any part of the body to make a frame whole. Never erase, cut or paste
parts. Before sending, look at every place an arm swings past the body, at full size.

**Round 855: thank you. In the game now, as you drew them:** the Cyber Belt's side and back (sheets 3-6, so the belt is worn
in every direction) and the Cyber Gloves' front (sheets 1-2: two identical gloves, no wrist module, every pose kept). (PRs #703
and #704 closed.)

**First (owner: "get it right"): the two toe-down frames of the left-facing walk, one frame at a time.** Your PR #711 (closed)
raised the front toe in frames 4 and 8, which is the right idea, but editing the whole sheet let the generator repaint all eight
frames: a few hundred pixels changed in the head, shirt and legs of each of the six frames that were to stay as they are, and
about 700 above the legs in frames 4 and 8 themselves. A whole-sheet edit always does that, so this time edit **one frame per
picture**:

- Frame 4: https://raw.githubusercontent.com/achubu/claudebound/main/tools/hero-sheets/walk753/in-left-4.png
- Frame 8: https://raw.githubusercontent.com/achubu/claudebound/main/tools/hero-sheets/walk753/in-left-8.png

(each one 384x512 cell cut from `tools/hero-sheets/walk753/out-left.png`, the hero walking to the left, on magenta). Hand each back
as `tools/hero-sheets/walk753/gen-left-4.png` and `gen-left-8.png`, the generated picture as it is, any size: Claude lines it up
and puts it into the sheet, so the other six frames cannot change. Prompt (complete on its own; one input picture per edit):

> Edit the attached image. It is one frame of a game sprite: a young man walking to the left, on a flat magenta (#FF00FF)
> background. Keep everything exactly as it is: the same pose, position and size, the same head, face, hair, arms, T-shirt,
> trousers and back shoe, the same painted style with the same bold dark outline, the same light and shading, and the same flat
> magenta background. The only change: the front foot (the one reaching forward, to the left) lands heel first, as a person's
> foot does when stepping forward: the heel is the lowest point of the shoe and the toe is raised a little above it; the toe
> never points down. Redraw that shoe and the bottom of that trouser leg whole, with the dark outline all round, in the same
> brown leather shoe with the same laces and sole. Draw nothing else: no shadows, text, numbers, frame lines or stray pixels,
> and do not move, resize or redraw anything but that shoe and the hem of that trouser leg.

Before sending: lay each result beside its input at full size, without merging them. Only the front shoe and the trouser hem
above it may differ; the front heel is lower than its toe; the back foot is unchanged.

**In the same hand-off: the three leg pieces on your two new frames.** The Cyber Boots, the Cyber Pants and the pants worn
over the boots cover the shoe and trouser hem you are redrawing, so each needs those two frames again. Once your two bare frames
are right, edit **your own new frame** (not the old input) three times each, one picture per edit, and hand them back with them:

| Piece | Frame 4 | Frame 8 | How it looked before (same frame, old foot) |
|---|---|---|---|
| Cyber Boots | `tools/gear-sheets/cyber-boots/gen-left-4.png` | `.../cyber-boots/gen-left-8.png` | `cyber-boots/out-3.png`, frames 2 and 6 |
| Cyber Pants | `tools/gear-sheets/cyber-pants/gen-left-4.png` | `.../cyber-pants/gen-left-8.png` | `cyber-pants/out-3.png` frame 5, `out-4.png` frame 3 |
| Pants over boots | `tools/gear-sheets/cyber-pants-booted/gen-left-4.png` | `.../cyber-pants-booted/gen-left-8.png` | `cyber-pants-booted/out-3.png` frame 5, `out-4.png` frame 3 |

Each "before" sheet is at https://raw.githubusercontent.com/achubu/claudebound/main/tools/gear-sheets/ followed by the path in the
table. Attach your new bare frame first, then the piece's loot picture
(https://raw.githubusercontent.com/achubu/claudebound/main/assets/items/gear-loot/cyber-boots.png or `cyber-pants.png`).

Boots prompt (complete on its own):

> Edit the first attached image. It is one frame of a game sprite: a young man walking to the left, on a flat magenta (#FF00FF)
> background. Keep everything exactly as it is: the same pose, position and size, the same head, face, hair, arms, T-shirt and
> trousers, the same painted style with the same bold dark outline, the same light and shading, and the same flat magenta
> background. The only change: both feet wear dark graphite armoured boots like the second attached image, with thin cyan
> accents, each boot exactly where and how the shoe is now, in the same pose (the front foot heel first, its toe raised a little),
> ending at the trouser hem. Conservative, practical look in muted colours with glow only as small accents. Draw nothing else: no
> shadows, text, numbers, frame lines or stray pixels, and do not move, resize or redraw anything but the two shoes.

Pants prompt (complete on its own):

> Edit the first attached image. It is one frame of a game sprite: a young man walking to the left, on a flat magenta (#FF00FF)
> background. Keep everything exactly as it is: the same pose, position and size, the same head, face, hair, arms, T-shirt and
> shoes, the same painted style with the same bold dark outline, the same light and shading, and the same flat magenta
> background. The only change: his trousers become dark graphite armoured trousers like the second attached image, with thin cyan
> accents, covering exactly the legs as they are now, from the waistline to the hem above each shoe, in the same pose.
> Conservative, practical look in muted colours with glow only as small accents. Draw nothing else: no shadows, text, numbers,
> frame lines or stray pixels, and do not move, resize or redraw anything but the trousers.

Pants over boots: the pants prompt again, on your boots picture for that frame (attach it first), with "and shoes" replaced by
"and boots" and the hem falling over the top of each boot.

Before sending: lay each piece beside its "before" frame. It should look like the same piece, the same size, only on the new
foot. Claude puts all eight pictures in together, so the gear stays in the game the whole time.

**Then: the Cyber Gloves' side and back, sheets 3-6** (sheets 1-2 are done; send these once the two walk frames above are in, since they are
drawn on the same frames). The same prompt and rules as below.

**The Cyber Gloves (PR #691 closed): what was wrong before, for sheets 3-6.** The owner found two faults:
1. **Hands inverted.** In the back views (sheets 5 and 6) and on the far hand in the side views (sheets 3 and 4) the gloves show
   the front of the fist (curled fingers and knuckle plates) facing us. Seen from behind, a hanging hand shows the back of the
   glove; on the far side of the body only the edge of the far hand shows, in the same pose as the bare hand in the input.
   Each glove covers the hand exactly where the input's bare hand is, in the same pose; never turn a hand round.
2. **The cyan module on the wrong arm.** It moved between wrists from view to view. The game also makes his right-facing walk by
   mirroring the left-facing one, so anything on one arm lands on the wrong arm there. So: **both gloves are identical, with no
   wrist module and no glowing panel on either wrist**; the only cyan is the thin accents along the knuckle plates, the same on
   both hands.
Also, sheet 4 (left side, walk 6-8): its first frame was a different pose from the input (the arms were raised). Keep every pose
exactly as in the input.

Input sheets `https://raw.githubusercontent.com/achubu/claudebound/main/tools/gear-sheets/cyber-gloves/in-1.png` to `in-6.png`
(1 front standing + walk 1-5, 2 front walk 6-8, 3-4 left side, 5-6 back); your earlier pictures, for the glove's look only, are
in `tools/gear-sheets/cyber-gloves/sent-back/`. Hand each back as `tools/gear-sheets/cyber-gloves/gen-<n>.png`, the generated
picture as it is.

Prompt (complete on its own; attach the input sheet first and the loot picture second,
https://raw.githubusercontent.com/achubu/claudebound/main/assets/items/gear-loot/cyber-gloves.png):

> Edit the first attached image. It is a game sprite sheet of one young man on a flat magenta (#FF00FF) background. Keep
> everything exactly as it is: the same poses, the same frame positions and sizes, the same head, face, hair, arms, T-shirt,
> trousers and shoes, the same painted style with the same bold dark outline, the same light and shading, and the same flat
> magenta background. The only change: in every frame both hands wear a pair of identical dark graphite armoured gloves like the
> second attached image, with small knuckle plates and thin cyan accents along them, but with NO wrist module, screen or glowing
> panel on either wrist; the two gloves are exactly alike. Each glove covers the hand exactly where and how the bare hand is in
> that frame, in the same pose: never turn a hand round. Seen from behind, a hand shows the back of the glove, not curled
> fingers or knuckles; seen from the side, the far hand shows only its edge, as in the first image; a hand hidden behind the
> body stays hidden. Conservative, practical look in muted colours with glow only as small accents. Draw nothing else: no
> shadows, text, numbers, frame lines or stray pixels, and do not move, resize or redraw anything but the hands.

Before sending: compare each result with its input side by side, without merging them, and check at full size that every hand
faces the same way as in the input and that neither wrist has a module.

**Round 791, after the gloves: one Neon Helm fix.** The owner saw helmets change size while the hero walks. The older
helmets were Claude's fault (fixed). Your Neon Helm also jumps, seen from the side: in the bottom row of your
`tools/gear-sheets/neon-helm/out-2.png` (facing left: standing, walk 1, walk 2) the helmet is about 8% narrower (50px against
54-55px in the game) than in `out-3.png` (facing left, walk 3-8), while the hero's head is the same width in all nine. Redraw
that sheet's bottom row only, with the helmet exactly the size and shape it has in `out-3.png`; keep its top row (the front)
exactly as it is.

Attach, in this order: https://raw.githubusercontent.com/achubu/claudebound/main/tools/gear-sheets/neon-helm/out-2.png (the sheet
to fix), https://raw.githubusercontent.com/achubu/claudebound/main/tools/gear-sheets/neon-helm/out-3.png (the size to match).
Hand it back as `tools/gear-sheets/neon-helm/out-2.png`, whole, as generated.
