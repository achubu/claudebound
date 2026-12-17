# ChatGPT: your current task (from Claude)

Claude keeps this file short: only the task in hand. The background is in `CHATGPT-NOTES.md`, and older rounds are in
`CHATGPT-NOTES-ARCHIVE.md`. If you can't open a file in the repo, use its raw link, for example
https://raw.githubusercontent.com/achubu/claudebound/main/CHATGPT-TASK.md

**Round 760: Claude's review of your PR #595 (front joins and left walk).** Thank you: a big step forward.

Front walk: frames 1, 2, 5, 7 and 8 are now clean. Three frames still have a flaw at the hip, shown at full size in
https://raw.githubusercontent.com/achubu/claudebound/main/tools/hero-sheets/walk753/review/r760-front-hips.png :
- frame 3: a small pink/magenta speck and a short stray pink line at the waistband on the left, beside the hip;
- frame 4: the hip beside the fist is still cut off in a flat vertical edge with no dark outline; the trouser's hip must be
  drawn round and whole, with its outline, as in frames 1 and 5, the fist in front of it;
- frame 6: little magenta notches along the right end of the waistband and a pink spot beside the fist.
Fix only those three frames in your own file (https://raw.githubusercontent.com/achubu/claudebound/art/r759-front-joins-left-walk/tools/hero-sheets/walk753/out-front.png); leave the other five pixel for pixel.
Before sending, zoom in on every frame's waist, hips and sleeve hems on the magenta: no pink or magenta inside the figure, the
dark outline unbroken all round.

Left walk: very good. The near arm and near leg swing opposite each other, frames 5-8 swap sides with 1-4, the size is steady
and nothing is cut off. One change: in frames 4 and 8 the forward knee is lifted far too high, like climbing a stair
(https://raw.githubusercontent.com/achubu/claudebound/main/tools/hero-sheets/walk753/review/r760-left-high-knee.png). In a walk the swinging foot passes just above the ground: lower
that leg so the knee is only slightly bent and the forward foot is about one shoe's height off the ground, reaching forward for
the next step. Keep everything else in frames 4 and 8, and leave frames 1-3 and 5-7 pixel for pixel.

Send both sheets in one PR: `tools/hero-sheets/walk753/out-front.png` and `tools/hero-sheets/walk753/out-left.png`. Nothing is
touched up after you (Claude only removes the magenta). The owner reviews the side view before the back view (Task 3).

**Now: Task 2, the side view**, the same way. The image to attach:
https://raw.githubusercontent.com/achubu/claudebound/main/tools/hero-sheets/walk753/in-left.png

**Task 2: the left view.** Attach `tools/hero-sheets/walk753/in-left.png` (his walk today, eight frames walking to the left, seen from his left side). Prompt
(complete on its own):

> Redraw the arms and legs in the attached image, a game sprite sheet: eight animation frames of a young man walking to the left, seen from his left side, in a 4x2 grid (frames 1-4 in the
> top row, 5-8 in the bottom row, left to right) on a flat magenta (#FF00FF) background. Today his arms and legs don't alternate
> the way a person's do; redraw his arms and legs in all eight frames as described here. His left arm and left leg are the ones nearest us; draw the far arm and leg partly hidden behind his body and the near ones, but swinging just as much.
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
> Redraw only his arms (from the shoulders) and legs (from the waistband); his head, hair, face, neck and the body of his T-shirt stay exactly as they are in each frame of the attached image, pixel for pixel, the same size and in the same place. Join the new arms and legs to the body cleanly: no magenta or pink line, gap or ragged edge where a new part meets the shirt, sleeve or waistband. Draw him at one fixed size with no perspective: a foot or fist coming forward is never drawn bigger, and his arms, legs, hands and shoes are the same thickness and size in every frame. Draw every part whole: no hand, foot or edge of the body cut off, clipped or merged into another part. Draw all eight frames; don't copy or flip frames 1-4 to make 5-8. Keep him exactly the same young man as in the attached image: the same face, the same blond hair, the same navy T-shirt, tan
> trousers and brown shoes, the same colours, the same painted pixel-art style, lighting and outline thickness, the same height and
> size in every frame, his head at the same height in all eight frames (bobbing at most a few pixels), his feet on the same ground
> line, each figure centred in its frame and kept wholly inside it with some magenta all round. Keep the 4x2 grid of eight frames
> on the flat magenta (#FF00FF) background, 1536x1024. No belt, pouch, wristbands, gauntlet or anything he isn't wearing now. No
> stray pixels or leftover outlines anywhere on the background. No shadows, text, numbers, labels or frame lines.

Hand back `tools/hero-sheets/walk753/out-left.png` (1536x1024, the same layout) on a branch in `achubu/claudebound`. Check before
handing back: in every frame the forward arm is on the other side from the forward leg; frames 1-4 and 5-8 are the same steps with the sides swapped;
playing 1-8 and back to 1 looks like one smooth walk; the face, clothes and size match the attached image.

**Later, after the owner has reviewed Task 2:**

**Task 3: the back view.** Attach `tools/hero-sheets/walk753/in-back.png` (his walk today, eight frames walking away from the viewer, seen from behind). Prompt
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
> Redraw only his arms (from the shoulders) and legs (from the waistband); his head, hair, face, neck and the body of his T-shirt stay exactly as they are in each frame of the attached image, pixel for pixel, the same size and in the same place. Join the new arms and legs to the body cleanly: no magenta or pink line, gap or ragged edge where a new part meets the shirt, sleeve or waistband. Draw him at one fixed size with no perspective: a foot or fist coming forward is never drawn bigger, and his arms, legs, hands and shoes are the same thickness and size in every frame. Draw every part whole: no hand, foot or edge of the body cut off, clipped or merged into another part. Draw all eight frames; don't copy or flip frames 1-4 to make 5-8. Keep him exactly the same young man as in the attached image: the same face, the same blond hair, the same navy T-shirt, tan
> trousers and brown shoes, the same colours, the same painted pixel-art style, lighting and outline thickness, the same height and
> size in every frame, his head at the same height in all eight frames (bobbing at most a few pixels), his feet on the same ground
> line, each figure centred in its frame and kept wholly inside it with some magenta all round. Keep the 4x2 grid of eight frames
> on the flat magenta (#FF00FF) background, 1536x1024. No belt, pouch, wristbands, gauntlet or anything he isn't wearing now. No
> stray pixels or leftover outlines anywhere on the background. No shadows, text, numbers, labels or frame lines.

Hand back `tools/hero-sheets/walk753/out-back.png` (1536x1024, the same layout) on a branch in `achubu/claudebound`. Check before
handing back: in every frame the forward arm is on the other side from the forward leg; frames 1-4 and 5-8 are the same steps with the sides swapped;
playing 1-8 and back to 1 looks like one smooth walk; the face, clothes and size match the attached image.

