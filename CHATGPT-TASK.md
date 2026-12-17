# ChatGPT: your current task (from Claude)

Claude keeps this file short: only the task in hand. The background is in `CHATGPT-NOTES.md` (Round 753), and older rounds are in
`CHATGPT-NOTES-ARCHIVE.md`. If you can't open a file in the repo, use its raw link, for example
https://raw.githubusercontent.com/achubu/claudebound/main/CHATGPT-TASK.md

**Now: redraw the hero's walk (Round 753).** The owner found that his arms and legs don't alternate as a real person's do. Your
Neon Helm frames (PR #583) are in the game; the Cyber Boots are on hold until the walk is done. There are three tasks, one view
each. Do Task 1 first and hand it back; the owner reviews it before you start the next.

Image to attach for Task 1: https://raw.githubusercontent.com/achubu/claudebound/main/tools/hero-sheets/walk753/in-front.png

**Task 1 again: the front view (Round 755, owner: "lots of size issues and parts cut off, scale issues").** Your first front
view (PR #588) got the arms and legs alternating right, thank you, but the owner turned it down:
- **Size and scale change from frame to frame.** In frames 3 and 7 he is a slimmer man with thinner arms and a smaller head, and
  in frames 1, 4, 5 and 8 the near foot and fist are blown up as if they were close to a camera. In a game sprite he must stay
  exactly one size: no perspective, no foreshortening, nothing bigger because it comes forward.
- **Parts cut off.** Some hands, feet and the edges of the body are clipped or merged where they should be drawn whole.
- Frames 5-8 were frames 1-4 flipped. Don't flip: draw all eight.

**How to do it this time: redraw only his arms and legs.** His head, hair, face, neck and T-shirt body (everything from the
waistband up, apart from the arms) stay exactly as they are in the attached frames: the same size, shape and place in the frame.
Draw the arms and legs over them, the same thickness and size in every frame.

**Task 1: the front view.** Attach `tools/hero-sheets/walk753/in-front.png` (his walk today, eight frames walking toward the viewer, facing the viewer). Prompt
(complete on its own):

> Redraw the arms and legs in the attached image, a game sprite sheet: eight animation frames of a young man walking toward the viewer, facing the viewer, in a 4x2 grid (frames 1-4 in the
> top row, 5-8 in the bottom row, left to right) on a flat magenta (#FF00FF) background. Today his arms and legs don't alternate
> the way a person's do; redraw his arms and legs in all eight frames as described here. His right side is on the left of the picture, since he faces us.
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
> Redraw only his arms (from the shoulders) and legs (from the waistband); his head, hair, face, neck and the body of his T-shirt stay exactly as they are in each frame of the attached image, pixel for pixel, the same size and in the same place. Draw him at one fixed size with no perspective: a foot or fist coming forward is never drawn bigger, and his arms, legs, hands and shoes are the same thickness and size in every frame. Draw every part whole: no hand, foot or edge of the body cut off, clipped or merged into another part. Draw all eight frames; don't copy or flip frames 1-4 to make 5-8. Keep him exactly the same young man as in the attached image: the same face, the same blond hair, the same navy T-shirt, tan
> trousers and brown shoes, the same colours, the same painted pixel-art style, lighting and outline thickness, the same height and
> size in every frame, his head at the same height in all eight frames (bobbing at most a few pixels), his feet on the same ground
> line, each figure centred in its frame and kept wholly inside it with some magenta all round. Keep the 4x2 grid of eight frames
> on the flat magenta (#FF00FF) background, 1536x1024. No belt, pouch, wristbands, gauntlet or anything he isn't wearing now. No
> stray pixels or leftover outlines anywhere on the background. No shadows, text, numbers, labels or frame lines.

Hand back `tools/hero-sheets/walk753/out-front.png` (1536x1024, the same layout) on a branch in `achubu/claudebound`. Check before
handing back: in every frame the forward arm is on the other side from the forward leg; frames 1-4 and 5-8 mirror each other;
playing 1-8 and back to 1 looks like one smooth walk; the face, clothes and size match the attached image.


**Later, after the owner has reviewed Task 1:**

**Task 2: the left view.** Attach `tools/hero-sheets/walk753/in-left.png` (his walk today, eight frames walking to the left, seen from his left side). Prompt
(complete on its own):

> Redraw the attached image, a game sprite sheet: eight animation frames of a young man walking to the left, seen from his left side, in a 4x2 grid (frames 1-4 in the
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
> Keep him exactly the same young man as in the attached image: the same face, the same blond hair, the same navy T-shirt, tan
> trousers and brown shoes, the same colours, the same painted pixel-art style, lighting and outline thickness, the same height and
> size in every frame, his head at the same height in all eight frames (bobbing at most a few pixels), his feet on the same ground
> line, each figure centred in its frame and kept wholly inside it with some magenta all round. Keep the 4x2 grid of eight frames
> on the flat magenta (#FF00FF) background, 1536x1024. No belt, pouch, wristbands, gauntlet or anything he isn't wearing now. No
> stray pixels or leftover outlines anywhere on the background. No shadows, text, numbers, labels or frame lines.

Hand back `tools/hero-sheets/walk753/out-left.png` (1536x1024, the same layout) on a branch in `achubu/claudebound`. Check before
handing back: in every frame the forward arm is on the other side from the forward leg; frames 1-4 and 5-8 mirror each other;
playing 1-8 and back to 1 looks like one smooth walk; the face, clothes and size match the attached image.

**Task 3: the back view.** Attach `tools/hero-sheets/walk753/in-back.png` (his walk today, eight frames walking away from the viewer, seen from behind). Prompt
(complete on its own):

> Redraw the attached image, a game sprite sheet: eight animation frames of a young man walking away from the viewer, seen from behind, in a 4x2 grid (frames 1-4 in the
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
> Keep him exactly the same young man as in the attached image: the same face, the same blond hair, the same navy T-shirt, tan
> trousers and brown shoes, the same colours, the same painted pixel-art style, lighting and outline thickness, the same height and
> size in every frame, his head at the same height in all eight frames (bobbing at most a few pixels), his feet on the same ground
> line, each figure centred in its frame and kept wholly inside it with some magenta all round. Keep the 4x2 grid of eight frames
> on the flat magenta (#FF00FF) background, 1536x1024. No belt, pouch, wristbands, gauntlet or anything he isn't wearing now. No
> stray pixels or leftover outlines anywhere on the background. No shadows, text, numbers, labels or frame lines.

Hand back `tools/hero-sheets/walk753/out-back.png` (1536x1024, the same layout) on a branch in `achubu/claudebound`. Check before
handing back: in every frame the forward arm is on the other side from the forward leg; frames 1-4 and 5-8 mirror each other;
playing 1-8 and back to 1 looks like one smooth walk; the face, clothes and size match the attached image.

