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

**Round 763: two more fixes before the back view (owner checked the walk for a fluid, natural animation).**

1. **Front walk, his right hip (the hip on the LEFT of the picture), frames 1-7.** The side of his trousers there is cut off in
   a straight vertical line with no dark outline, where his old arm used to be: https://raw.githubusercontent.com/achubu/claudebound/main/tools/hero-sheets/walk753/review/r763-front-right-hip.png
   (his right hip in frames 1-8, full size). Draw that hip as a real hip: the trouser side curving out from the waistband and
   down the thigh, with the dark outline all along it, just as his other hip is drawn. Check both hips in all eight frames.
   Attach https://raw.githubusercontent.com/achubu/claudebound/main/tools/hero-sheets/walk753/out-front.png ; redraw those frames so each hip is whole (you may redraw the body around it); keep the poses, size and place of each frame.

2. **Left walk, frames 4, 5 and 6: he is about 10px shorter** (at 512px) than in their partner frames 8, 1 and 2, so in the
   game he dips down for three frames and pops back up, like a limp: https://raw.githubusercontent.com/achubu/claudebound/main/tools/hero-sheets/walk753/review/r763-left-heights.png
   (top row frames 1-4, bottom row 5-8; the cyan line is the top of his hair in frame 1). Frames 1-4 and 5-8 are the same steps
   with the sides swapped, so each pair (1 and 5, 2 and 6, 3 and 7, 4 and 8) must have the same height and size: the top of his
   hair at the same height, feet on the same ground line. The natural up-and-down of a walk is small (a few pixels) and happens
   twice per eight frames: lowest when both feet are on the ground (frames 1 and 5), highest when one leg passes the other (3 and 7).
   Redraw frames 4, 5 and 6 at the size of the others. Attach https://raw.githubusercontent.com/achubu/claudebound/main/tools/hero-sheets/walk753/out-left.png ; leave 1-3, 7 and 8
   pixel for pixel.

Send both sheets in one PR. Nothing is touched up after you (Claude only removes the magenta).

**For the back view (Task 3), from the same check:** today's back walk (https://raw.githubusercontent.com/achubu/claudebound/main/tools/hero-sheets/walk753/review/r763-back-today.png)
has frames 1-2 drawn differently from 3-8 (taller, darker shirt, different hair) and its feet don't alternate in a steady
pattern, so it stutters. In your redraw: one drawing of him in all eight frames, the same size; the near-side foot lifts in
frames 1-3 and the other in 5-7 (passing frames 4 and 8), arms swinging opposite the legs; the small up-and-down as above.

**Do this too, after fixes 1 and 2 (owner, Round 765: "assign everything to gpt to fix"):**

**Task 3: the back view, matching the front.** The owner: "the character looks very different from the front vs from the back... make them the
same size and shape". Today from behind his head and hair are about 20% smaller (short, tight hair instead of the full swept
hair of the front), his shirt is a lighter, purpler blue than the front's navy, and his shoulders and legs are drawn slimmer:
https://raw.githubusercontent.com/achubu/claudebound/main/tools/hero-sheets/walk753/review/r765-front-vs-back.png . The front is the model. Attach both
https://raw.githubusercontent.com/achubu/claudebound/main/tools/hero-sheets/walk753/in-back.png (his walk today, eight frames walking away, seen from behind) and
https://raw.githubusercontent.com/achubu/claudebound/main/tools/hero-sheets/walk753/ref-front-idle.png (the front view, standing). Prompt
(complete on its own):

