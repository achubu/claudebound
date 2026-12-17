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

**Round 769: your PR #605 is in the game, except the back walk.** Thank you: the front hips in frames 1-7 are whole now, and the
left walk's frames 4-6 stand at the height of the others (no more limp). Three things are left.

1. **Front walk, frame 8.** You kept it as it was, and it still has the old cut: on the right of the picture his hip has no
   outline and a magenta gap shows between the hip and his hand, and his shirt's side there is cut flat:
   https://raw.githubusercontent.com/achubu/claudebound/main/tools/hero-sheets/walk753/review/r769-front-frame8.png . Attach https://raw.githubusercontent.com/achubu/claudebound/main/tools/hero-sheets/walk753/out-front.png ; redraw frame 8 whole (the standing rule above), in the same pose,
   size and place; leave frames 1-7 pixel for pixel.

2. **Back walk: drawn cleanly, but he is not the same man as the front.** Your eight back frames have no cuts and the walk
   alternates well. But next to the front view (https://raw.githubusercontent.com/achubu/claudebound/main/tools/hero-sheets/walk753/review/r769-back-vs-front.png : front standing, front walking, then two of
   your back frames):
   - his **hair** is orange-copper and spiky; the front's is sandy blond, full and swept (measured: your back
     (228,134,72), the front (180,119,64));
   - his **trousers** are a lighter, brighter tan (yours (217,159,95), the front (172,133,86));
   - the **style** is smoother and more 3D, with thin outlines; the front is painted pixel art with a bold dark outline all round.
   Attach your draft https://raw.githubusercontent.com/achubu/claudebound/main/tools/hero-sheets/walk753/back-draft-r769.png and https://raw.githubusercontent.com/achubu/claudebound/main/tools/hero-sheets/walk753/ref-front-idle.png . Prompt (complete on its own):

> The first attached image is a game sprite sheet: eight animation frames of a young man walking away from the viewer, seen from
> behind, in a 4x2 grid on a flat magenta (#FF00FF) background, 1536x1024. Keep every pose, every frame's size and place, and the
> walk exactly as they are. Redraw him so he is the same young man as in the second attached image (the front view, standing),
> seen from behind: the same sandy blond hair, full and swept, the same colour and the same volume as the front (not orange, not
> spiky); the same khaki tan trousers, as dark as the front's; the same painted pixel-art style, with the same bold dark outline
> all round his body, arms, hair and clothes as the front view. The same dark navy T-shirt and brown shoes. Draw each frame as one
> whole drawing: no cut edges anywhere an arm swings past his body. Keep the 4x2 grid on the flat magenta background. No belt,
> pouch, wristbands or gauntlet, no shadows, text, numbers or frame lines, no stray pixels on the background.

   Hand back `tools/hero-sheets/walk753/out-back.png`. Before sending, put one of your back frames beside the front view and
   compare hair colour, trouser colour and outline thickness.

3. **The standing back frame (Task 3b, not sent yet).** Attach https://raw.githubusercontent.com/achubu/claudebound/main/tools/hero-sheets/walk753/in-back-idle.png and https://raw.githubusercontent.com/achubu/claudebound/main/tools/hero-sheets/walk753/ref-front-idle.png . Redraw him
   standing, seen from behind, as the same young man as the front view (hair, colours, build, outline as in item 2), at the same
   height and place as https://raw.githubusercontent.com/achubu/claudebound/main/tools/hero-sheets/walk753/in-back-idle.png , one 384x512 frame on flat magenta. Hand back
   `tools/hero-sheets/walk753/out-back-idle.png`.

Send all three in one PR. Nothing is touched up after you (Claude only removes the magenta).
