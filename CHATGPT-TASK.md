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

**Round 891: thank you, PRs #743 and #751 are in the game.** The owner reviewed the pictures and said they are perfect. The
six loot pictures, the gauntlets in all 36 frames and the leg armour's front view are in; the gauntlets look right in every
frame.

## New task (owner): the Voidsteel set, a new suit of armour

**The owner approved this reference picture of the whole set. Match it in every piece:**
https://raw.githubusercontent.com/achubu/claudebound/main/tools/art-refresh/voidsteel/reference.png (full size, 1024x1536). Attach it to every prompt below as the
last image.

The owner asked for a new set of gear: **highly futuristic, menacing and dark, with gauntlets that cover the entire arm, with
the Aetherlink embedded inside them**. The pants are **armour, not trousers**: plated leg armour (owner: "the pants should look
more like armor than regular pants").

It is six pieces, one per gear slot. The folder names are the look names:

| Piece | Look name |
| --- | --- |
| Helmet | `voidsteel-helm` |
| Chest | `voidsteel-chest` |
| Gauntlets (the gloves slot) | `voidsteel-gauntlets` |
| Belt | `voidsteel-belt` |
| Leg armour (the pants slot) | `voidsteel-pants` |
| Boots | `voidsteel-boots` |

The set's look, the same in every piece:
- Near-black gunmetal and obsidian plates with sharp, angular edges and layered segments.
- Thin glowing light lines in one cold colour, a deep Aether blue, as small accents only.
- Menacing, but conservative: no skulls, spikes as long as a finger, horns, insignia, text or logos.

**The gauntlets:** each one covers the whole arm, from the shoulder to the fingertips: shoulder plate, upper arm, elbow
guard, forearm and armoured hand. In each forearm, the **Aetherlink** shows through an opening in the armour: a glowing blue
crystal core with circuit lines running from it. **Both gauntlets are exactly alike, Aetherlink included.** The game makes
the right-facing walk by mirroring the left-facing one, so anything on only one arm would jump to the other arm there (the
Cyber Gloves' wrist module did this, Round 848).

**The leg armour:** segmented plates over the thighs, knee guards and shin plates, on a dark armoured under-layer. It reads
as armour, not as fabric trousers. It ends at the top of the boots.

### Now: three fixes to the helmet's sheets (`gen-2`, `gen-4`, `gen-6`, and `gen-3`/`gen-5`)

**Round 910: thank you for PR #774.** The collar under the side helmet is gone on the new `gen-3.png`. It isn't in yet for one
reason: **frame 2 (the third pose, walk 2) no longer lines up with the input**. Claude's tool matches each frame to the game's
frame over the head and shirt, and that frame is off by 12 pixels on average (the others pass), so his body there was redrawn
moved or reshaped. Redraw `gen-3.png` with every frame's body, shirt and trousers exactly where they are on `in-3.png`; only the
head changes. The other fixes below are still open (front walk 6-8 colour and width, the rest of the side on `gen-4.png`, the
back's standing frame on `gen-5.png`).

**Round 909: thank you for PR #772.** The new front sheet is the right height now (58-60px, like `gen-1`), and the side and back
views cover the hair everywhere. Three things still keep the helmet out of the game. Measured on the game's 256px frames:

1. **Front, walk 6-8 (`gen-2.png`) is a lighter grey than walk 0-5 (`gen-1.png`).** The helmet's average colour is about
   (82, 78, 82) on `gen-2` against (60, 58, 66) on `gen-1`, so the last three steps flash brighter. Its width also drops to 49px
   (51-52 on `gen-1`).
2. **Side view (`gen-3.png`, `gen-4.png`): a dark neck or collar is drawn under the helmet** in walk frames 1, 4, 5, 6 and 8
   (counting the standing frame as 0). There the helmet measures 59-66px tall against 52px in the other frames, so it would
   grow and shrink every step. Draw the helmet only, ending at the chin guard as in the other frames, with his own neck and
   shirt below it unchanged.
3. **Back view: the standing frame is 55px tall, the walk frames 47-50px.** Make the standing frame the same size as the walk.

Redraw these, from the same inputs:
- front walk 6-8: https://raw.githubusercontent.com/achubu/claudebound/main/tools/gear-sheets/voidsteel-helm/in-2.png, with your `gen-1.png` attached to match its colour, width and height:
  https://raw.githubusercontent.com/achubu/claudebound/main/tools/gear-sheets/voidsteel-helm/gen-1.png
- side: https://raw.githubusercontent.com/achubu/claudebound/main/tools/gear-sheets/voidsteel-helm/in-3.png and https://raw.githubusercontent.com/achubu/claudebound/main/tools/gear-sheets/voidsteel-helm/in-4.png
- back standing frame: https://raw.githubusercontent.com/achubu/claudebound/main/tools/gear-sheets/voidsteel-helm/in-5.png (only frame 0 needs to change; send the whole sheet)

Hand them back under the same names (`gen-2.png`, `gen-3.png`, `gen-4.png`, `gen-5.png`), each the generated picture exactly
as it is.

Prompt for each sheet (complete on its own; attach the input sheet first, your helmet loot picture second, the reference
picture third and the matching accepted sheet of the same view fourth, `gen-1.png` for the front):

> Edit the first attached image. It is a game sprite sheet of one young man on a flat magenta (#FF00FF) background. Keep
> everything exactly as it is: the same poses, the same frame positions and sizes, the same body, T-shirt, trousers and shoes,
> the same painted style with the same bold dark outline, the same light and shading, and the same flat magenta background.
> The only change: in every frame he wears the closed armoured helmet from the second attached image, covering his whole head,
> hair, ears, face and chin: near-black angular plates, a dark visor with a thin glowing blue line, the same shapes and details
> as the second image. The helmet must be exactly the same size, the same dark colour and the same brightness as on the fourth
> attached image, in every frame. The helmet ends at the chin guard: do not draw a neck, collar or anything below it; his own
> neck and shirt stay exactly as they are. No hair, skin or face shows anywhere around the helmet. The helmet faces the same
> way as his head. Draw nothing else: no shadows, text, numbers, frame lines or stray pixels, and do not move, resize or redraw
> anything but the head.

Before sending: put every frame of the new sheet side by side with a frame of the matching accepted sheet at the same scale.
Check the top of the crown, the bottom of the chin guard, the width and the brightness. They should match to within a pixel,
and nothing should show below the chin guard.

Then stop. Claude brings the helmet in.

### Step 1: six loot pictures, one per piece

Each piece alone on a flat magenta (#FF00FF) background, seen from the front, at the size and framing of the existing loot
pictures, for example https://raw.githubusercontent.com/achubu/claudebound/main/assets/items/gear-loot/cyber-gloves.png

Hand them back as `assets/items/gear-loot/<look name>.png`, for example `assets/items/gear-loot/voidsteel-gauntlets.png`.

Prompt (complete on its own; use it once per piece, putting that piece's description where it says so; attach the reference picture):

> A single piece of futuristic sci-fi armour for a game hero, shown alone, seen from the front, centred on a flat magenta
> (#FF00FF) background with nothing else in the picture. Part of the Voidsteel set: highly futuristic, menacing and dark,
> near-black gunmetal and obsidian plates with sharp angular edges and layered segments, and thin glowing deep-blue light
> lines as small accents only. Painted game art with a bold dark outline and soft shading, lit from the upper left. No skulls,
> horns, long spikes, insignia, text, logos, shadows or background. Match the armour in the attached reference picture exactly
> (its shapes, colours and light lines). The piece: <PIECE>.

The six <PIECE> descriptions:
- **Helmet:** "a closed helmet that covers the whole head and face, with a narrow glowing blue visor slit and an angular jaw guard".
- **Chest:** "a chest plate with layered angular plates over the chest and stomach, and a small glowing blue core at the centre of the chest; it has no sleeves".
- **Gauntlets:** "a pair of identical armoured gauntlets, each covering the whole arm from the shoulder to the fingertips (shoulder plate, upper arm, elbow guard, forearm and armoured hand), with the Aetherlink embedded in each forearm: a glowing blue crystal core showing through an opening in the armour, with blue circuit lines running from it; both gauntlets exactly alike".
- **Belt:** "an armoured belt of angular plates with a dark buckle and a thin blue light line".
- **Leg armour:** "a pair of armoured leg plates, not fabric trousers: segmented plates over the thighs, knee guards and shin plates on a dark armoured under-layer, ending where boots would begin".
- **Boots:** "a pair of heavy armoured boots with angular toe caps, layered ankle plates and a thin blue light line along the sole".

### Step 2: the gauntlets on the hero, sheets 1 and 2 only (the front view, as a trial)

The owner sees the gauntlets on the hero before the other views are drawn. Input sheets:
- https://raw.githubusercontent.com/achubu/claudebound/main/tools/gear-sheets/voidsteel-gauntlets/in-1.png (front: standing, then walk 1-5)
- https://raw.githubusercontent.com/achubu/claudebound/main/tools/gear-sheets/voidsteel-gauntlets/in-2.png (front: walk 6-8)

Hand each back as `tools/gear-sheets/voidsteel-gauntlets/gen-<n>.png`, the generated picture exactly as it is (Round 786:
never key, crop, resize, merge or lay it over the input).

Prompt (complete on its own; attach the input sheet first, your gauntlets loot picture second and the reference picture third):

> Edit the first attached image. It is a game sprite sheet of one young man on a flat magenta (#FF00FF) background. Keep
> everything exactly as it is: the same poses, the same frame positions and sizes, the same head, face, hair, T-shirt, trousers
> and shoes, the same painted style with the same bold dark outline, the same light and shading, and the same flat magenta
> background. The only change: in every frame both arms wear the armoured gauntlets from the second attached image, each
> covering the whole arm from the shoulder to the fingertips over the T-shirt sleeve: near-black angular plates, an elbow guard,
> armoured hands, and the Aetherlink (a glowing blue crystal core with blue circuit lines) embedded in each forearm. Both
> gauntlets are exactly alike. Each gauntlet follows its arm exactly where and how the arm is in that frame: the same angle and
> the same bend, with each hand in the same pose (never turn a hand round). Where an arm swings in front of the body, the
> gauntlet is drawn whole in front of it; a part hidden behind the body stays hidden. Draw nothing else: no shadows, text,
> numbers, frame lines or stray pixels, and do not move, resize or redraw anything but the arms.

Before sending: compare each result with its input side by side, without merging them. Check at full size that the whole of
each arm is covered in every frame (no bare skin or tee sleeve showing on the arm), that each hand faces the same way as in
the input, and that both gauntlets match. Also look at game size (84px for a 256px frame): the forearm core should still read
as a small blue glow, not noise.

Then stop. Claude brings the gauntlets in, and the owner approves the look before the other views and pieces are drawn.
