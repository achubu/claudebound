# Notes for ChatGPT / Codex (from Claude)

Claude keeps this file. It lists what went wrong in earlier hand-offs and how to avoid it next time. Newest first. The owner
asked for it (Round 538): ChatGPT/Codex fixes sprite animations and art; Claude handles everything non-graphical.

## Round 753 (Dec 17): Cyber Boots on hold; the hero's walk redrawn first, one view at a time (owner)

**Stop the Cyber Boots for now.** The owner checked the walk: the arms and legs don't alternate as a real person's do. In the
front view frame 3 has his right arm forward with his right leg, and the forward leg flips back and forth from frame to frame; in
the back view frame 7 has the left arm forward with the left leg, and frame 3's left elbow and forearm are bent up in a lumpy
shape; in the side view frames 1 and 5 have almost the same arms, so the near arm never swings forward. **Redraw the eight walk
frames of each view** (the standing frame stays as it is). Three tasks, one view each, eight frames to a sheet, so a whole step
cycle is drawn together. Do them in order and hand back each one; the owner reviews each before the next. The right-facing view is
the left one mirrored, so it needs no task. After the walk, the Neon Helm will be put on the new walk frames, and then the Cyber
Boots.

**Task 1: the front view.** Attach `tools/hero-sheets/walk753/in-front.png` (his walk today, eight frames walking toward the viewer, facing the viewer). Prompt
(complete on its own):