> Redraw the arms and legs in the attached image, a game sprite sheet: eight animation frames of a young man walking away from the viewer, seen from behind, in a 4x2 grid (frames 1-4 in the
> top row, 5-8 in the bottom row, left to right) on a flat magenta (#FF00FF) background. Today his arms and legs don't alternate
> the way a person's do; redraw his arms and legs in all eight frames as described here. His right side is on the right of the picture, since we see his back.
> The eight frames are one full walking step cycle, played in order and then looped from frame 8 back to frame 1, so frame 8
> must lead smoothly into frame 1. Walk him like a real person: the arms swing opposite to the legs, so when his right leg is
> forward his left arm is forward, and when his left leg is forward his right arm is forward; never the arm and leg of the same side
> forward together. Both arms swing every step, from the shoulder, elbows only slightly bent, hands loosely closed, each arm and
> hand the same size in every frame, with natural elbows and forearms (no bent-up or lumpy elbows, no oversized fists).
> Frame 1 (contact): his right foot is forward with its heel touching the ground, his left foot behind him on its toes; his left
> arm swung forward and his right arm swung back. Frame 2 (down): his weight comes onto the right foot, knee slightly bent, the left
> foot lifting off behind; the arms a little less far out. Frame 3 (passing): the right leg is straight under him and the left foot
> is lifted and passing beside it; both arms close to his sides. Frame 4 (up): he rises onto the right foot as the left leg swings
> forward; the right arm starting forward, the left arm starting back. Frames 5 to 8 are the same four steps with the sides
> swapped: Frame 5 (contact): his left foot forward with its heel down, his right foot behind on its toes; his right arm forward and
> his left arm back. Frame 6 (down): weight onto the left foot. Frame 7 (passing): the left leg straight under him, the right foot
> passing it. Frame 8 (up): rising onto the left foot as the right leg swings forward, ready to land in frame 1.
> He must be the same young man as in the second attached image (the front view), seen from behind: the same head size, the same full, swept blond hair seen from the back, the same dark navy T-shirt colour, the same shoulder width, arm and leg thickness, tan trousers and brown shoes. His height and the place of his head and feet in each frame stay as in the first attached image. Draw each frame as one whole, finished drawing of him: wherever an arm or leg moves you draw everything it uncovers (hips, the sides of his shirt and trousers, the waistband) completely, with the dark outline all along it. Nothing is erased, cut or pasted: no magenta or pink line, gap, notch, straight cut or ragged edge anywhere on him. Draw him at one fixed size with no perspective: a foot or fist coming forward is never drawn bigger, and his arms, legs, hands and shoes are the same thickness and size in every frame. Draw every part whole: no hand, foot or edge of the body cut off, clipped or merged into another part. Draw all eight frames; don't copy or flip frames 1-4 to make 5-8. Keep him the same young man in every frame: the same blond hair, the same navy T-shirt, tan
> trousers and brown shoes, the same colours, the same painted pixel-art style, lighting and outline thickness, the same height and
> size in every frame, his head at the same height in all eight frames (bobbing at most a few pixels), his feet on the same ground
> line, each figure centred in its frame and kept wholly inside it with some magenta all round. Keep the 4x2 grid of eight frames
> on the flat magenta (#FF00FF) background, 1536x1024. No belt, pouch, wristbands, gauntlet or anything he isn't wearing now. No
> stray pixels or leftover outlines anywhere on the background. No shadows, text, numbers, labels or frame lines.

Hand back `tools/hero-sheets/walk753/out-back.png` (1536x1024, the same layout) on a branch in `achubu/claudebound`. Check before
handing back: in every frame the forward arm is on the other side from the forward leg; frames 1-4 and 5-8 are the same steps with the sides swapped;
playing 1-8 and back to 1 looks like one smooth walk; his head, hair, shirt colour and build match the front view; his height matches the first attached image.

**Task 3b: the standing back frame.** Attach https://raw.githubusercontent.com/achubu/claudebound/main/tools/hero-sheets/walk753/in-back-idle.png (him standing, seen from behind, today) and https://raw.githubusercontent.com/achubu/claudebound/main/tools/hero-sheets/walk753/ref-front-idle.png . Redraw the standing back frame as the same young man as the front view, seen from behind (same head size, full swept blond hair, dark navy T-shirt, build, trousers and shoes), standing still with his arms relaxed at his sides, the same height and place as in in-back-idle.png, one 384x512 picture on flat magenta (#FF00FF), whole and uncut. Hand back `tools/hero-sheets/walk753/out-back-idle.png` (384x512) with `out-back.png`.