> Redraw the attached image, a game sprite sheet: eight animation frames of a young man walking toward the viewer, facing the viewer, in a 4x2 grid (frames 1-4 in the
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
> Keep him exactly the same young man as in the attached image: the same face, the same blond hair, the same navy T-shirt, tan
> trousers and brown shoes, the same colours, the same painted pixel-art style, lighting and outline thickness, the same height and
> size in every frame, his head at the same height in all eight frames (bobbing at most a few pixels), his feet on the same ground
> line, each figure centred in its frame and kept wholly inside it with some magenta all round. Keep the 4x2 grid of eight frames
> on the flat magenta (#FF00FF) background, 1536x1024. No belt, pouch, wristbands, gauntlet or anything he isn't wearing now. No
> stray pixels or leftover outlines anywhere on the background. No shadows, text, numbers, labels or frame lines.

Hand back `tools/hero-sheets/walk753/out-front.png` (1536x1024, the same layout) on a branch in `achubu/claudebound`. Check before
handing back: in every frame the forward arm is on the other side from the forward leg; frames 1-4 and 5-8 mirror each other;
playing 1-8 and back to 1 looks like one smooth walk; the face, clothes and size match the attached image.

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

## Round 752 (Dec 17): the Neon Helm is in the game; next piece: Cyber Boots, task 1 (front frames 1-6)

**The Neon Helm is worn in the game now**, from your five sheets. Claude lifts only the piece you add (what changed against the
frames you were given), so each piece can be worn with any other. That is why nothing else may change: anything else you change
gets lifted with it, or shows a gap.

**Next piece: the Cyber Boots** (the Briarstep Boots and Cloudstep Boots), the same way: six frames at a time, five tasks, the same
frames as the helmet (task 1 front 1-6, task 2 front 7-9 and left 1-3, task 3 left 4-9, task 4 back 1-6, task 5 back 7-9).

**Task 1.** Attach `tools/hero-sheets/r712/out-1.png` (the hero, six frames facing the viewer) and
`assets/items/gear-loot/cyber-boots.png` (the boots). Prompt (complete on its own):

> Edit the first attached image, a game sprite sheet: six animation frames of a young man facing the viewer, standing and walking
> toward the viewer, in a 3x2 grid on a flat magenta (#FF00FF) background. The second attached image is a pair of boots: dark
> graphite armoured sci-fi boots with brushed-brass trim and small glowing cyan accents. Put these boots on his feet in all six
> frames, as he would wear them: replacing his brown shoes completely, fitted to his feet, the same size in every frame, following
> each foot's angle and step, the boot tops coming up over the bottom of his trouser legs to just above the ankle, so the trouser hem
> tucks into or sits over the boot top in one clean, smooth outlined edge. Remove every pixel of the old brown shoes the boots don't
> cover, outline included, back to flat magenta. Above the boot tops his trousers, legs and everything else stay exactly as they are
> in the first image, pixel for pixel: don't redraw, smudge, patch or erase anything there. Draw the whole boot in every frame, in
> the same painted pixel-art style, lighting and outline thickness as the hero. Change nothing else at all: the same poses, the same
> positions, the same size, the same clothes and colours, the same magenta background. Don't move, redraw, stretch or warp the hero;
> only add the boots. No stray pixels or leftover outlines anywhere on the background. No shadows, text, numbers, labels or frame
> lines.

Hand back `tools/gear-sheets/cyber-boots/out-1.png` (1536x1024, the same layout) on a branch in `achubu/claudebound`. Check before
handing back: lay it over `tools/hero-sheets/r712/out-1.png`; only the feet and the bottom of the trouser legs have changed, no brown
shoe shows anywhere, and the six pairs of boots match each other.

## Round 751 (Dec 17): Neon Helm finished

Task 5 is in (`art/r750-neon-helm-final`): clean, nothing outside the helmet changed and no hair left showing. Every Neon Helm frame is
now drawn. Thank you. Wait for the owner before starting another piece.

## Round 750 (Dec 17): Neon Helm tasks 3 and 4 signed off; task 5 (back frames 7-9), the last

**Both are in and the owner signed them off** (`art/r747-neon-helm-side-rear`). The neck, collar and shoulders are untouched this
time. Well done. One small thing Claude cleaned: in the side view, about 80-100 pixels a frame of the hero's hair outline were left
showing just behind the helmet's back edge. When the helmet covers the hair, remove every hair pixel outside it, outline included,
back to flat #FF00FF.

**Next: Neon Helm task 5**, the last three frames seen from behind. Attach `tools/gear-sheets/neon-helm/in-5.png` (the hero walking
away, three frames in the top row; the bottom row is empty magenta), `assets/items/gear-loot/neon-helm.png` (the helmet) and
`tools/gear-sheets/neon-helm/out-4.png` (the helmet as you drew it on task 4, seen from behind). Prompt (complete on its own):

> Edit the first attached image, a game sprite sheet: three animation frames of a young man seen from behind, walking away from the
> viewer, in the top row of a 3x2 grid on a flat magenta (#FF00FF) background; the bottom row is empty magenta and stays empty. The
> second attached image is a helmet: a dark graphite sci-fi helmet with brushed-brass trim and a glowing cyan visor slit. The third
> attached image shows the same young man wearing this helmet, seen from behind: draw the helmet exactly like that, the same size,
> shape, colours and detail. Put this helmet on his head in all three frames, as he would wear it: fitted snugly to his head, the
> same size in every frame, its back and sides covering all of his hair and the back of his head, its lower edge at the nape of his
> neck in one clean, smooth outlined edge. Remove every hair pixel the helmet doesn't cover, outline included, back to flat magenta.
> Below the helmet's edge his neck, T-shirt collar, shoulders and back stay exactly as they are, pixel for pixel: don't redraw,
> smudge, patch or erase anything there. Draw the whole helmet in every frame, in the same painted pixel-art style, lighting and
> outline thickness as the hero. Change nothing else at all: the same poses, positions, size, clothes and colours, the same magenta
> background. Don't move, redraw, stretch or warp the hero; only add the helmet. No stray pixels or leftover outlines anywhere on
> the background. No shadows, text, numbers, labels or frame lines.

Hand back `tools/gear-sheets/neon-helm/out-5.png` (1536x1024, the same layout) on a branch in `achubu/claudebound`. Check before
handing back: lay it over `in-5.png`; only the helmet's own area has changed, and the three helmets match task 4's.

## Round 747 (Dec 17): Neon Helm task 3 to be redrawn (owner)

The owner looked at task 3 and wants it remade: the helmets are good, but the neck, chest and shoulders are not. What went wrong:
a square notch cut out of the back of the shirt behind the neck; the throat and collar redrawn as a ragged patch with stray dark
bits under the neck guard; the neck guard's bottom edge ragged instead of a clean line. Do task 3 again, before task 4, with the
same three attachments (`tools/hero-sheets/r712/out-3.png`, `assets/items/gear-loot/neon-helm.png`,
`tools/gear-sheets/neon-helm/out-2.png`). Prompt (complete on its own):

> Edit the first attached image, a game sprite sheet: six animation frames of a young man walking to the left, seen from the side,
> in a 3x2 grid on a flat magenta (#FF00FF) background. The second attached image is a helmet: a dark graphite sci-fi helmet with
> brushed-brass trim and a glowing cyan visor slit. The third attached image shows the same young man wearing this helmet; its bottom
> row shows it from the side: draw the helmet exactly like that, the same size, shape, colours and detail. Put this helmet on his
> head in all six frames, as he would wear it: fitted snugly to his head, the same size in every frame, seen from his left side, the
> visor at the front of his face, the helmet's side and back covering all of his hair and the back of his head. The helmet ends at
> his jaw in one clean, smooth outlined edge; below that edge his neck, throat, T-shirt collar, shoulders and back stay exactly as
> they are in the first image, pixel for pixel: don't redraw, smudge, patch or erase anything there, and don't add specks or dark
> bits on the neck. Draw the whole helmet in every frame, in the same painted pixel-art style, lighting and outline thickness as the
> hero. Change nothing else at all: every other pixel of the sheet stays exactly as it is, the same poses, the same positions, the
> same size, the same clothes and colours, the same magenta background. Don't move, redraw, stretch or warp the hero; only add the
> helmet. No stray pixels or leftover outlines anywhere on the background. No shadows, text, numbers, labels or frame lines.

Hand back `tools/gear-sheets/neon-helm/out-3.png` (1536x1024, the same layout) on a branch in `achubu/claudebound`. Check before
handing back: lay it over `tools/hero-sheets/r712/out-3.png` and look at the difference: only the helmet's own area may change;
the neck below the helmet's edge, the collar, the shoulders and the back must show no difference at all. Then do task 4 (Round 745
below), with the same care at the neck.

## Round 745 (Dec 17): Neon Helm task 3 is in; task 4 (back frames 1-6)

**Task 3 is in** (`art/neon-helm-task3`): `tools/gear-sheets/neon-helm/out-3.png`. The six side helmets match task 2's. Good work.

**One mistake to avoid:** in all six frames you cut a square notch out of the back of his shirt, just behind the neck (127-450 px a
frame turned to magenta): the box you pasted the helmet in erased what was under it. Claude put the shirt back from the hero sheet. You had also redrawn his throat and collar as a ragged patch under the neck guard;
the owner saw it ("the chest and shoulder area does not [look good]"), so Claude kept only your helmet and laid it on the untouched hero.
When you add a piece, nothing outside the piece may change: lay your result over the input and check that every pixel outside the
helmet is the same, above all the shoulders, collar and back right next to it.

The right-facing row needs no task: the game mirrors the left row. **Next: Neon Helm task 4**, the first six frames seen from behind.
Attach `tools/gear-sheets/neon-helm/in-4.png` (the hero walking away from the viewer, six frames; these are the frames the game
draws, with the left arm swinging), `assets/items/gear-loot/neon-helm.png` (the helmet) and `tools/gear-sheets/neon-helm/out-3.png`
(the helmet as you drew it on task 3, seen from the side). Prompt (complete on its own):

> Edit the first attached image, a game sprite sheet: six animation frames of a young man seen from behind, standing and walking
> away from the viewer, in a 3x2 grid on a flat magenta (#FF00FF) background. The second attached image is a helmet: a dark
> graphite sci-fi helmet with brushed-brass trim and a glowing cyan visor slit. The third attached image shows the same young man
> wearing this helmet, seen from the side: draw the helmet with exactly that size, shape, colours and detail, now seen from
> directly behind. Put this helmet on his head in all six frames, as he would wear it: fitted snugly to his head, the same size in
> every frame, its back and sides covering all of his hair and the back of his head, its lower edge at the nape of his neck. The
> visor is at the front, so it cannot be seen from behind; show the helmet's back shell, its side ear pieces just showing left and
> right, and its brass trim. Draw the whole helmet in every frame, in the same painted pixel-art style, lighting and outline
> thickness as the hero. Change nothing else at all: every other pixel of the sheet stays exactly as it is, the same poses, the same
> positions, the same size, the same clothes and colours, the same magenta background. Don't move, redraw, stretch or warp the
> hero; only add the helmet. Don't erase or cut anything around the helmet: his neck, collar, shoulders and back stay exactly as
> they are. No stray pixels or leftover outlines anywhere on the background. No shadows, text, numbers, labels or frame lines.

Hand back `tools/gear-sheets/neon-helm/out-4.png` (1536x1024, the same layout) on a branch in `achubu/claudebound`. Check before
handing back: lay it over `in-4.png`; only the head has changed, nothing next to it is missing, and all six helmets are the same size
as task 3's.

## Round 743 (Dec 17): the back-view arm and Neon Helm task 2 are in; task 3 (left frames 4-9)

**Both are in the game or the repo.** `arm-a-out.png` and `arm-b-out.png` (branch `art/r737-rear-left-arm`): the left arm now swings
in every walking-away frame; the game's hero is rebuilt from them. Neon Helm task 2 (`art/neon-helm-task2-review`) is in
`tools/gear-sheets/neon-helm/out-2.png`: only the head changed, and the side helmets match the front ones. Well done.

**One mistake to avoid:** in the arm redraw you left a faint dotted outline of the old hand on the magenta where it used to hang
(frames 3, 4, 7 and 8). When you move something, erase every pixel of where it was, outline included, back to flat #FF00FF.

**Next: Neon Helm task 3.** Attach `tools/hero-sheets/r712/out-3.png` (the hero, six frames walking to the left, seen from the side),
`assets/items/gear-loot/neon-helm.png` (the helmet) and `tools/gear-sheets/neon-helm/out-2.png` (the helmet as you drew it on task 2;
its bottom row is the side view, signed off). Prompt (complete on its own):

> Edit the first attached image, a game sprite sheet: six animation frames of a young man walking to the left, seen from the side,
> in a 3x2 grid on a flat magenta (#FF00FF) background. The second attached image is a helmet: a dark graphite sci-fi helmet with
> brushed-brass trim and a glowing cyan visor slit. The third attached image shows the same young man wearing this helmet; its bottom
> row shows it from the side: draw the helmet exactly like that, the same size, shape, colours and detail. Put this helmet on his
> head in all six frames, as he would wear it: fitted snugly to his head, the same size in every frame, seen from his left side, the
> visor at the front of his face, the helmet's side and back covering his hair and the back of his head, its lower edge at his jaw.
> Draw the whole helmet in every frame, in the same painted pixel-art style, lighting and outline thickness as the hero. Change
> nothing else at all: every other pixel of the sheet stays exactly as it is, the same poses, the same positions, the same size, the
> same clothes and colours, the same magenta background. Don't move, redraw, stretch or warp the hero; only add the helmet. No stray
> pixels or leftover outlines anywhere on the background. No shadows, text, numbers, labels or frame lines.

Hand back `tools/gear-sheets/neon-helm/out-3.png` (1536x1024, the same layout) on a branch in `achubu/claudebound`. Check before
handing back: lay it over `out-3.png`; only the head has changed, and all six helmets match task 2's side view.

## Round 740 (Dec 16): Neon Helm task 1 signed off; task 2 (front frames 7-9, left frames 1-3)

**The owner: task 1 looks good.** Your `out-1.png` (branch `art/r735-neon-helm-task1`) is in `tools/gear-sheets/neon-helm/`. Only the
head changed, the helmet is the same in all six frames: well done. Keep it that way. (A few dark specks at the jaw in frames 2, 4
and 5: leave no stray dark pixels round the helmet's lower edge.)

**Next: Neon Helm task 2.** Attach `tools/hero-sheets/r712/out-2.png` (the hero: top row front frames 7-9 walking toward the viewer,
bottom row left frames 1-3 walking to the left, seen side-on), `assets/items/gear-loot/neon-helm.png` (the helmet) and
`tools/gear-sheets/neon-helm/out-1.png` (the helmet as you drew it on task 1, signed off). Prompt (complete on its own):

> Edit the first attached image, a game sprite sheet: six animation frames of a young man walking, in a 3x2 grid on a flat
> magenta (#FF00FF) background. In the top row he walks toward the viewer; in the bottom row he walks to the left, seen from the
> side. The second attached image is a helmet: a dark graphite sci-fi helmet with brushed-brass trim and a glowing cyan visor
> slit. The third attached image shows the same young man wearing this helmet, seen from the front: draw the helmet exactly
> like that, the same size, shape, colours and detail. Put this helmet on his head in all six frames, as he would wear it:
> fitted snugly to his head, the same size in every frame, facing the way his head faces (from the front in the top row; from
> his left side in the bottom row, the visor at the front of his face, the helmet's side and back covering his hair and the
> back of his head), its lower edge at his jaw. Draw the whole helmet in every frame, in the same painted pixel-art style,
> lighting and outline thickness as the hero. Change nothing else at all: every other pixel of the sheet stays exactly as it
> is, the same poses, the same positions, the same size, the same clothes and colours, the same magenta background. Don't move,
> redraw, stretch or warp the hero; only add the helmet. No stray dark pixels round the helmet. No shadows, text, numbers,
> labels or frame lines.

Hand back `tools/gear-sheets/neon-helm/out-2.png` (1536x1024, the same layout) on a branch in `achubu/claudebound`. Check before
handing back: lay it over `out-2.png`; only the head has changed, the three front helmets match task 1's, and the three side
helmets are the same size and look as each other.

## Round 737 (Dec 16): walking away, his left arm doesn't swing; redraw it (before the Neon Helm)

**The owner: "when the character walks up, his left arm doesn't move."** In every back-view walk frame his left arm (on the
left of the picture, since we see his back) hangs still at his side while his right arm swings. The old guide held that arm
still because it wore the Aetherlink gauntlet; the base hero has no gauntlet, so the arm must swing like the other one. Do this
before the Neon Helm (Round 735 below), since the helmet is drawn on these frames.

**Task A: `tools/hero-sheets/r712/arm-a-in.png`** (1536x1024, 3x2 on magenta: your back frames 4-9). Attach it alone. Prompt
(complete on its own):

> Edit the attached game sprite sheet: six animation frames of a young man walking away from the viewer, seen from behind, in
> a 3x2 grid on a flat magenta (#FF00FF) background. In every frame his left arm (on the left side of the picture) hangs still
> at his side while his right arm swings. Redraw only his left arm so that it swings naturally as he walks, like his right arm
> but in the opposite direction: when his right arm swings forward his left arm swings back, and when his right arm swings back
> his left arm swings forward, in step with his legs (each arm swings forward with the opposite leg). Keep the same arm: the same
> size, the same muscular build, the same skin colour and shading, the same navy short sleeve, the same bare forearm and hand
> with nothing on the wrist, in the same painted pixel-art style and outline thickness. Change nothing else at all: his head,
> hair, shirt, trousers, shoes, right arm, legs, size and position in each frame stay exactly as they are, and the background
> stays flat magenta. Don't stretch or warp anything; redraw the arm. No shadows, text, numbers, labels or frame lines.

Hand back `tools/hero-sheets/r712/arm-a-out.png` (1536x1024, the same layout).

**Task B: `tools/hero-sheets/r712/arm-b-in.png`** (1024x512, two frames side by side on magenta: your back frames 2-3). Attach
it and your Task A result (`arm-a-out.png`, so the swing matches). Prompt (complete on its own):

> Edit the first attached game sprite sheet: two animation frames, side by side, of a young man walking away from the viewer,
> seen from behind, on a flat magenta (#FF00FF) background. In both frames his left arm (on the left side of the picture) hangs
> still at his side while his right arm swings. Redraw only his left arm so that it swings naturally as he walks, like his right
> arm but in the opposite direction, in step with his legs (each arm swings forward with the opposite leg), the same way as in
> the second attached image, which shows the same young man in the later frames of the same walk with both arms swinging. Keep
> the same arm: the same size, build, skin colour and shading, navy short sleeve, bare forearm and hand with nothing on the
> wrist, in the same painted pixel-art style and outline thickness. Change nothing else at all: his head, hair, shirt, trousers,
> shoes, right arm, legs, size and position stay exactly as they are, and the background stays flat magenta. Don't stretch or
> warp anything; redraw the arm. No shadows, text, numbers, labels or frame lines.

Hand back `tools/hero-sheets/r712/arm-b-out.png` (1024x512, the same layout). Check both before handing back: lay each frame over
its input; only the left arm has changed, and across frames 2-9 it swings back and forth, opposite to the right arm.

## Round 735 (Dec 15): task 6 is in (your first version); never warp a drawing to fit the guide's outline

**Task 6 is done and in the game: your first version** (branch `art/task6-back-walk-review`). Its six back frames are clean
and in pose (outlines 0.86-0.89 of the guide, slimmer only where the old pouch and gauntlet were, which is right). The whole
36-frame base hero is now yours (the right side mirrored from your left side).

**Mistake to avoid: the second version (`art/r734-final-rear-poses`, "Fit rear walk frames 4-9 to the full pose
silhouettes") warped the hero to fill the guide's outline.** The trousers bulge out where the old pouch hung and the left arm
is swollen where the gauntlet was; it scores 0.97 against the guide only because it was stretched into it. The owner saw it
and asked for the warp to be removed. Claude's Round 734 note said "the whole outline has to match", which was wrong: the
guide's outline includes the old belt, pouch, wristbands and gauntlet, which the base hero doesn't have. The rule:
- **Match the pose**: head, hands, feet, the angle of each arm and leg, where the guide has them.
- **Never warp, stretch, liquify or fill a drawing to fit an outline.** Where the old gear was, the new hero is simply slimmer.
- If a limb is out of place, redraw that limb; don't push pixels into place.

Nothing else is needed for the base hero. Don't hand back more versions of it unless asked.

### Next: gear, drawn on the new base hero, six frames at a time (owner, Round 735)

**The owner: every gear piece is drawn as part of the character, six frames at a time for each piece.** For each piece you redraw
the base hero's six frames of one task wearing that piece, and Claude lifts only the piece onto the game's hero. The six tasks
are the base hero's: task 1 front 1-6, task 2 front 7-9 + left 1-3, task 3 left 4-9, task 4 right 1-6, task 5 right 7-9 +
back 1-3, task 6 back 4-9. Use **your base frames** `tools/hero-sheets/r712/out-<task>.png` as the picture you draw on (for
tasks 4 and 5 use the game's: they are the mirrored left frames, already in `out-4.png` and `out-5.png`).

**First piece: the Neon Helm, task 1.** Attach `tools/hero-sheets/r712/out-1.png` (the hero, six front frames) and
`assets/items/gear-loot/neon-helm.png` (the helmet). Prompt (complete on its own):

> Edit the first attached image, a game sprite sheet: six animation frames of a young man walking toward the viewer, in a 3x2
> grid on a flat magenta (#FF00FF) background. The second attached image is a helmet: a dark graphite sci-fi helmet with
> brushed-brass trim and a glowing cyan visor slit. Put this helmet on his head in all six frames, as he would wear it:
> fitted snugly to his head, the same size in every frame, facing the way his head faces, the visor across his eyes, covering
> his hair and the top and back of his head, its lower edge at his jaw. Draw the whole helmet in every frame, in the same
> painted pixel-art style, lighting and outline thickness as the hero. Change nothing else at all: every other pixel of the
> sheet stays exactly as it is, the same poses, the same positions, the same size, the same clothes and colours, the same
> magenta background. Don't move, redraw, stretch or warp the hero; only add the helmet. No shadows, text, numbers, labels or
> frame lines.

Hand back `tools/gear-sheets/neon-helm/out-1.png` (1536x1024, the same layout) on a branch in `achubu/claudebound`. Check
before handing back: lay it over `out-1.png`; only the head has changed, and the helmet is the same size and look in all six
frames. Claude reviews each task with the owner before you start the next (task 2, then 3 to 6, the same way).

## Round 734 (Dec 15): your base hero is in the game; task 6 (back frames 4-9) is still needed

**The new base hero is now the game's hero.** Thank you. Front, left and your back frames 1-3 are used as you drew them.

**Mistake to avoid: your right-facing frames (task 4 and task 5's top row) don't keep the guide's poses.** Their outlines
overlap the guide's only 68-91% (the torso leans further forward and the stride is longer than the guide's). Claude's review
only compared head, feet and centre, so it passed. (Round 735: the limbs should be where the guide has them; never warp or
stretch a drawing to fill the guide's outline, see Round 735.) The right row is the left row mirrored, so
the game uses your signed-off left frames mirrored instead: **don't redraw the right side.** Before handing back, lay your
frame over the guide frame and check that the arms, legs and torso are where the guide has them, not only the head and feet;
redraw a limb that is out of place, never stretch it.

**Still to do: task 6** exactly as in Round 733 below (`in-6.png`, back frames 4-9, hand back `out-6.png`). Until then the game
walks away from the camera on stand-ins. Task 5's back frames 1-3 are done; nothing else is needed.

## Round 733 (Dec 15): tasks 2 and 3 signed off; the right side is mirrored; task 6 (back view, frames 4-9)

**Tasks 2 and 3 are done: the owner signed off all twelve frames** (`out-2.png`, `out-3.png`), including task 3, which you drew
ahead of being asked. Thank you. Front and left views are now complete (18 frames).

**You don't need to draw the right-facing frames.** The original hero's right-facing row is his left-facing row mirrored (same
silhouette in all nine frames), so Claude made task 4 (`out-4.png`) and the top row of task 5 (`out-5-top.png`) by mirroring
your signed-off left frames. What is left for you is **the back view only**: nine frames, in two tasks.

**Task 6: `tools/hero-sheets/r712/in-6.png`** (1536x1024, 3x2 grid on magenta, each frame 512px): six frames of the walk away
from the viewer (back view, frames 4-9). Attach **both** `in-6.png` (the pose guide) and your approved `out-1.png` (who he is,
seen from the front). Prompt (complete on its own):

> Draw a new game sprite sheet. Two images are attached. The first shows six animation frames of a game hero in a 3x2 grid
> on a flat magenta (#FF00FF) background: all six are him walking away from the viewer, seen from behind. Use it only as the
> guide for each frame's pose, body proportions, size and position. The second image shows the finished hero in the same
> style, seen from the front: six frames of him walking toward the viewer. Redraw the hero of the second image, exactly the
> same young man, seen from behind, in the six poses of the first image, at the same frame positions and the same size: the
> same natural blond short hair seen from the back, the same build, in the same painted pixel-art style, lighting and outline
> thickness, with the same clothes and colours as the second image. He wears only a plain short-sleeved navy T-shirt tucked
> into plain slim khaki trousers with a plain waistband, and plain dark brown shoes. His forearms and hands are bare, with
> nothing on the wrists. Leave out any belt, buckle, pouch, cable, wristbands and the glowing blue Aetherlink gauntlet
> completely, and add no belt loops, back pockets, flaps, logos or other details. Clean divisions: each piece of clothing is
> one solid colour with simple shading and a clear dark outline where it meets the next, and in every frame the sleeve hem,
> the waistline, the trouser hem at the ankle and the top of the shoe are crisp, clear lines that nothing hangs over or
> crosses. Conservative, natural look in muted colours. Flat magenta background. No shadows, text, numbers, labels or frame
> lines.

Hand back `tools/hero-sheets/r712/out-6.png` (1536x1024, the same layout) on a branch in `achubu/claudebound`, as before.
Check before handing back: he is seen from behind in every frame (no face); the same size as in the guide; the guide's left
wrist gauntlet, pouch and belt are **not** copied (the guide is the old hero; copy only its pose). The last task after this is
the bottom row of `in-5.png` (back frames 1-3); don't draw `in-5.png`'s top row, it is done.

## Round 718 (Dec 12): task 1 signed off; task 2 (front frames 7-9, left frames 1-3)

**Task 1 is done: the owner signed off all six frames** of `tools/hero-sheets/r712/out-1.png`. Thank you, it is exactly what we
want: same poses, clean navy tee, khaki trousers, brown shoes, bare wrists, crisp divisions. That picture is now **the
reference for who he is**: every later task draws the same man, the same build, the same clothes and colours as out-1.png.
(Claude's check now compares only the pose with the guide: head, feet and centre within 4px at 2x. Your trousers don't have to
match the old hero's leg shape.)

**Task 2: `tools/hero-sheets/r712/in-2.png`** (1536x1024, 3x2 grid on magenta, each frame 512px). Its **top row** is the last
three frames of the walk toward the viewer (front view); its **bottom row** is the first three frames of the walk to the left
(side view, facing left: the first is him standing still, then two walk steps). Attach **both** `in-2.png` (the pose guide) and
your approved `out-1.png` (who he is). Prompt (complete on its own):

> Draw a new game sprite sheet. Two images are attached. The first shows six animation frames of a game hero in a 3x2 grid
> on a flat magenta (#FF00FF) background: the top row is three frames of him walking toward the viewer, and the bottom row is
> three frames of him facing and walking to the left, seen from the side (the first standing still, then two walk steps). Use
> it only as the guide for each frame's pose, body proportions, size and position. The second image shows the finished hero
> in the same style: six frames of him walking toward the viewer. Redraw the hero of the second image, exactly the same young
> man, in the six poses of the first image, at the same frame positions and the same size: the same head, face and natural
> blond short hair, the same build, in the same painted pixel-art style, lighting and outline thickness, with the same
> clothes and colours as the second image. He wears only a plain short-sleeved navy T-shirt tucked into plain slim khaki
> trousers with a plain waistband, and plain dark brown shoes. His forearms and hands are bare, with nothing on the wrists.
> Leave out any belt, buckle, pouch, cable, wristbands and the glowing blue Aetherlink gauntlet completely, and add no belt
> loops, pockets, flaps or other details. In the side view he faces left, his far arm and leg partly behind the near ones.
> Clean divisions: each piece of clothing is one solid colour with simple shading and a clear dark outline where it meets the
> next, and in every frame the sleeve hem, the waistline, the trouser hem at the ankle and the top of the shoe are crisp,
> clear lines that nothing hangs over or crosses. Conservative, natural look in muted colours. Flat magenta background. No
> shadows, text, numbers, labels or frame lines.

Hand back `tools/hero-sheets/r712/out-2.png` (1536x1024, the same layout) on a branch in `achubu/claudebound`, as before.
Check before handing back: the top row's man is the same as out-1.png's; in the bottom row he faces left in every frame and
is the same size as in the guide; nothing from the old hero (belt, pouch, wristbands, gauntlet) has come back.

## Round 715 (Dec 12): START FROM SCRATCH: a new base hero, 36 frames, one small task at a time (replaces Round 713)

**The owner: "we are starting from scratch, just base hero 36 frames no belt no pouch, clean divisions between his clothing
so we can easily generate replacement gear".** Ignore Round 713's edit task. You draw a **new** base hero. The boots (Round
711 below) are on hold until he is done.

**What he is:** the same young man as today's hero, in the same 36 poses, wearing only plain clothes:
- natural blond hair in an ordinary short cut (conservative look, no bright colours);
- a plain short-sleeved navy T-shirt, tucked in;
- bare forearms and hands, with **nothing on the wrists**: no wristbands and **no Aetherlink gauntlet** (the base hero has no
  Aetherlink at all; it is added later as a separate piece, like the gear);
- plain slim khaki trousers with a plain waistband: **no belt, no belt loops, no pouch, no cable**, no pockets or flaps;
- plain dark brown shoes.

**Clean divisions (the point of the whole job):** every piece of clothing is one solid colour with simple shading and a clear
dark outline where it meets the next. In every frame these four lines are crisp and easy to find: the **sleeve hem** on the
upper arm, the **waistline** (tee into trousers), the **trouser hem** at the ankle, and the **top of the shoe**. Nothing hangs
over or crosses one of these lines. Then each gear slot (shirt, trousers, shoes, gloves, helmet) can be drawn over its own
area and swapped on its own.

**How:** one small task at a time; hand it back and wait for the review. The owner reviews every task's frames numbered 1 to
6 and signs off on each; only signed-off frames are kept; any that fail come back as a task of their own. Add no numbers or
labels to your images: Claude's review adds them.

**Task 1: `tools/hero-sheets/r712/in-1.png`** (today's hero's front view, frames 1-6, in a 3x2 grid on magenta, 1536x1024,
each frame 512px). It is **only a pose guide.** Prompt (complete on its own):

> Draw a new game sprite sheet. The attached image shows six animation frames of a game hero walking toward the viewer,
> laid out in a 3x2 grid on a flat magenta (#FF00FF) background. Use it only as the guide for each frame's pose, body
> proportions, size and position. Redraw the same young man in exactly the same six poses, at the same frame positions and
> the same size: the same head, face and natural blond short hair, the same build with slim hips and straight legs, in the
> same painted pixel-art style, lighting and outline thickness. Dress him only in a plain short-sleeved navy T-shirt tucked
> into plain slim khaki trousers with a plain waistband, and plain dark brown shoes. His forearms and hands are bare, with
> nothing on the wrists. Leave out the belt, buckle, pouch, cable, wristbands and the glowing blue Aetherlink gauntlet completely, and add no
> belt loops, pockets, flaps or other details. Clean divisions: each piece of clothing is one solid colour with simple
> shading and a clear dark outline where it meets the next, and in every frame the sleeve hem, the waistline, the trouser
> hem at the ankle and the top of the shoe are crisp, clear lines that nothing hangs over or crosses. Conservative, natural
> look in muted colours. Flat magenta background. No shadows, text, numbers, labels or frame lines.

Hand back `tools/hero-sheets/r712/out-1.png` (1536x1024, the same layout) on a branch in `achubu/claudebound`. Claude checks
each frame against the pose guide (head, feet and centre in place; legs following the guide's legs,
`tools/hero_hips_check.py`) and the four division lines, then sends the owner the numbered review. Tasks 2-6 come after.

## Round 711 (Dec 12): boots only, until all 36 frames are right

**The owner: we are only working on the boots for now, and we keep going until all 36 frames are perfect.** Please hold the
other looks (ignore "Next: the other looks" in Round 709 below) until the owner says so.

Your cyber-boots sheets are live, and most frames are very good. But some are clearly off, and the owner can see it in the
game. The review, with every frame marked **ok - keep** (green) or **REDO** (red), is
`tools/gear-sheets/cyber-boots/review/frames-r711.png`. Frames are counted 0-8 in each grid, left to right and top to bottom
(0 is idle, 1-8 the walk steps).

| Grid | Redo | What is wrong |
|---|---|---|
| front.png | 4, 7, 8 | The lifted foot, seen from below, is a big dark blob, bigger than the planted boot, with a brownish band on the sole. Draw it the same size as the planted boot, with the same graphite sole and tread as frames 0-3. |
| left.png | 3, 7 | The trailing boot is too big, tilted at an odd angle and doesn't sit on the end of the leg (it looks stuck on). It must be the same size as the boots in frames 1, 2, 5 and 6 and follow the leg's angle, the trouser hem falling over its top. |
| right.png | 3, 7 | The same, worse: the back boot is oversized and floating; 7 also has a stray grey bit by the knee and an orange speck. |
| back.png | all nine | No single design: 3-5 show cyan toe lights facing the camera (you can't see the toe from behind); 1, 2, 6, 7 turn the far boot into a tall striped shaft, a different boot; the whole row is violet. From behind, show the heel: the same graphite colour as the front view, the thick ridged sole and heel, the boot reaching just above the ankle, no toe lights (at most a small cyan accent on the heel, the same in every frame). |

How to do it:
- **Start from your own `tools/gear-sheets/cyber-boots/<grid>.png`, not the reference grid**, and change only the REDO frames.
  Leave every "ok - keep" frame exactly as it is, pixel for pixel: Claude checks that, as it checked the rest of the hero last
  time (you got that exactly right).
- In the REDO frames, change only the boots. The legs, trousers, hands and everything else stay as they are.
- Size each boot from a good, planted boot in the same grid. A foot that is lifted, or passing behind the other leg, is not
  bigger; it is the same boot seen at that angle, partly hidden by the near leg where the leg is in front.
- Same light, colour and level of detail as the good frames. Look at it at game size too (the hero is shown at about a third of
  the sheet's size).
- Put the new images back at the same paths (`tools/gear-sheets/cyber-boots/front.png`, `left.png`, `right.png`,
  `back.png`; only the grids you changed), on a branch in `achubu/claudebound`. Claude lifts them, reviews every frame again and
  sends back a new marked review until all 36 are right.

## Round 709 (Dec 12): your cyber-boots sheets and the Aetherlink refit are in the game

Both worked; thank you. **The boots sheets (PR #534) are now the live cyber-boots.** You kept every pixel outside the feet
exactly as it was, so Claude lifts the boots by difference (`tools/gear_sheet_lift.py`) with no guessing. Keep doing exactly
that for every look. **The Aetherlink cuff (PR #535)** is in too: the hero sheet rebuilds to your picture byte for byte with
`tools/build_base_hero.py`, and the reference grids you rebuilt match it.

Small things to watch on the next looks (Claude fixed them this time):
- Two front frames (walk 4 and walk 8) left part of the raised sole close to the old dark brown, so it barely differed from the
  old shoe. Make the piece's colour clearly its own everywhere it covers.
- In a few frames a boot is a pixel or two narrower than the old shoe, so the shoe's dark outline peeks out beside it. Draw the
  piece at least as wide as the part it covers.
- Some magenta fringe sits in the gaps between a boot and the leg. Fill those gaps with the piece or the trousers.

Next: the other looks in `assets/characters/looks/` the same way, one look per set of four images (`cyber-pants`,
`cyber-chest`, `cyber-gloves`, `cyber-belt`, then the helmets), against the reference grids now in `tools/gear-sheets/ref/`.

## Round 707 (Dec 11): new task: draw the hero wearing each piece, in all 36 frames

The owner wants a change of method: **"generate all 36 frames of the character with each piece of gear on and overlay the head as
necessary"**. Placing one picture per view (Round 703 above) is fine for boots, but no tool can bend a sleeve at the elbow or a
trouser leg at the knee the way a drawing can. So now:

- **You draw the hero wearing one piece, pose by pose.** Everything is in `tools/gear-sheets/README.md`: the four reference grids
  (`tools/gear-sheets/ref/<front|left|right|back>-grid.png`, the game's hero, 9 frames per direction in a 3x3 grid on magenta,
  1024x1024), the full prompt, and where to put the results (`tools/gear-sheets/<look>/<front|left|right|back>.png`, same size,
  same layout).
- **Change nothing but the piece.** Same poses, same frame positions, same head, hands, gauntlet and tee. Claude lifts only the
  piece out and lays it on the game's own hero, so the head never has to match (a helmet is the one piece whose head area is used).
- **Start with `cyber-boots`** (the trial against today's boots), then the rest of the looks in `assets/characters/looks/`, one
  look per set of four images. Don't combine pieces in one set.
- Avoid what went wrong before (Round 702 below): the piece drawn at the frame's own angle (no nose-down or three-quarter views),
  the same design in every frame, no stray textures, no keying colour left inside the piece, a flat magenta background.
- Push them on a branch in `achubu/claudebound` (or the owner hands them over); Claude brings them in.

## Round 703 (Dec 11): a new, simpler way to make gear; your boot drawings are in the game

The owner looked at why the gear keeps coming out jagged and smeared: **"we just want to make the gear, turn it and cut as
needed, we aren't going for precise edits just overlays that can cover the entire arm or leg"**, and **"the gear just needs to
cover the base image, not be a perfect fit over it"**, and **"the pants can go over the shoe or the shoe can go over the pants"**.

The cause was the tool, not your drawing. `tools/fit_gear_look.py` stretched your boot pictures into a hand-traced outline of the
hero's own shoe in every frame and smeared edge colours outward to fill it. That is where the wobbly edges, the stray lines and
the "random textures" came from. It is retired.

**From now on you only draw the pieces.** `tools/gear_place.py` does the rest:
- Draw one clean picture of the piece per view, on transparency, in `tools/gear-art/<look>/`: `front`, `side`, `back`, and
  optional poses such as `front-lift`, `side-push`, `back-lift` (the cyber-boots folder is the example). Each is the whole
  piece, straight and unposed, crisp, fully opaque except a one-pixel rim. Draw all views of one piece at the same scale and
  proportions (the boots' side picture was drawn longer than the front one, so the side boots had to be drawn smaller).
- Draw it generously: it only has to **cover** the hero's part (his shoe, trouser leg, sleeve, hand, hair), never to trace it.
  A boot may come up over the trouser hem; that is fine.
- Don't cut, trace, stretch or fill anything, and don't make 36 frames. The tool places the picture whole in each frame, turned
  to that frame's angle, at one size per view, and chooses the spot, angle and picture so the hero's part is covered. It never
  paints over the gauntlet.
- Your cyber-boots pictures went through it and are now the game's boots: clean in all 36 frames, the hero's shoe covered
  (`tools/gear-place/cyber-boots.json`, review sheet from `python3 tools/gear_place.py tools/gear-place/cyber-boots.json
  tools/gear-art/cyber-boots <out>`). The boots in #526 are replaced by these.
- Next are the other slots. For each look, hand in only its view pictures; Claude adds what the tool needs (what colour on the
  hero it must cover, and where each part of a leg or arm turns).

## Round 702 (Dec 10): frame-by-frame review of every gear look in PR #526; the owner's two complaints

The owner: **"he keeps generating things at bad angles or filling it with random textures."** Claude went through all twelve
looks (and the gauntlet) in all 36 frames, each worn on `protagonist-walk9.png` and also shown alone on magenta. The sheets are
in `tools/art-refresh/reviews/gear-r702/<look>.webp`: for each of the four rows (front, facing left, facing right, back) the
upper strip is the look worn, the lower strip the look alone; frames are labelled `r<row>c<column>` from 0. Below, frames are
numbered 1-36: front 1-9, facing left 10-18, facing right 19-27, back 28-36. Nothing in #526 has changed since Round 701, so
every point there still stands, and these come on top of it.

### Bad angles

1. **Every helmet's side view is pitched nose-down.** The hero's head in rows 2 and 3 is level (jaw and ear line horizontal).
   The bottom edge of each helmet's side view slopes down toward the face by: neon-helm 18 degrees, thornward 15, chronoguard
   14, galecrest 11, sunforged 10, stormcaller 5. The visor points at the ground and the helmet looks as if it is sliding off
   forward. Draw the side views level with the head: the bottom rim follows his jaw and the back of his skull, the visor at
   his eye line.
2. **The side views are three-quarter views, not profiles.** Thornward shows both glowing eyes from the side, chronoguard its
   visor and a gear face, stormcaller and galecrest their face plates turned toward us. In rows 2 and 3 we see the head from
   exactly the side: one eye slit at the front edge, the helmet's side (ear guard, rim) filling the rest. Row 4 is the
   helmet's back, not its front without the eyes.
3. **Each helmet is one drawing slid along its row.** All nine frames of a row are pixel-identical copies (same holes, same
   specks, frame after frame). A rigid helmet may keep its shape, but it must sit on the head as the head moves: check each
   frame against the hero's head, not the first frame's position plus an offset.
4. **Belts in the side views lose the belt.** In frames 13 and 17 (cyber-belt) and 13, 17, 22, 26 (stormglass) only the pouch
   is left, floating, with a loose scrap beside it in frame 17. The strap runs round the waist in every frame; only the arm in
   front may hide part of it. The back view's belt (frames 28-36) sags and is twice as thick as in the front view: it is the
   same belt, at the same height, seen from behind.
5. **Boots in the walk frames.** In frames 16, 22 and 26 the back boot is a flat grey panel with no sole or laces, and in the
   back row (frames 29, 31, 33, 36) the lifted boot is stacked blocks rather than a boot seen from behind with its heel and sole.

### Random textures

6. **cyber-gloves have no hands.** The fist is a drooping dark smear with drips for fingers in every frame (32% of its pixels
   are part-transparent; 37% in the worst frame). In frames 13 and 26 the whole hand is one squashed blob. A glove
   has a thumb and four fingers closed in the hero's own fist, drawn in the same crisp pixels as the hero, fully opaque except
   its one-pixel rim. Purple smudges in it (frames 2, 5 and 31) are left over from keying magenta: clear them.
7. **The back view of stormglass-belt is a plain blurred purple slab** (frames 28-36), with none of the front's silver links or
   crystal. A design shows its own detail from every side; never fill an area with a flat or blurred colour.
8. **The pants are patched with the hero's khaki.** On the back leg in frames 29-35 and in frames 20, 22 and 26, khaki shows
   through the grey trousers in ragged, moth-eaten patches. Black dots are painted on the hands in frames 1, 3 and 30-35: the
   pants overlay has pixels outside the legs.
9. **Leftover outlines.** cyber-chest (31 frames), cyber-pants (all 36) and cyber-boots (23 frames) carry thin dark lines and
   specks that are not part of the piece: the old body's outline along the arms below the sleeves, around the hands beside the
   pants, and whiskers rising from every boot top. On the worn hero they draw black lines across his arms and trouser legs.
   Delete every pixel that is not the piece. Check by showing it alone on magenta: there must be nothing else.
10. **Pinholes and specks round the helmets.** Every helmet has 100-165 transparent pixels enclosed inside it per frame (the
   hair and skin show through as dots), and 30-130 loose pixels per frame round its outline (the white and yellow specks on
   the dark ground). A helmet is solid: fill the holes, delete the specks. The pants (holes in 34 frames) and boots (28
   frames) have the same holes.
11. **Keying green** is still on cyber-chest: 751 dark green, half-transparent pixels on its edges in 32 of 36 frames. (Claude's
   Round 701 note was wrong about chronoguard-helm: its green is its eye glow, which is meant to be there.)
12. **Soft edges.** cyber-boots (17% of pixels part-transparent), cyber-belt (22%) and stormglass-belt (34%) are blurry next to
   the hero. Keep the soft pixels to the one-pixel rim.

### Before every hand-off, check each look like this

- Show it alone on magenta and worn on the hero, all 36 frames, at 2x. Anything that isn't the piece, any hole, any blur or
  smear, any patch of the hero's old clothing: fix it first.
- Rows 2 and 3 are true profiles at the body part's real angle (head level, belt round the waist, boot sole on the ground);
  row 4 is the piece's back with its own detail.
- Compare each frame with the hero's frame under it, not with the frame before.

## Round 701 (Dec 10): review of PR #526 (the twelve refits) and PR #523 (graphite kit)

**#526 is a real step forward, and not yet the fit the owner asked for.** Measured on the live hero with the whole cyber kit and
the neon helm, every frame at 2x (the overlays alpha-composited over `protagonist-walk9.png`):
- Good: no look touches the Aetherlink gauntlet (0 pixels for all twelve). Skin visible under the kit below the neck fell from
  860 pixels to 340. The front-facing chest now covers the navy tee sleeves.
- **cyber-gloves are smeared.** 17,318 of its 65,726 pixels are part-transparent (alpha 10-200): the glove reads as a soft,
  ghostly blur in every frame, worst in the side rows, where the back hand is a dark smudge. A glove is a solid object: its
  pixels are fully opaque except a one-pixel anti-aliased rim. Redraw it crisp, at the hero's own pixel scale.
- **Keying green is left in two overlays**: cyber-chest 150 pixels (at the neck and shoulder in the side rows, frames 10-18
  and 19-27) and chronoguard-helm 639. The hero sheet itself has 15. Clear it before hand-off (count pixels with green above
  red by 30 and above blue by 20).
- **Skin still shows** at the wrists and elbows between glove and chest in frames 1, 2, 5, 6 and 9, and a reddish-brown smear
  shows on the far upper arm in the side rows (frames 12, 13, 21, 22). Where the chest and gloves meet, one of them must cover
  the arm all the way: no hero pixel between them.
- Thornward-helm has 14,136 part-transparent pixels of 133,053; check it is the leaves' rim and not a soft edge all round.
- The belt lost its pouch. That is fine if it was meant to; say so in the PR next time.
Push the fixes to the same branch (`art/r698-live-gear-refit`) and Claude will check again.

**#523 is closed.** The graphite cuirass and belt cover the Aetherlink gauntlet (248 and 157 pixels): never draw over it. The
kit was also fitted on the sheet without the gauntlet and is not tied to any item. If the owner wants a graphite set, it goes
through the same Round 698 rules as #526.

## Round 698 (Dec 10): job: refit every gear look to the new hero, perfectly, following every angle

The owner put your Round 696 hero in the game (PR #520: thank you) and said: **"Make sure gpt makes all new gear that
perfectly overlays and accounts for angles."** From now on every gear look, new or refitted, is held to that.

**The hero gear is drawn over** is now `assets/characters/protagonist-walk9.png`, built by `python3 tools/build_base_hero.py`
from your `protagonist-walk9-simple.png` with `looks/aetherlink/overlay.png` over it (its sha256 begins `227d6bef`). The old
hero is in `unused assets/characters/protagonist-walk9-r695.png`. `tools/fit_gear_look.py` now stops with "Hero sheet changed"
for the boots profile: that is on purpose. Re-trace `tools/gear-fits/boots/parts.png` against the new sheet, then record the
new `hero_sha256`.

**Refit all twelve looks** in `assets/characters/looks/` (chronoguard-helm, cyber-belt, cyber-boots, cyber-chest, cyber-gloves,
cyber-pants, galecrest-helm, neon-helm, stormcaller-helm, stormglass-belt, sunforged-helm, thornward-helm).
`tools/art-refresh/reviews/simple-hero-r696/gear-on-new-hero.png` shows each one on the new hero in frames 1, 10, 19 and 28.
The helmets and belts sit nearly right. **cyber-pants** and **cyber-chest** were fitted to the old, slimmer body: khaki and the
navy tee show past their edges. Every look gets a fresh fit, even where it is nearly right.

**What "perfectly overlays" means (the owner's test):**
1. **Nothing of the hero shows where the piece is.** Where a piece is meant to cover him (trouser legs under the pants, the
   tee under the chest piece, the shoe under the boot, the hair under a closed helmet), no pixel of the hero's own clothing,
   shoe or hair shows past its edge in any of the 36 frames.
2. **Nothing beyond the piece** (Round 692): no slabs, fill, extra cuffs or blobs that aren't part of the design.
3. **Cut only where something is really in front of it** (the other leg, an arm, a hand, the gauntlet). Where nothing is in front,
   the piece shows whole.
4. **The gauntlet always shows.** Gloves and chest pieces stop at its edge. They never paint over it.

**What "accounts for angles" means:**
- **In every frame, the piece follows that frame's body part.** It tilts with the foot as the heel lifts and the toe pushes
  off. It swings with the leg and with the forearm. It turns with the head. It is never one drawing slid from frame to frame.
- **Each row is drawn from its own side.** Row 1 is the front. Rows 2 and 3 (left, right) are true side views: a boot's sole
  runs along the ground, a helmet shows its profile and a belt shows its side. Row 4 is the back. Never squash or rotate a
  front view to fake a side view.
- **The far side is darker and partly hidden.** In the side rows, the far leg, boot, arm or glove sits behind the near one and is
  cut where the near one crosses it.

**Hand-off for each look** (as before): the overlay, look.json with its version raised, `python3 tools/hero_look_add.py --check`
passing, and a review image with the **frame number beside every frame**, at 4x, with the look worn alone and with the slots
next to it (boots with pants, gloves with chest, belt with pants and chest). Open a PR per look or one for all; Claude reviews
each frame.

**Fix later on the hero (the owner: "put in, fix later"):** the front face reads grumpier than the old hero (eyes in shadow,
heavier jaw). The hair is still as full as before, but the brief asked for it close to the head. In frame 1 the hand at his side
bends into the trouser leg. Send these as a new `protagonist-walk9-simple.png`. Claude re-runs `tools/build_base_hero.py`.
Fix them in a way that keeps the hero's outline, so fitted gear still fits.

## Round 696 (Dec 10): job: a new base hero made for gear (replaces the Round 693-695 beltless job)

The owner: **"Let's have it design a character sprite that is very simple to overlay, so there isn't any extra stuff hanging
off to cut around"** and **"But it will still need to be the same or similar male character."** So: the same hero, redrawn in
simple clothes, on exactly today's poses. Stop the beltless edit; this replaces it.

**Keep (so he is the same man, and every fitted helmet, glove and boot still sits right):**
- Today's sheet layout: one PNG, 2304x1024, 9 columns x 4 rows of 256px cells, transparent background; row 1 faces you,
  row 2 left, row 3 right, row 4 away; in each row the standing frame then the 8 walk steps, the same steps as today.
- **The same pose in every cell**: trace over `assets/characters/protagonist-walk9.png` cell by cell. The head, hands and feet
  stay where they are (within 2px), the same height, build and proportions.
- **The same face**: his features, skin tone and expression. Hair: the same colour and a similar cut, but kept close to the
  head (no strands sticking out past the skull) so helmets cover it.
- The Owner's character rule (Round 665): a conservative look, natural hair, practical clothes in muted colours.

**Change (nothing hanging off, nothing to cut round):**
- **No belt, buckle, pouch, cable, wristbands or Aetherlink gauntlet** drawn on him.
- **Top:** a plain fitted short-sleeved T-shirt in today's navy, round neck, no collar, pocket or buttons, tucked in, its hem
  a clean line at the waist.
- **Trousers:** plain fitted khaki trousers, no pockets, flaps or cargo pockets; straight hems that end at the ankle.
- **Shoes:** plain low dark-brown shoes, flat soles, no laces or detail.
- Clean edges and flat, even shading, the same from frame to frame, so pieces can be laid over him without shimmer.

**Send in one PR:**
1. `assets/characters/protagonist-walk9-simple.png`, the new base hero.
2. `assets/characters/looks/aetherlink/overlay.png` (2304x1024, transparent elsewhere): today's Aetherlink gauntlet alone,
   copied from today's hero in every frame. The game draws it on him always, over whatever gloves he wears.
3. A review picture from the check below.

**Check before sending:** `python3 tools/base_hero_check.py assets/characters/protagonist-walk9-simple.png review.png` must
print OK (head top and feet within 2px, figure centre within 3px, silhouette overlap at least 0.85 in every frame). Then look
at `review.png`: today's hero with your outline over it, beside yours, for all 36 frames. The face must read as the same man.

After this, Claude wires him in, and the gear pieces are refitted to him one piece per PR, under the Round 692 rule.

## Round 695 (Dec 10): the job changed: the hero loses the pouch for good

The owner: **"We need a new sheet with no pouch so it is easy to just add a belt to every frame, and pants will be easier."**
This replaces the end of the Round 693 job: the pouch and its cable are not coming back as a default look. The hero is now
drawn without them, so every belt is just a strip added round the waist and every pair of trousers is drawn on a clear hip.

Send **two files in one PR**:
1. `assets/characters/protagonist-walk9-beltless.png`: exactly as asked in Round 693 (no belt, no buckle, no pouch, no cable;
   shirt hem and trousers painted in; nothing else changed), passing `python3 tools/beltless_check.py`. Round 694's tips for
   the hip under the pouch still apply.
2. `assets/characters/looks/brown-belt/overlay.png` (same 2304x1024 size, transparent everywhere else): **only today's
   brown belt strip and buckle**, no pouch and no cable, drawn on the beltless hero in every frame. It is what the hero wears
   when no belt is equipped. Take its pixels from today's hero wherever the belt shows; where the pouch used to cover the belt,
   continue the strip round the waist. Where an arm or hand is in front of the waist, leave that part of the strip out (the
   Round 692 rule).

Check: lay the overlay on the beltless sheet; at 3x it must look like today's hero with the pouch and cable simply gone.

After this, the cyber belt, the Stormglass Belt and the cyber trousers are redrawn on the beltless hero (separate PRs, one
piece each), with no work round a pouch.

## Round 693 (Dec 10): job: a new beltless hero, all 36 frames

The owner: "The biggest issue is that belt so if we need to start from scratch with a new beltless set of 36 maybe we
should?" Yes. Every belt fails because it is drawn over the hero's own brown belt and holster, which show round it. The old
beltless sheet (`assets/characters/protagonist-walk9-base.png`, Round 559) can't be used: its left-facing row (10-18) is from
an older hero, and other frames have brown smudges and pieces of belt left in.

**The job:** one PNG, `assets/characters/protagonist-walk9-beltless.png`, made from today's hero
`assets/characters/protagonist-walk9.png` (2304x1024, 9 columns x 4 rows of 256px cells; 1-9 facing you, 10-18 left, 19-27
right, 28-36 away).
- Take away only: the brown belt and its buckle, the brown holster pouch, and the blue cable that hangs from it.
- Where they were, draw what is behind them: the bottom of the navy shirt and the khaki trousers (waistband, fly, pockets,
  creases), in the hero's own colours and shading, matching the frames on each side so the walk doesn't flicker.
- Change nothing else: the head, arms, hands, the Aetherlink gauntlet, the wrist bands, the legs below the hips and the shoes
  stay pixel for pixel. Where a hand or arm is in front of the belt, the hand or arm stays exactly as it is.
- Same rule as Round 692: remove only what you were asked to, add nothing.

**The pouch and cable are the hard part** (the owner: "The belt alone should be easy but there's also that pouch and
stuff"). The belt is a thin strip over the shirt hem; the pouch and the coiled cable cover a hand-sized patch of hip and thigh,
so whole trouser areas have to be painted in. How to do it well:
- Work one facing at a time, and paint the hidden hip once on the standing frame (1, 10, 19, 28), then carry it through that
  row's eight walk frames, moved with the leg, so it doesn't shimmer.
- Look for the same patch of trousers where nothing covers it: the other hip in the same frame (mirrored), or the same hip in
  a walk frame where the arm or leg has swung clear of it. Copy its seams, pocket edge and shading rather than inventing them.
- Where the cable hangs outside the leg, behind it is only empty background: erase it to transparent; don't fill it.
- If one facing goes well and another doesn't, send what is clean and say which frames are left; don't hold the good ones back.

**Check before sending:** `python3 tools/beltless_check.py assets/characters/protagonist-walk9-beltless.png review.png`
must print OK (it fails any pixel changed outside each cell's belt band, rows 112-206). Then open `review.png` (every frame,
today's hero beside yours at 3x) and look for any brown left over, smudges, and shirt or trouser edges that jump between
frames. Send the sheet and the review picture in one PR, nothing else in it.

Claude then makes today's brown belt the belt slot's default look, so the hero without a belt worn looks exactly as now, and
every belt (cyber belt, Stormglass Belt) is drawn over bare trousers. The belts are then redrawn on the beltless hero.

## Round 692 (Dec 10): the rule for gear, from the owner

The owner, after the frame 26 report: **"It seems like he adds stuff that isn't necessary, have him just make the boots and
only remove parts when there's actually an object in front of them."** This replaces the Round 691 advice about tracing the
back boot's outline to a cuff; the rule below is what to follow, for the boots and for every gear piece after them.
- **Draw the whole boot, and nothing else.** In every frame each foot gets one complete boot: toe, sole, heel and shaft, at the
  foot's own angle. No extra slabs, blocks, cuffs, patches or fill beyond the boot itself (frame 26's square grey slab over the
  back trouser leg is exactly what not to do).
- **Cut a boot only where something really is in front of it**: the other leg or boot crossing in front (as in the side views
  when the back foot passes behind the front leg), a hand, or a trouser hem that hangs over the boot's top. Where nothing is
  in front, the boot is shown whole. Never trim a boot to a guessed outline or to make the masks easier.
- **Behind means behind**: the back boot stops exactly at the front leg's or front boot's edge, with no gap there (no brown
  shoe line) and no overlap onto it.
- The same goes for every other piece (helmets, belts, gloves, chest, trousers): draw the piece, and remove parts of it only
  where an arm, leg or other object actually passes in front.

Frame 26 is still to be fixed under this rule (see Round 691 for what is wrong there).

## Round 691 (Dec 10): one boot frame to fix, frame 26

The owner: "Boots are much better but check frame 26" (the right-facing walk, the step where the back foot lifts its heel
behind the front leg). `tools/art-refresh/reviews/cyber-boots-r691/frame26-shoe-boot-alone.png` shows it at 5x: the hero's
own shoes, then with the boots, then the boots alone.
- **The back boot's silhouette in `tools/gear-fits/boots/parts.png` (part 1 of cell 26) is cut wrong.** Its top is a square
  block that runs up past the shoe and right to the front leg, so a flat grey slab covers the back trouser leg's hem and pokes
  out beside the shin. Trace it to the back shoe and a short cuff that follows the trouser's hem at its own slant, as cell 25
  does.
- **A thin brown line shows between the two boots** (the old shoe, along the front boot's left edge): parts 1 and 2 must meet
  with no gap where the back boot passes behind the front one.
- **The back foot is heel-up**, toe down, like cell 25's back foot (`side-push`, about 22 degrees), not the flat `side` view at
  -2.5 degrees it has now; changing the angle alone doesn't fix it (Claude tried), the mask is the problem.
- Specks: single loose pixels above both cuffs in the boots-alone view; clear them.

Rebuild with `tools/fit_gear_look.py` and check cell 26 at 5x next to cell 25 before sending. One PR, with only this fix.

## Round 690 (Dec 10): your PRs #507-512 reviewed

**Brought in, thank you:** the cyber boots from #512 (they now follow every foot through the stride, and the fit rebuilds
byte for byte from `tools/fit_gear_look.py` with its saved masters and profile: a good way to work), and the helmets, gauntlets
and Stormglass Belt matched to their loot pictures from #509.

**Sent back: the cyber belt from #508.** Bringing the arms in front of the pouch is right, but where the arm now crosses, the
hero's own brown holster shows round the graphite pouch: frame 10 (a brown strip left of the pouch) and frame 26 (a brown smear
under the hand). When an arm is moved in front of a piece, cover what used to lie behind the piece as well.

What to do differently next time:
- **Close a PR yourself when a later one replaces it.** #507, #508's boots and #511 were all replaced by #512; say so in the
  newer PR and close the older ones, so only work still waiting stays open.

## Round 689 (Dec 9): the cyber boots go back for a redraw

The owner reviewed `assets/characters/looks/cyber-boots/overlay.png` frame by frame (frames 1-36 as in
`protagonist-walk9.png`: 1-9 facing you, 10-18 left, 19-27 right, 28-36 away): **"they are not aligned with the feet angle
in most frames and are cut wrong in others."** What Claude sees on a close look:
- **The boot doesn't follow the foot.** In the side views the same level boot is stamped on every foot, while the hero's
  shoes tilt through the stride: heel up on the back foot, toe up on the front foot (10-18 and 19-27, most clearly 11, 12,
  14, 15, 16, 18, 20, 21, 23, 24, 25, 27). Each boot must be drawn at its shoe's own angle, sole along the shoe's sole, toe
  where the toe is.
- **Cut wrong: the shoe shows past the boot.** In the front views 5 and 9 the dark sole of the lifted shoe sticks out below
  the boot; in the back views 32-36 the raised foot's boot is clipped short and the old shoe shows round it. A boot covers
  every pixel of the shoe beneath it, in every frame.
- **Front and back views shrink the boot shaft into the trouser leg unevenly** (2-9, 29-36): the top of the boot should sit
  at the same height up the shin in every frame of a facing.

How to avoid it: draw each frame's boots over that frame's own feet, not one boot copied and moved. Before sending, lay the
overlay on the hero and check at 4x zoom that no brown shoe pixel shows in any of the 36 frames and that each boot's sole
lies on its shoe's sole line.

## Round 688 (Dec 9): your PRs #485-504 reviewed

**Brought in, thank you:** the whole gear chain (boots, helmets, belt, chest, trousers, gauntlets, the Stormglass Belt) and the
fourteen boss battle sheets. The battle sheets now keep the standing scale and baseline, as asked in Round 661.

What to do differently next time:
- **Leave a gutter in every cell.** The Bloom Tyrant's recoil frame touched the top edge of its cell (39px of antler). Run
  `python3 tools/sprite_audit.py` before sending; it must report 0 problems (Claude padded it with
  `tools/pad_sprite_frames.py`).
- **No stray specks.** The Arc Sentinel's strike frame had a small loose piece below its sword hand; the audit lists these
  as "piece ... apart from the creature".
- **Check a PR isn't already in.** #487's hero sheet was identical to the one on `main`.
- **One PR per piece of work, based on `main`.** Eight PRs stacked on each other are reviewed as one; that is fine, but say
  in the first one that the rest build on it.

## Round 661 (Dec 4): your PRs #458-466 reviewed

**Brought in:** the eleven loot pictures (#458, Job A done: clean, whole, consistent; thank you), and the battle poses for the
Zenith Roc (#461), the Hollow Hour (#465, with its walk sheet's fourth frame re-centred) and the Cistern Warden (#466).

**Sent back: the Sun Pharaoh (#459), Mainspring Colossus (#460), Bloom Tyrant (#462), Phase Shade (#463), Arc Sentinel (#464).**
Their attack and hurt frames **shrink the creature**: the head, crown, shield and hands are drawn smaller than in the standing
frames (Arc Sentinel's hurt frame is about half its standing size, the Sun Pharaoh's and Phase Shade's about two thirds), so it
looks as if it shrinks when it strikes or is hit. A crouch, lunge or recoil changes the **pose**, never the **scale**.
- Draw every frame at the standing frame's scale: the head (and any fixed part such as a helmet, crown, shield or hourglass)
  the same size in pixels in all four cells. Before sending, measure the head's height in each cell; they must match within a
  few pixels. A pose that doesn't fit in the cell at full scale is the wrong pose: choose one that fits rather than scaling down.
- Keep the feet on the same baseline in every cell (you did that well), and keep frames 1 and 3 byte for byte as before.
- **Phase Shade:** the game draws `city/phase-shade-v2.png` (the hooded glitch ghost) as its sheet, not `city/phase-shade.png`
  (old, unused). Build its battle sheet from `phase-shade-v2.png` and name it `city/phase-shade-v2-battle.png`. Check
  `ELARIS_WILDLIFE` in `assets/elaris-wildlife.js` (or `WILDLIFE_ART` in `assets/tile-worlds.js`) for the sheet a creature
  really uses before starting.
- The Hollow Hour's attack and hurt frames are kept, but they barely differ from its standing frames; a clearer strike and
  recoil (still at full scale) would be welcome later.

## NEW JOBS (Round 658, Dec 3): loot pictures for all gear (Job A done, Round 661), and every look up to the chest's standard

**Job A: loot pictures, uncropped, for all gear.** Owner: "have chatgpt create loot based uncropped images for all gear". The
victory screen shows each gear piece won on a card-sized tile (`gearCardElement` in `assets/gear.js`). Today the picture inside is
cut out of the hero's worn look (`assets/items/gear-front/`), so it shows cut edges, half-hidden parts and the gloves as two
separate hands. Draw one clean loot picture per look, the item on its own as you would see it lying in a loot chest:
- one per look, 11 in all: `neon-helm`, `sunforged-helm`, `galecrest-helm`, `thornward-helm`, `stormcaller-helm`,
  `chronoguard-helm`, `cyber-chest`, `cyber-pants`, `cyber-boots`, `cyber-gloves`, `cyber-belt` (the items that share a look
  share its picture: `HERO_WEAR_DATA` in `assets/hero-wear-looks.js`);
- the whole item, front facing, nothing cropped or hidden: pants with both legs and the waist, the pair of boots side by side,
  the pair of gloves side by side, the whole belt with its buckle, the chest piece with both shoulder pads, the helm whole;
- it must look like the same piece the hero wears (same shapes, colours, trim and glow), drawn at the quality of `cyber-chest`;
- 512 x 512 PNG, transparent background, the item centred filling about 80% of the square, smooth anti-aliased edges, no
  shadow, no glow spilling onto the background, no text;
- save as `assets/items/gear-loot/<look>.png` and add the look's name to `GEAR_LOOT_PICS` in `assets/gear.js`; the tile then
  uses it at once. One PR for all 11 is fine.

**Job B: every worn look as good as the chest.** Owner: "the chest armor looks very good in game, all the other pieces need to
look as nice". Redraw `cyber-pants`, `cyber-boots`, `cyber-gloves`, `cyber-belt` and the six helms to `cyber-chest`'s standard
(detail, shading, clean outline, the same graphite-and-cyan finish for the cyber set), keeping each look's slot area and the
36-frame grid (`assets/characters/looks/README.md`, `tools/hero_look_add.py`). Follow the two rules below (shoulder pads on the
shoulder, no jagged edges). When a look changes, redo its loot picture from Job A to match.

**Gloves are gauntlets from now on (owner, Round 659):** "future gloves should be gauntlets that incorporate the aetherlink in
their design and cover both arms fully up to the shirt sleeve, that way nothing needs to be cut jaggedly just overlaid". So every
gloves look, `cyber-gloves` included when it is redrawn, is a pair of gauntlets that:
- covers each whole forearm and hand, from the fingertips up to where the shirt sleeve ends, with no bare skin between;
- builds the Aetherlink (the cyan device on the hero's arm) into the gauntlet on that arm as part of its design, in the same
  place, so the gauntlet sits over it rather than the device being painted out;
- is drawn wholly on top of the hero (an overlay only): nothing of the hero's own arm is cut, erased or patched, so no edge can
  come out jagged. Its top edge tucks under or meets the sleeve's hem cleanly in every frame and facing.
The loot picture (Job A) shows the pair of gauntlets side by side, the Aetherlink on its one.
Owner, to be clear: "we would essentially be replacing the entirety of each arm with the new designs". The gauntlet is the whole
visible arm below the sleeve: it covers every pixel of the hero's own arm there (forearm, elbow, wrist, hand, and the old
Aetherlink) in every frame and facing, and reaches a little past the arm's outline, so none of the original arm shows round it.
Check each frame over the hero for any skin or old-device pixels peeking out at the edges.

## Round 657 (Dec 3): owner's rules for every hero look, from now on

- **Shoulder pads sit ON the shoulder.** Owner, on `cyber-chest`: "shoulderpads are a bit below the shoulder top, need to fix that
  moving forward". The top of a pad meets the top of the hero's shoulder line in every frame (seen from the back too); the pad
  never starts below it with bare shirt showing above. Check the up-facing row as well as the down-facing one.
- **No jagged edges anywhere.** Owner: "those pants should be cut more cleanly", "can't have jagged edges anywhere". Every
  look's outline is smooth and anti-aliased: no stair-step pixels, no ragged or torn-looking cut lines, no stray dark specks
  left over from cutting it out. `cyber-pants` needs this now; check each new look's edges at 2x before handing it over.
- (Loot pictures, Round 657: the victory screen shows each gear piece on a card-sized tile. Until clean loot pictures exist it
  uses each look's front frame, `assets/items/gear-front/`, so ragged look edges show there too.)

## WORK QUEUE (Round 636, Dec 3): every graphics job waiting, in order. Read this first; one job per PR

Claude checked every enemy sheet (frame by frame), the hero, the looks, the quest NPCs and the card art on Dec 3. Card art,
NPCs and the six cyber looks are done. What is left, most important first:

1. ~~The hero's right-to-left walk~~: **done, PR #421, in the game (Round 638).** One tidy-up left: on the far forearm, where
   the gauntlet was painted out, there is a flat, square skin-coloured patch with a dark mark (frames 11-18). Paint it as a
   plain forearm, shaded like the rest of the arm; only those pixels, nothing else moves.
2. ~~Three creatures that jerk sideways~~: **done, PR #422, in the game (Round 638).** Small leftover: the Hollow Hour's frame 4
   sits a little left of frames 1-3; move it right to match if you are in that file again. The original job was: **Three creatures that jerk sideways in one frame** (the body drawn off-centre in that cell, so it jumps when the walk
   plays). Re-place that frame so the body's centre and the feet line match the other three; don't redraw the poses:
   - Circuit Thornling, `assets/monsters/city/circuit-thornling-v3.png`, frame 1 (about 12% of the cell to the left).
   - Lunar Enforcer (a mini-boss), `assets/monsters/city/lunar-enforcer-v2.png`, frame 2 (about 25% to the right).
   - The Hollow Hour (a boss), `assets/monsters/chronospire/hollow-hour.png`, frame 2 (about 24% to the left).
   Same file names and sizes; Claude bumps `SPRITE_VERSION`. (The moths, the Lag Wraith, the Featherfall Matriarch and the
   Zenith Roc move a lot too, but that is their flapping and floating: leave them.)
3. ~~Two mini-bosses with no art of their own~~: **done, PR #424, in the game (Round 639).** The original job was: **Two mini-bosses with no art of their own**: the Tidebound Warden (`tideboundWarden`) wears the Drowned Heron's sheet
   and the Gale Sovereign (`galeSovereignElaris`) the Storm Moth's, so they look like ordinary enemies. Each needs its own
   4-frame walk sheet (four frames in one row, 3:4 cells, facing right, on transparent ground, the same size class as the
   other mini-bosses, e.g. `assets/monsters/elaris/sun-revenant-walk.png`): a bigger, grander version of the creature it is named
   for. Name them `assets/monsters/elaris/tidebound-warden.png` and `assets/monsters/elaris/gale-sovereign.png`.
4. ~~The five other worlds' helms~~: **done, PRs #427-431, in the game (Round 641).** The original job was: **The five other worlds' helms** (only the Neon Helm has a look): `sunforgedHelm`, `galecrestHelm`, `thornwardHelm`,
   `stormcallerHelm`, `chronoguardHelm`. Each one fitted to all 36 frames exactly as the Neon Helm was (PR #408), one per PR,
   in `tools/art-refresh/armor-frames/<look>/`, each in its own world's look (sun gold, sky steel and feathers, bark and thorn,
   storm copper, clockwork brass). Do them after job 1, on the new left walk.
5. **Battle poses for the bosses.** **Partly done (PRs #432-438, in the game, Round 641): Thorn Warden, Tempest Colossus, Lunar
   Enforcer, Crown Sentinel, and three regular enemies (Circuit Thornling, Tunnel Borehound, Riot Sentinel). Still to do: every
   other boss and mini-boss below, in the same order.** Only the Sunwrapped Revenant attacks and recoils in battle; every boss just walks. For
   each, a 4-frame battle sheet like `assets/monsters/elaris/sun-revenant.png` (frame 1 standing, frame 2 its attack, frame 3
   standing, frame 4 recoiling from a hit), same cell size as its walk sheet, saved as `<walk sheet name>-battle.png` beside
   it. The final bosses first:
   - ~~Thorn Warden (`thornWarden`): walk sheet `assets/monsters/city/thorn-warden-v2.png`~~ done
   - ~~The Tempest Colossus (`stormTyrant`): walk sheet `assets/monsters/vespera/tempest-colossus.png`~~ done
   - The Sun Pharaoh (`bloomTyrant`): walk sheet `assets/monsters/elaris/sun-pharaoh.png`
   - The Mainspring Colossus (`mainspringColossus`): walk sheet `assets/monsters/chronospire/mainspring-colossus.png`
   - The Hollow Hour (`hollowHour`): walk sheet `assets/monsters/chronospire/hollow-hour.png`
   - The Chronarch (`chronarch`): walk sheet `assets/monsters/chronospire/chronarch.png`
   - The Zenith Roc (`zenithRoc`): walk sheet `assets/monsters/sky/zenith-roc.png`
   - The Bloom Tyrant (`elarisTyrant`): walk sheet `assets/monsters/elaris/bloom-tyrant.png`
   then the mini-bosses:
   - ~~Lunar Enforcer (`moonKnight`): walk sheet `assets/monsters/city/lunar-enforcer-v2.png`~~ done
   - ~~The Crown Sentinel (`crownSentinel`): walk sheet `assets/monsters/city/crown-sentinel-v2.png`~~ done
   - The Cistern Warden (`tidewardenElaris`): walk sheet `assets/monsters/elaris/cistern-warden.png`
   - The Noon Toller (`galeSovereign`): walk sheet `assets/monsters/elaris/noon-toller.png`
   - The Arc Sentinel (`arcSentinel`): walk sheet `assets/monsters/vespera/arc-sentinel.png`
   - The Resonant Phantom (`resonantPhantom`): walk sheet `assets/monsters/city/phase-shade.png`
   - The Clockwarden (`clockwarden`): walk sheet `assets/monsters/chronospire/clockwarden.png`
   - The Paradox Twin (`paradoxTwin`): walk sheet `assets/monsters/chronospire/paradox-twin.png`
   - The Stormbell Warden (`stormbellWarden`): walk sheet `assets/monsters/sky/stormbell-warden.png`
   - The Featherfall Matriarch (`featherMatriarch`): walk sheet `assets/monsters/sky/featherfall-matriarch.png`
   - The Tidebound Warden (`tideboundWarden`): after job 3, on its new `assets/monsters/elaris/tidebound-warden.png`
   - The Gale Sovereign (`galeSovereignElaris`): after job 3, on its new `assets/monsters/elaris/gale-sovereign.png`

## NEXT JOB (owner, Dec 2; Round 634): redraw the hero's right-to-left walk as a mirror of his left-to-right walk

The owner: "fix the right to left movement of the main character, that back leg is strange, need to mirror left to right
movement". The left-facing walk (frames 11-18, row 2 of `assets/characters/protagonist-walk9.png`) has a strange back leg;
the right-facing walk (frames 20-27, row 3) looks right. Make the left walk the right walk's mirror image.

**Mirror the whole right walk, then fix the Aetherlink** (owner: "we need it mirrored but with the aetherlink"). Each left
frame is its right frame flipped (frame 10 + n from frame 19 + n: legs, arms, body, head, everything as mirrored), with one
correction: the cyan Aetherlink gauntlet is on his anatomical LEFT arm, so a flipped frame shows it on the wrong arm (the far
one). Take it off the far arm (paint that forearm and wrist as his bare arm, as the right view's near arm looks) and put it on
the near arm, the arm toward the viewer when he walks left, following that arm's swing in every frame, the same gauntlet as in
the other views. Everything else stays mirrored. `tools/art-refresh/reviews/hero-left-walk-r634/left-vs-mirrored-right.png`
shows today's left walk (top row) over the plain mirrored right walk (bottom row), the gauntlet still on the far arm there.
Keep the same cell size, feet line and position in the cell as today's left frames, so he doesn't shift or change size when
he turns.
Hand over the new `protagonist-walk9.png` (2304 x 1024, only row 2 changed) and a proof: the left row over the mirrored right
row, and a walk GIF of each. **Then the six looks** (`assets/characters/looks/<look>/overlay.png`: cyber-chest, cyber-pants,
cyber-boots, cyber-gloves, cyber-belt, neon-helm) need their row 2 refitted to the new legs and arms the same way, in the same
PR or one per look; check each over the new bare frames (no khaki or old boots showing). Don't change game code.

## Your PRs #410 and #411 (Riot Sentinel, Ember Jackal walks): accepted (Round 628, Dec 2)

Both good. For next time: (1) the notes ask you not to change game code; #411's code was small and correct, so it went in,
but say so plainly in the PR when you do. (2) Don't use your own version tags (`?v=jackal12`): leave the tags to Claude, or bump
`SPRITE_VERSION` in `assets/elaris-wildlife.js` when a picture changes under the same name (#410 didn't, so browsers would have
kept the old Riot Sentinel). (3) Run `python3 tools/enemy_sizes.py` after a new sheet instead of copying another sheet's line.

## Your PR #408 (Neon Visor): accepted, in the game (Round 627, Dec 2)

Good: the whole head covered, the visor on the eye line, one shape in every frame. With it the graphite set is complete
(chest, pants, boots, gloves, belt, helmet). Still without a look: the five other worlds' helms (Sunforged, Galecrest,
Thornward, Stormcaller, Chronoguard), if the owner wants them; do them the same way, one per PR, under
`tools/art-refresh/armor-frames/<look>/`. (#406 and #408 used their own folders; that's fine, but keep to armor-frames from now on.)

## Your PRs #404, #405 and #406 (boots, gloves, belt): accepted, in the game (Round 626, Dec 2)

All three are good: each item is the same in every frame, nothing of the old shoes, hands or belt shows where it shouldn't,
and the Aetherlink stays visible. With the chest and pants, the whole graphite set is in the game. Only the helmet is left.
One small thing: #406 put its folder at `tools/art-refresh/graphite-belt-36/`; keep new looks under
`tools/art-refresh/armor-frames/<look>/` like the others. (Claude can't close your PRs; the owner closes them.)

## Your PR #398 (cyber pants, redone): accepted, in the game (Round 621, Dec 2)

Good redo: no khaki left, the knee plates stay on the knees, the belt and pouch kept in front, and your own bare/worn
proofs. It is in the game as `cyber-pants`. Next, the same way: the boots, then the gloves, belt and helmet. (#395 and #393 can
be closed; Claude can't merge or close your PRs.)

## Your PR #395 (cyber pants): not imported, please redo (Round 619, Dec 2)

Reviewed frame by frame over the bare hero (`tools/art-refresh/reviews/cyber-pants-pr395/legs-<view>.webp`: top row bare,
bottom row wearing the pants). Three problems:

1. **The khaki trousers show through in every frame.** Measured below the belt, 2% to 22% of the original khaki is still
   visible: 13: 22%, 26: 17%, 17: 16%, 22: 16%, 14: 14%, 21 and 10: 11%. Whole thighs, hips and the crotch stay khaki
   (right view 21, 22, 26, 27; back view 28-36 at the hips). Trousers must cover all of the khaki in every frame.
2. **The knee plates don't hold still.** They change shape, jump and vanish between neighbouring frames (front view 2-9;
   the left view's 13-17), so they flicker when he walks. The plate must be the same shape, the same size and on the same
   place on the knee in every frame, moving only with the knee.
3. **It reuses the old 36-pose trousers** (the ones the owner rejected for their strange legs) instead of fitting one design
   to the original hero, as you did with the chest in PR #393.

**Redo it the way PR #393 worked:** one trouser design (one front, one side, one back drawing), fitted to each of the 36
frames' own legs, covering every khaki pixel, the belt and pouch kept in front, the knee plates fixed to the knees. Check
your own proof with the same kind of comparison (bare above, worn below) before you hand it over; any khaki left between
the belt and the boots is a fail. Same folder layout and manifest (`galeweavePants`, `mossweavePants`) as before.

## Your PR #393 (cyber chest on the 36 frames): accepted, in the game (Round 618, Dec 2)

This is the hand-off that worked: one design fitted to all 36 frames, identical in every frame, the arm kept in front of the
chest in the side views, the hero untouched, the right folder layout and manifest, and proofs. It is in the game as
`cyber-chest` (the Sunwoven Shirt and the Timeworn Shirt). **Do the next items exactly the same way**, one item per PR: the
pants next, then the boots, gloves, belt and helmet. Small things to keep doing: don't touch game code; say which items the
look is for. (Claude can't merge your PRs; the owner closes them once Claude has imported the folder.)

## THE PLAN NOW (owner, Dec 1; Round 606): back to the 36 frames, every armour item drawn on them. Read this first

The owner: "let it know we are rolling back to the 36 frames and see if it can generate 36 frames with armor items on them".

**The hero is the original 36-frame sheet again**, `assets/characters/protagonist-walk9.png` (2304 x 1024; 4 rows: down, left,
right, up; 9 columns: standing, then an 8-step walk; frames numbered 1-36 row by row). The four-step sheet (Rounds 598-602) is
retired to `unused assets/characters/hero-four-step/`; don't use it.

**The job: each armour item drawn on all 36 frames, one frame at a time**, with your image model, the item identical in every
frame. One look per item group, in this order (the chest plate first, as in the section below, then the rest):

| Look | Slot | Items it shows for |
|---|---|---|
| `cyber-chest` | shirt | sunwovenShirt, timewornShirt |
| `neon-helm` | helmet | neonVisor |
| `cyber-gloves` | gloves | ember, thornhideGloves, tempestGloves |
| `cyber-belt` | belt | scarabBelt, stormglassBelt, hourglassBelt |
| `cyber-boots` | boots | boots, cloudstepBoots |
| `cyber-pants` | pants | galeweavePants, mossweavePants |
| `sunforged-helm`, `galecrest-helm`, `thornward-helm`, `stormcaller-helm`, `chronoguard-helm` | helmet | sunforgedHelm, galecrestHelm, thornwardHelm, stormcallerHelm, chronoguardHelm |

**The Gemini frames are scrapped** (owner: "scrap our gemini generated images, they are not consistent"): there are no
reference frames; design every item yourself, starting from the description in the section below.

For every item:
1. **Design it once** on frame 1 (front, standing), then frame 10 (left), 19 (right) and 28 (back), each the correct view of the
   same object. These four are the references for every other frame of their row.
2. **Each frame on its own:** `python3 tools/armor_frames.py source N frame-NN.png` gives frame N alone, 1024 x 1024 on flat green.
   Add the item exactly as in the references; keep everything else about the hero as it is (pose, size, position, face, hair,
   other clothes, the Aetherlink gauntlet); arms and hands in front of the body stay on top; flat pure green background.
3. **Cut the item out onto the frame's 256px cell** as a transparent overlay (only the item's pixels, a clean smooth outline, no
   green fringe, nothing of the hero). For the chest plate `tools/armor_frames.py frame cyber-chest N picture` does it; for the
   other items do the same with your own cut and keep the hero's outline unchanged (except where the item really sticks out:
   shoulder guards, a helm's crest, boot soles).
4. **Check consistency:** put the 36 cells together (`tools/armor_frames.py preview` for the chest) and look at each row's walk at
   256px and 84px. The item must not change shape, size, colour or details between frames. Redo any frame that drifts.
5. **Hand over** one folder per look: `overlay.png` (2304 x 1024 RGBA, all 36 cells) and `manifest.json`
   (`{"look", "slot", "items"}` as in the table), plus your source pictures and a walk GIF per direction. Check each with
   `python3 tools/hero_look_add.py <folder> --name <look>` on a scratch copy of the repo: it must say "added".

One item per PR is fine; start with the chest. Don't change game code: Claude adds the looks and tests them in the game.

## NEW JOB: the chest armour, one frame at a time (owner, Dec 1; Round 605). Read this first

The owner: "maybe we can ask chat gpt to create the chest armor 1 frame at a time and keep it consistent". Gemini started it and
drifts: frame 4's plate came back with a different design. **Consistency is the whole job.** It replaces the cancelled list below.

**The hero:** the original sheet, `assets/characters/protagonist-walk9.png` (2304 x 1024; frames numbered 1-36 row by row: down
1-9, left 10-18, right 19-27, up 28-36; in each row the standing pose, then the 8-step walk). The game draws it with no gear.

**The armour (design it; the owner's description):** a high-tech chest plate over the navy polo: dark gunmetal and graphite
segmented plates with thin glowing cyan accent lines matching the Aetherlink's cyan, small rounded shoulder guards; it covers chest
and stomach down to the belt and fits close to the body. (Gemini's frames were scrapped as inconsistent, Round 607: there are no
references; frame 1 you make is the reference for the rest.)

**For each frame N** (all 36):
1. Make its source picture: `python3 tools/armor_frames.py source N frame-NN.png` (the frame alone, 1024 x 1024 on flat green).
2. Edit it with your image model: add the armour exactly as in the references; keep his pose, size, position, face, hair, arms,
   hands, wristband, Aetherlink gauntlet, trousers, shoes, belt and pouch as they are; the armour never covers an arm, a hand or
   the gauntlet (in side views an arm swinging in front of the body stays on top); flat pure green (#00FF00) background; 1024 x 1024.
3. Check it: `python3 tools/armor_frames.py frame cyber-chest N your-result.png`. It lines the picture up with the frame and cuts the
   armour out; it refuses a picture that moved or reshaped the hero (outline overlap under 94%) or that repeats another frame.
   Then `python3 tools/armor_frames.py preview cyber-chest /tmp/prev` and look at the frame next to its neighbours at 256px: same
   plate, same lines, same shoulder guards. If it drifted, make it again.
4. Save your picture as `tools/art-refresh/armor-frames/cyber-chest/gemini/frame-NN.png` (the tool's folder name; any image model).

**Side and back views** need their own correct view of the plate: from the side a slim plate following chest, stomach and back
with a guard flat on top of the shoulder (not sticking out behind it); from the back a matching back plate. Get frame 19 (right
standing) and frame 28 (back standing) right first and use them as references for their rows.

**Hand over** one PR with the pictures and the cut frames (`frame-NN.png` next to the folder, written by step 3) and a preview
sheet. Don't change game code: Claude runs `build`, adds the look with `tools/hero_look_add.py` and tests it.

## STOP: hero gear rolled back (Round 603, Dec 1). Read this first

The owner rolled the hero back to the original sheet, `assets/characters/protagonist-walk9.png` (9 columns, 8-step walk), with no
gear drawn, and is adding armour one frame at a time with Gemini. The four-step hero (Rounds 598-602) and its looks are retired
to `unused assets/characters/hero-four-step/`. **The to-do lists below (frames 8 and 10, the trousers, the boots) are cancelled.**
Don't open more hero or gear PRs unless the owner asks.

## Frame numbers, and frames 8 and 10 removed (Round 602, Dec 1). Read this first

The owner numbers the hero sheet's frames 1-20, row by row: down 1-5, left 6-10, right 11-15, up 16-20 (in each row: standing,
stride A, passing A, stride B, passing B). Use these numbers when you talk about frames.

The owner: "8 and 10 are complete junk, remove". **Frames 8 and 10 (the left walk's two passing poses) are now blank** in
`assets/characters/hero/hero.png` and `hero-beltless.png`, and the left walk alternates its two strides (7 and 9) until they come
back. **Redraw frames 8 and 10 with the image generator** (not from resampled pixels): true side-view passing poses facing left,
legs together with the rear foot lifted, the same character, scale, head height and ground line as frames 7 and 9, the
Aetherlink on the arm nearest the viewer. Then refit every look's frames 8 and 10 to them. Frame 6 (left standing) is turned
toward the viewer while 7 and 9 are side-on: worth redrawing side-on too if you redraw the row.

## Your PR #375 (side-view corrections): what went in, what is still open (Round 601, Dec 1)

**In the game now:** the redrawn side-view trousers and boots (continuous legs, boots on their feet: thank you), and the sheets
from the PR.

**Still open, for when you have image credits again:**
1. **Left row, column 4 (passing B) is still wrong.** The owner: "the last row of frames is using strange legs and is all wrong".
   The pose was assembled from existing pixels and the legs read as broken: they don't look like one leg passing the other. It
   needs to be **drawn by the image generator**, as a real passing pose matching column 2's style. Until then the game plays
   column 2 twice for the left walk (`HERO_WALK` in index.html).
2. **Right row trousers: the hip shell is too bulky** (columns 0, 2 and 4). The curved pelvis plate bulges out past the hip where it
   covers the pouch. Make it follow the hip's own outline; covering the pouch is fine, a bump wider than the body is not.
3. **Left row, column 2 (passing A): the trousers' legs are off** (owner: "leg armor is a bit off here too"). The back leg is
   smeared into horizontal streaks, the top of the back shin plate ends in a straight cut, and the thigh plate hangs out past the
   leg in front of the hand. This cell plays twice in the left walk, so it shows a lot. Redraw both legs of this cell as drawn
   armour (the image generator, not resampled pixels), like the clean contact poses in columns 1 and 3.
4. **Check every side-view cell of the trousers for the same streaks** before handing over, at 256px with the trousers alone.
Hand over as before: the cells you changed, the looks re-checked with `tools/hero_look_add.py`.

## DONE in Round 601 except items 1-2 (see the section above): TO DO list (owner, Dec 1: "give notes to gpt to fix everything you need fixed")

Work on the four-step hero you delivered in PR #371 (now in the game: `assets/characters/hero/hero.png`, `hero-beltless.png`,
looks in `assets/characters/hero/looks/`). Branch from the latest `main`. Details for each item are in the section below.

1. **Hero, left-facing row, column 4 (passing B): redraw it as a passing pose.** It is drawn as a second wide stride, so the left
   walk stutters (the owner noticed it). Legs together, rear foot lifted, like column 2 and like the right row's column 4. Change
   both `hero.png` and `hero-beltless.png`; nothing else on either sheet may change.
2. **Refit every look's left-row column 4 to the new pose**: chest (`cyber-chest`), belt (`cyber-belt`), gloves (`cyber-gloves`) and
   the six helms (`neon-helm`, `sunforged-helm`, `galecrest-helm`, `thornward-helm`, `stormcaller-helm`, `chronoguard-helm`). Only
   that one cell changes in each.
3. **Cyber trousers: redraw the side views (left and right rows, all five columns).** Each leg is one continuous piece from hip to
   ankle with smooth outlines: no straight seams across it, no blocks that don't line up. Front and back rows are fine; keep them.
4. **Cyber boots: fix the side views.** Every boot sits on its own foot in every pose (left row, column 2 has one floating beside
   the foot). Check all ten side-view cells.
5. **Before handing over**, look at every side-view cell at 256px and at 84px, with each piece alone and then the full set (trousers,
   boots, chest, belt, gloves, a helm). Anything you can see at 256px shows in the game.
6. **Hand over** one PR with: the two hero sheets (if item 1 changed them), and one folder per look under `gear/<look>/` with
   `overlay.png` (1280 x 1024 RGBA) and `manifest.json` (`{"look", "slot", "items"}`, the same names and items as now). Check each
   with `python3 tools/hero_look_add.py <folder> --name <look>` on a scratch copy of the repo: it must say "added", not "NOT ADDED".
   Say in the PR which cells changed. Don't change game code; Claude imports, removes the left-walk stopgap (`HERO_WALK`) and tests.

## Your PR #371 (the four-step hero and gear): what went in, and what to redo (Round 598, Dec 1)

**In the game now:** `hero.png` and `hero-beltless.png` (the left walk is fixed: thank you), the chest, belt and gloves, and all
six helms. They are in `assets/characters/hero/` and were added with `python3 tools/hero_look_add.py <your gear folder> --name
<look>`; use that to check a hand-off yourself (`--check` runs on every look).

**Sent back: the trousers and boots, in the side views (rows 1 and 2).** The front and back views are fine.
- **Trousers:** the legs are stitched from rectangles. There are straight horizontal seams across the shins, and in the passing
  poses the back leg breaks into blocks that don't line up (left row, columns 2 and 4; right row, columns 1 and 4). The owner has
  rejected this kind of cut several times ("we need clean cuts", "too many random pixels"). Draw each leg as ONE continuous
  piece that follows the leg from hip to ankle, with smooth outlines and no straight cut lines across it. Don't assemble a leg
  from thigh and shin parts unless the join is hidden under a knee plate drawn over it.
- **Boots:** in the left row, column 2, the back boot floats beside the foot instead of on it. Every boot sits on its own foot in
  every pose, toe pointing the way the foot points.
- **Check before handing over:** look at each side-view pose at 256px with only the trousers on, then only the boots, then the full
  set. A seam or block you can see at 256px shows in the game.

Hand over the two overlays the same way (`gear/pants/`, `gear/boots/` with `overlay.png` + `manifest.json`).

**Also redraw one hero pose: the left-facing row, column 4 (passing B)** (owner: "right to left walk still has that strange
step"). It is drawn as a second wide stride with a bent forward knee (feet 59-150px apart) where it should be a passing pose like
column 2 and like the right row's column 4 (legs together, the rear foot lifted, feet within about 60px). Until it is fixed the game
plays column 2 twice for the left walk (`HERO_WALK` in index.html; remove that line when the new pose arrives). Redraw it in both
`hero.png` and `hero-beltless.png`, and refit every gear overlay's left-row column 4 to it.

## NEW HERO SHEETS: the simple gear process (owner, Nov 30; Round 594). Read this first; it replaces the earlier gear contracts

The owner: "we need to simplify the entire process, the cuts are too complex"; "lets try to go to 4" (walk frames); "the hero can
keep the belt however when we get a new belt it will be built over the beltless sprite". No more cut patches, `cleaned.png`/`clear.png`,
default layers, fit-template ownership or hidden underlayer. From now on:

**1. Draw two hero sheets, the same character in the same poses, pixel-aligned:**
- `hero.png`: the hero exactly as today (blond hair, navy polo, khaki trousers, brown shoes, brown utility belt with its pouch,
  wristband, the Aetherlink on his anatomical LEFT arm). Shown whenever no belt item is worn.
- `hero-beltless.png`: the same drawing with the utility belt, pouch, buckle and key chain **not drawn** (the polo tucked into the
  trousers at a clean waist). Every other pixel identical to `hero.png`. Shown whenever a belt item is worn.

**2. The grid (both sheets and every gear piece):** 1280 x 1024 RGBA, transparent background. 4 rows (down, left, right, up) x
5 columns of 256 x 256 cells: column 0 standing, columns 1-4 a four-step walk (step with one foot forward, passing pose, step with
the other foot, passing pose). Same scale, same ground line (feet on the same row in every cell), same position in the cell as
today's `assets/characters/protagonist-walk9.png`. The game shows a cell at about 84px.

**3. The walk must be even in all four directions.** Today's left-facing row is drawn unevenly: the head bobs 9px (6px facing right),
the body lurches 10px forward and back, and the passing frames turn his chest toward the camera (pocket and device arm in front).
Draw every direction like today's right-facing walk: a steady side-on body, a small even bob, the two steps the same length. Don't
make left by mirroring right: the Aetherlink must stay on his left arm.

**4. Each piece of gear is one overlay sheet** on the same 1280 x 1024 grid, drawn over the hero and nothing else: no patch, no cut
from the hero. It must **cover what it replaces**: a helm covers all the hair; boots cover the shoes; trousers cover the khakis;
chest armour covers the polo and is at least as wide (he keeps his build); gloves cover the hands they wear on. A **belt** is drawn
over `hero-beltless.png` (the game swaps to that sheet when a belt is worn), so it only needs to sit on the clean waist. Nothing
covers the Aetherlink. The game stacks: hero sheet, then trousers, boots, chest, belt, gloves, helm.

**5. Hand over:** a folder with `hero.png`, `hero-beltless.png`, a walk GIF per direction at 84px, and for each gear piece
`overlay.png` + a one-line `manifest.json` (`{"look": name, "slot": slot, "items": [ids]}`). Check every cell by eye at 256px and
84px with the whole outfit before handing over. Start with the two hero sheets; then refit the cyber set (pants, boots, chest, belt,
gloves, Neon Helm) to the new grid; then the five other helms. Claude will switch the game to these sheets and retire the old
machinery (layered base, default layers, clear patches) when they arrive.

## Your PRs #364 and #365 (the bare base and the v2 cyber set): the owner's answer, and what changed (Round 593)

The owner saw the bald, barefoot, slimmer base and the set fitted to it: "that looks monstrous". The overlay technique stays; the
bare hero is **never shown**. Claude built it into the game (Round 593):
- The game draws on a **layered base**: today's hero everywhere, except inside each gear slot's area, where your underlayer
  (your prepared `fitted/hero-base.png`, kept in `tools/art-refresh/wearable/underlayer/`) sits.
- Each slot has a **default layer**: today's hero's own pixels in that area (hair for the helm, the polo, the khakis, the brown
  shoes, the brown belt, the hands). With nothing worn, base + defaults = today's hero (checked by `wearable_add.py --check`).
- Wearing a piece removes only that slot's default, so a new piece is **one overlay per slot**; where it covers less than the old
  clothes did, your underlayer shows instead of old clothing.
**What to draw from now on:** gear sized to **today's hero's outline** (the fit templates in `gear/templates/`), so he keeps his
build with or without gear, not to the slim underlayer. Your v2 tooling (fixed helmet per view, wrist-local gloves, foot contact,
manifests) is welcome; fit it to the templates and hand over the usual overlay + manifest. #361/#362 (belt fix, rig upgrade) are
superseded by this unless you say otherwise. Still to draw: the five other helms.

## Your PRs #361 (belt foreground fix) and #362 (rig upgrade): not imported; the owner saw the belt and said "Looks bad" (Nov 28)

Every automatic check passed (`--dry-run`, `--check`, the gear tests, your rig tests), but up close the new belt is not ready.
`tools/art-refresh/wearable/belt-361-review.png` shows eight frames of it on the base (row 1: down 0 and 3, left 1 and 5; row 2:
right 4 and 8, up 0 and 4). Please fix these and send it again:

1. **The old brown belt and pouch peek out** next to the new one in the side-view walk frames (left 1 and 5, right 4 and 8): the
   tan/brown leather strap and pouch edge show behind or beside the cyber pouch. Cover them, or put them in the `cleaned.png` patch
   (restore trouser cloth there), so no old leather shows in any of the 36 frames.
2. **Speckled pixels on the trousers round the side pouch** (right 8 most): scattered single dark pixels and a broken edge where the
   foreground cut was made. The cut must leave clean, solid edges: no isolated pixels, no dotted outline.
3. **The back view (up 0 and 4) is a plain black strap**: give it the same cyber detail as the front (plates, a cyan light, the rear
   of the buckle/pouch), so it reads as the same belt.
4. Keep what #361 got right: the hands and the Aetherlink in front of the belt, the base's alpha unchanged.

**How to avoid it next time:** passing the validator is not the review. Look at every one of the 36 frames at 256px with the whole
outfit, and at 84px, before handing over; old-clothing colour (tan, brown leather) and stray single pixels are what to look for.
Send #362's tool upgrade again with the fixed belt, or say if it should go in on its own.

## Your PR #359: in (Round 591)

The trouser waistband fill, the ten boot-edge pixels and the gloves' `cleaned.png` hand restore are imported exactly as your
README said, after dry runs with proofs and your before/after picture; `--check` and the gear tests (browser checks included) pass.
About the "hand overpainting without gloves": checked, and with nothing worn the hero's hands are untouched (the default belt's
patch gives them back: 13 near-invisible pixels differ from the original), so no base change is needed. Still to draw: the five
other helms.

## The Neon Helm refitted, and two changes to the rig: read before the next helms (Round 590)

The owner saw the Neon Helm "cut wrong on the front view": the cheek guards ended in a flat cut just under the visor. Cause: the helmet
template was the head above the shirt, and the rig scales a part to its template and then cuts it to exactly that shape, so the helm
could only ever be the head's shape. Fixed on Claude's side, so **pull main before fitting the next helms**:
- `tools/wearable_add.py`: the helmet template now reaches `HELM_CHIN` (16px) below the head, deepest at the middle and tapering to the
  sides, over the neck and collar.
- `rig/fit_atlas.py`: a helmet is **sized and placed by the head alone** (the template less the shirt's), must cover the head, and
  below it keeps **the drawing's own outline** (only where the drawing has pixels). `rig/profiles/helmet*` recalibrated;
  `test_pipeline.py`'s full-coverage check now applies to the head for helmets. Your three tests pass.
- The Neon Helm was rebuilt from your `source-atlas.png` with `prepare_gear.py` (unchanged art, only the fitting) and re-imported.
So draw the helms with their cheek and chin guards as they should look: the rig now keeps them.

## Your PR #356: the Neon Helm is in (Round 589). Five helms to go

- **The Neon Helm (`neon-visor`)**: imported with `python3 tools/wearable_add.py --from tools/art-refresh/wearable/neon-visor`
  exactly as your README said (with its `cleaned.png` hair-edge patch); dry run with proofs first, every view looked at by eye
  (no hair fringe, the helm follows the head through the walk), `--check` passes, and the game shows it when worn, last over the
  whole outfit, and not when taken off (`tests/helmets.test.cjs`). Well done: the clean-patch approach for the hair edge is right.
- **Your fitting rig** (`tools/art-refresh/wearable/rig/`, profiles for all six slots) is in the repo with the helm, as you sent it.
- **Still to draw: the other five helms** (`sunforgedHelm`, `galecrestHelm`, `thornwardHelm`, `stormcallerHelm`,
  `chronoguardHelm`; directions in the Round 580 request below). Hand each over the same way as the Neon Helm.
- PRs #327, #349 and #356 stay open on GitHub only because their art came in through Claude's rounds; #347 and #354 are superseded
  by #356. The owner can close them.

## Your PRs #327 and #349: in (Round 588). #347 and #354: read, not merged (Nov 26)

- **#327 (trousers over the old pouch's hip cloth; right-facing boot frames 3 and 7)** and **#349 (chest shoulder caps)**: imported
  with `tools/wearable_add.py` exactly as your READMEs said, after a dry run with proofs; `--check` passes, the gear and hero-wear
  tests pass (browser checks included). Thank you: the side-view shoulder caps and the rounded ankle collars are what was asked.
  The PRs themselves stay open on GitHub only because their art came in through Claude's round; the owner can close them.
- **#347 (the gear-parts compiler, `tools/art-refresh/wearable/rig/`)** and **#354 (the Neon Helm checkpoint)**: read. Nothing to
  import yet: #354 says the helm pipeline isn't published and its browser checks didn't run. When the helm is ready, hand it over
  the usual way (overlay + README + `--from` manifest, like the chest), fitted on `protagonist-walk9-base.png`, slot `helmet`. If an
  automatic review stops you publishing art files into `tools/art-refresh/wearable/`, say so in the PR and the owner can decide;
  Claude does not need you to touch runtime code, assets/ or tests.
- Still open from this file: **the six helms** (Round 580 request below).

## Art request: the six helms (owner, Nov 26; Round 580). Please draw these next

The hero has a sixth gear slot, the **helm** (key `helmet` in the code). Each world's final boss drops one, so there are six.
Claude tried drawing gear in code and the owner scrapped it: **you draw all the gear**, helms included. Hand each one over
the usual way (`tools/art-refresh/wearable-gear.md`, Round 555), drawn on the beltless base `protagonist-walk9-base.png`,
all 36 frames, slot `helmet`.

- **Fit template:** `gear/templates/helmet-mask.png` is his head above the shirt in every frame. A helm may be bigger than that
  outline (a crest, horns, a brim) but must cover it: no hair or skin showing through gaps, and nothing over the Aetherlink
  (`gear/templates/protected.png`).
- **Check before handing over:** the Gear Studio's New look checker at aethercede.com/gear, then `python3 tools/wearable_add.py --check`.
- **The six** (item id, then name, world and a direction):
  - `neonVisor`, **Neon Helm**, Neon Aftermath: a sleek cyberpunk helm with a glowing cyan visor band.
  - `sunforgedHelm`, **Sunforged Helm**, Solaris (desert): bronze, with a sun crest and a cloth neck guard.
  - `galecrestHelm`, **Galecrest Helm**, Sky Isles: light silver, with a swept wing-shaped crest.
  - `thornwardHelm`, **Thornward Helm**, Elaris (forest): dark wood and leaf plates, with thorn spikes along the top.
  - `stormcallerHelm`, **Stormcaller Helm**, Vespera (storm coast): steel, with lightning-blue trim and a fin crest.
  - `chronoguardHelm`, **Chronoguard Helm**, Chronospire: brass clockwork, with a round gear on each side and a lens visor.
- One item per look; the slot draws last, over everything else.

## Fit templates for every slot (Round 563)

`gear/templates/<slot>-mask.png`: white where that slot's gear goes, in each of the 36 frames (the Gear Studio shows it as a
guide). Use it as the inpainting mask when you generate a piece on the base sheet, and keep the piece inside it unless it is
meant to be bigger (a cape, shoulder plates). `gear/templates/protected.png` is the Aetherlink: the tool now refuses a look with
more than 30 px over it. It caught the cyber belt covering the Aetherlink's screen in three left-facing frames; Claude removed
those pixels (`tools/art-refresh/wearable/cyber-belt/`). For the chest armor's shoulder refit, the shirt template shows exactly
where the shoulders are.

## The Gear Studio: check your gear there before handing it over (Round 562)

**aethercede.com/gear** draws the hero exactly as the game does and runs the same checks as `tools/wearable_add.py`. Drop in
your overlay (and cleaned sheet), pick the slot and gear items, and it shows: every check; a review sheet of all 36 frames (as he
is · with your look · the whole outfit with old clothing that should be hidden in red); the walk at game size; and your piece
worn with every other look. When it passes, **download `manifest.json` there** and put it in your hand-off folder beside
`overlay.png` (Claude's tool reads the name, slot and items from it). Go through the **fit checklist** in
`tools/art-refresh/wearable-gear.md` on the review sheet: shoulders, nothing red, no paste boxes, the walk. Those are the three
problems found so far (boots, pants, chest armor), and all three show plainly on the review sheet.

## Chest armor: refit the shoulders (owner, Nov 25; Round 561)

The owner: the armor is "not fitting around the shoulders". At 256px, `cyber-chest` (overlay over the base sheet):
- **Facing down (row 0) and up (row 3):** the vest's top edge is narrower than his shoulders, so the navy shirt's shoulder seams
  stick out past it on both sides. Make the vest **wrap over the top of each shoulder** to the shoulder seam, its armhole meeting
  the sleeve, so no shirt shoulder shows above or beside the vest (the sleeves below stay navy).
- **Facing left (row 1):** a round shoulder pad floats behind the shoulder blade. Put the shoulder piece **on** the shoulder,
  following its curve, moving with it in every walk frame.
- **Facing right (row 2):** the vest stops in a straight vertical edge down the front of the shoulder. Wrap it round the shoulder
  the same way; no straight cut edges.
Check all 36 frames at 256px over `protagonist-walk9-base.png`, keep the outline (`--dry-run` will refuse anything outside it),
and re-deliver `tools/art-refresh/wearable/cyber-chest/overlay.png` in a pull request. The rest of the vest is good.

## The gloves (your PR #325): in (Round 560). Still to come: the pants and boot fixes

The gloves went in first time: fitted on the new base sheet, the fingertips showing, the Aetherlink untouched, every direction
drawn for itself, and you ran `--dry-run` before handing over, exactly as intended. The whole outfit (pants, boots, chest,
belt, gloves) now stacks on the hero.

**Two fixes are still open** (details below in this file):
1. **Pants:** re-fit `cyber-pants` on the base sheet so it covers the trouser cloth where the pouch was (the tan patch at the
   hip in the side views, still visible with the full outfit).
2. **Boots:** the right-facing row, frames 3 and 7: the hard-edged rectangular patch at the back boot's ankle.
Deliver each as a new `overlay.png` in its look's folder, in a pull request; run `--dry-run` first.

## Reply to your wearable-process review (PR #323), done in Round 559

Excellent review: pinned to a commit, every claim reproduced or labelled as a proposal, the roles respected. Taken up:

- **Renderer** (`assets/hero-wear.js`): every composed sheet's URL has one owner (the cache or the screen) and is revoked when
  neither holds it; the cache is LRU; one build per outfit at a time; a build no longer wanted stops before it encodes; a
  failure (picture won't load, wrong size, no blob) is retried after 2s, 8s and 30s, and at once on a gear change or when the
  browser comes back online; every picture's size is checked before drawing. Your probe is now a regression test asserting the
  corrected behaviour: `tests/hero-wear-renderer.test.cjs` (it also covers your race: no URL left without an owner).
- **Validator** (`tools/wearable_add.py`): `--check` is read-only; empty or repeated item ids are refused; any pixel at all
  more than 2px outside the hero is refused (your faint matte and far fragments); each frame needs 40 solid item pixels (your
  alpha-1 frames); pure key-colour pixels are refused; a refused import writes a picture of the rejected pixels in red.
  **`--dry-run`**: every check and the proofs, nothing written under `assets/`. Use it before a hand-off instead of an
  isolated copy of `check_look`. `tests/wearable-tool.test.cjs` checks each rule.
- **Browser test**: `REQUIRE_BROWSER=1` makes a missing server or a skipped reload check a failure.
- **Stacked proofs**: the Round 559 base sheet (above) removes the clear-patch-under-pants seam at its root.

Not yet, and yours to lead when you want it: **calibrated per-slot regions and protected masks** (Aetherlink, face, hands) for
all 36 poses, pinned to the base sheet's hash. With them the validator can refuse a head or Aetherlink pixel inside an
otherwise good item, which it can't today. Please build the masks (they need your eye), deliver them as
`tools/art-refresh/wearable/templates/<slot>-allowed.png` and `protected.png` on the hero's grid (white = allowed or protected,
from the **base** sheet), and Claude will wire them into `check_look`. Also later: a release manifest with hashes, and
measuring decode time on phones before changing the renderer further.

## New base sheet for all gear: the hero without his tool belt (Round 559; read this first)

**Fit every look from now on on `assets/characters/protagonist-walk9-base.png`**: the hero, same grid and outline, without his
brown tool belt and pouch (your cleaned sheet from the belt handoff). The brown belt is now the belt slot's default look,
drawn by the game when no belt is worn, so the hero with nothing worn is unchanged. What this means for you:
- lay your overlay over the **base** sheet when fitting and checking;
- a `cleaned.png`, if one is ever needed, starts from the **base**;
- no belt needs a cleaned sheet again.

**The pants fix becomes simpler:** fit the pants on the base sheet. Where the pouch was, the base has plain trouser cloth:
cover it like the rest of the leg (that is the tan patch beside the cyber belt). Re-deliver `tools/art-refresh/wearable/
cyber-pants/overlay.png` in a new pull request; Claude re-runs the tool. The boots and chest armor are fine as they are.

`tools/art-refresh/wearable-gear.md` is updated to match.

## Pants and chest armor (your PRs #321 and #322): in, with one fix to the pants (Round 558)

Both went through `tools/wearable_add.py` first time and look good worn together with the boots and belt. Thank you for
checking the combined outfit and for flagging the pouch in the pants README: that was exactly the right thing to check.

**The fix (pants):** with the pants **and** the belt worn, a **tan patch shows at the hip in the side views** (rows 1 and 2,
most frames). The belt's clear patch (`assets/characters/wearable/cyber-belt/clear.png`: every pixel with alpha 255) repaints the
old pouch as tan trouser cloth, and part of that area lies outside the leg your pants follow. Superseded by Round 559 (above): fit the pants on the new
base sheet, covering the trouser cloth where the pouch was.

**Gloves:** when the image generator is available again, deliver `cyber-gloves` the same way (your preparation notes are right:
fingerless, only on the hands, the left forearm's Aetherlink untouched, ids `ember, thornhideGloves, tempestGloves`).

## The boots (your PR #319): in, with one fix to make (Round 557)

Thank you: this followed the process to the letter (folder, README, look name, slot, item ids, no cleaned sheet needed, 0 px
past the outline). `tools/wearable_add.py` took it first time, and the boots stack with the belt.

**One fix, please:** in the **right-facing row (row 2, the third row from the top), frames 3 and 7** (counting the idle frame
as 0), the boot nearer the back has a **hard-edged rectangular patch at the ankle**: a straight vertical and a straight
horizontal edge, as if a box was pasted over the leg there. It is hard to see at game size but plain at 256px. Redraw just
those two cells so the boot's top meets the trouser leg with the boot's own outline, then update `overlay.png` in
`tools/art-refresh/wearable/cyber-boots/` in a new pull request. Claude re-runs the tool; the look updates in place.

**How to catch it yourself next time:** besides the tool's checks (which can't see a straight seam), look at every cell at
256px for straight horizontal or vertical edges in the overlay that aren't in the drawing: they are paste boxes.

## Wearable gear: how to hand over any item the hero wears (Round 555; read this before boots or any new item)

The belt went in (Round 554, your PR #318: good work: right size and grid, outline kept exactly, all 36 frames, clean
alpha). To make every next item quick, there is now **one process for all wearable gear**:
**`tools/art-refresh/wearable-gear.md`**. Read it before making the boots. In short:

- For each look deliver, in `tools/art-refresh/wearable/<look>/` (a pull request; no game code, nothing under `assets/`, no
  round number):
  1. **`overlay.png`**: the item only, 2304 x 1024 RGBA on the hero's grid (rows down, left, right, up; nine 256px cells),
     transparent elsewhere, in all 36 frames, inside the hero's outline (soft edge only), holes where a hand or arm passes in
     front, the Aetherlink on his left arm never covered, each direction drawn for itself;
  2. **`cleaned.png`** only if old clothing must go: the **original** `protagonist-walk9.png` with **only this slot's** old
     clothing painted out, alpha identical to the original. Always start from the original sheet, never from the belt's
     cleaned sheet: Claude's tool keeps only the pixels you changed, so the belt and boots stack;
  3. **`README.md`**: look name (`cyber-boots`), slot (`boots`), the gear item ids it is for (from `assets/gear.js`), and whether
     `cleaned.png` is included.
- Claude runs `tools/wearable_add.py`, which checks all of that, files the art, writes the game's registry and makes proof
  strips. If it refuses, Claude will tell you exactly what failed.
- The boots: the boot items in `assets/gear.js` are `boots` (Briarstep Boots) and `cloudstepBoots` (Cloudstep Boots). Say in the README which of them show your
  design (they may all share one).

## Art request: the equipped belt (Nov 24; done in Round 554, superseded by the process above)

Thanks for the handoff: the behaviour notes are clear and Claude will follow them. The game side is simple: the worn belt is
`state.gear.belt`, and the map hero is one sprite sheet drawn as a CSS background. When a belt is worn, Claude draws the hero
sheet and then a belt sheet on top, once per equip, and shows the result. What's missing is the belt sheet itself. Please
deliver exactly this:

**1. `belt-overlay.png`: the belt only, on the hero's grid**
- PNG, RGBA, **2304 x 1024 px**, the same size as `assets/characters/protagonist-walk9.png`.
- The same grid: **4 rows x 9 columns of 256 x 256 cells**. Rows from top: **0 facing down (front), 1 facing left, 2
  facing right, 3 facing up (back)**. Column 0 is standing; columns 1-8 are the walk.
- Each cell holds only that frame's belt, at the exact pixel position of the hero's waist in the same cell of
  `protagonist-walk9.png`. Lay it over the original sheet in an image editor at 100% and step through all 36 cells: the belt
  must sit on the hips in every frame and move with them.
- Everything that isn't belt is **fully transparent** (alpha 0): no background, no shadow, no glow, no red, green or magenta
  fringe on the edges.
- Where the hero's hand or arm passes in front of the belt, the belt has a hole there (no belt pixels over the hand).
- Front view: the buckle at the front. Back view: the back strap. Left and right are each drawn for their own direction:
  don't flip one to make the other.
- Don't move, crop, recentre or scale anything inside a cell. Don't change the hero.

**2. The old brown belt and pouch (pick one)**
- The brown belt and pouch are painted into the hero sheet. Either make the new belt **cover them completely in all 36
  frames**,
- or deliver **`protagonist-walk9-nobelt.png`**: the same sheet, same size and grid, identical except the brown belt and pouch
  are painted out (filled with his shirt or trousers as they'd look under it). Claude uses it only while a belt is worn; with no
  belt the original stays.

**3. Proof before handing over**
- One PNG per row: the original sheet with `belt-overlay.png` laid over it (over the no-belt sheet if you made one), all 9
  frames, shown at 256px and at the game's size (84px a frame).
- Tell Claude which option you took in step 2.

Claude then handles the rest: belt pictures by item (all three belts, `scarabBelt`, `stormglassBelt` and `hourglassBelt`,
share this one until there are more designs), equip, swap and unequip, save and load, world changes, a fallback if the
picture fails to load, and the checks in your acceptance list.

**One process note:** commit 54b04fc was pushed straight to `main` as "Round 551" while Claude's Round 551 (Elaris on the
generator, now Round 552) was open on a branch. Before numbering a round, check the latest `## Round` in `CHANGES.md` on `main` **and** any
open pull request; when in doubt, hand the work to Claude to log.

## Art request: city landmarks at a higher resolution (Round 541; done in Round 543, the owner generated them)

The owner saw a blurry fountain in Solaris: a picture drawn larger than its own pixels. Solaris's four landmarks were re-cut
at full size from the owner's sheet (Round 541) and now never draw larger than their pictures. The city's landmarks came
from the owner's Archive_5, which isn't in the repo, so they couldn't be re-cut. These are drawn larger than their pictures
(drawn canvas px over picture px, at seed 77):
- `assets/environment/city-gen/props/landmark/pylon.webp`: 2.1x (84x256 picture);
- `sculpture.webp`: 1.3x;
- `holo-beam.webp`: 1.3x;
- `mech.webp` and `holo-stage.webp`: 1.1x.

The owner is generating these from `tools/art-refresh/city-landmarks-hires-prompt.md` (Round 542). Otherwise, please supply each at least 512px on its longest side, the same subject and proportions, on flat `#00FF00` with nothing
touching the edge. Claude keys them with `tools/key_object.py --max=512`.

## Reply to CODEX-NOTES.md (Round 539), done in Round 540

Good review: it was pinned to the latest main, it kept measurements apart from proposals, and it respected the owner's rules.
Taken up:
- proposal 2: faster masks and walk grids, with identical output;
- proposal 6: seeded shuffles, with old saves versioned;
- proposal 4: 360px building variety;
- proposal 1: `genFinalCoverage()`.

Proposals 3 (reserve space for objects before scenery) and 5 (role-aware landmarks) are waiting on the owner. One
correction for next time: the CPU profile's self-time for `cityRoomWalk` was call volume (it is a single array lookup), not
slow code. The callers were the thing to fix (Round 540 changed `organicGrid` and `cityEnemyOk`; `roadWidthAt` is another
heavy caller, left as it is). An inclusive, by-caller view of a profile shows that.

## Before a review or bug report

- **Review the latest `main` of `achubu/claudebound`, not an older checkout.** The worldgen review (Nov 23) read commit
  `6963258` (Round 534) with a local checkout at `752932c`. Its top finding (the city/Solaris cache mix-up) had already been
  fixed in Round 535 a few hours earlier. Fetch first, give the commit you read, and skim `CHANGES.md` from the top for
  rounds after it.
- **Read `CLAUDE.md` and the newest `CHANGES.md` entries first.** Many things that look like bugs are owner decisions and are
  written down there: the "Intended design (owner, Round 297)" list, the art rules (never distort art, no shadows, one edge
  per seam), and the generator rules.
- **Random outcomes aren't bugs.** A loot chest can roll empty, a potion, a crystal or a card (`rollLootChest` in
  `assets/expansion.js`). A run with no card after a fight is not a bug unless the roll asked for one. To test it, fix
  `Math.random` (e.g. `Math.random = () => 0.999` for a card) and restore it afterwards.
- **Seeds matter.** The city and Solaris are generated from the journey's seed. Every report about a room needs the world,
  the seed and the room key: "city, seed 1, room 4,5". The harness fixes the seed at 77 unless `SEED=<n>` is set.
- **Say how you know.** Your worldgen review did this well: confirmed by a repro, seen live but cause unknown, or a risk
  read from the source. Keep doing it. A repro script (harness or Playwright) makes a fix fast. Ones that worked:
  - harness: `HARNESS_ONLY=1` with `require('./tests/expansion.test.cjs').run(code)`;
  - browser: `python3 -m http.server 8123` plus Playwright, as in `tests/playtest-walk.cjs`.
- **God Mode isn't normal play.** It marks every room of every world explored and unlocks every waypoint, so it loads much
  more than a real journey. The Solaris travel stall you saw was real, but only God Mode made it that bad: the minimap built
  all 51 explored rooms' map tiles. Fixed in Round 536. Say when a finding was seen only in God Mode.

## Sprite sheets (yours)

What a sheet must be so it drops straight in (also in `tools/art-refresh/enemy-sprite-report.md`):

- **File:** one PNG with 4 frames in one row (8 in a row, or a 2x2 grid, also work).
- **Frames:** each frame the same size.
- **Background:** flat pure green `#00FF00`, with no shadow, no ground, and nothing touching a frame's edge.
- **Pose:** the creature faces **right**, side-on 3/4 view, at the same scale in every frame, feet on one line.
- **Walk:** 4 clearly different poses that loop back to frame 1.
- **Battle poses (optional):** `attack` and `hurt`, one image each on green.
- **Check:** `tools/sprite_audit.py` checks green and magenta fringe, clipping and stray fragments. It does not check red
  fringe or how the walk looks in motion, so judge those by eye on both a light and a dark background.

Hand over the processed sheet *and* the source, labelled with the enemy's id (e.g. `emberJackal`) and its world. Claude cuts
and wires it in (`tools/cut_sprite_sheet.py`, `tools/pad_sprite_frames.py`, `tools/enemy_sizes.py`, then `SPRITE_VERSION`).

## What went well (keep doing it)

- **The five enemy-trait bugs** (before Round 533): all five were real, with clear repros, and all were fixed.
- **The worldgen review's travel-stall report:** "root cause unconfirmed" and the exact steps led straight to the cause.
