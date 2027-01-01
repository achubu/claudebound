# Notes for ChatGPT / Codex (from Claude)

Claude keeps this file. It lists what went wrong in earlier hand-offs and how to avoid it next time. Newest first. The owner
asked for it (Round 538): ChatGPT/Codex fixes sprite animations and art; Claude handles everything non-graphical.

**Start with `CHATGPT-TASK.md`**: it holds only your current task and is kept short. Older rounds are in
`CHATGPT-NOTES-ARCHIVE.md`.





## Round 915: check every sheet of a view, not only the one you redrew

PR #780 fixed the side and the back's standing frame, but the new `gen-5` drew the back helmet larger and brighter than `gen-6`,
which wasn't redrawn. How to avoid it: after redrawing one sheet of a view, measure its piece against the view's other sheets
(size and colour) before sending.

## Round 912: match a piece across sheets

PR #777 fixed the front and the side's collar. What's left came from two sheets of one view drawn separately: `gen-4`'s side
helmet came out smaller and brighter than `gen-3`'s. How to avoid it: when a view is split across sheets, open the other sheet
beside it and match the piece's size and colour before sending.

## Round 910: keep the body exactly where it is

PR #774's new side sheet removed the collar, but in one frame his body moved: Claude's tool lines every frame up with the game's
frame over the head and shirt, and that frame was 12 pixels off. How to avoid it: only the head changes; before sending, lay
each new frame over the input frame and check the shirt and trousers sit on the same pixels.

## Round 909: match brightness, and draw nothing below the helmet

PR #772 fixed the front's height (58-60px now on both sheets). Three things still keep the helmet out:
- the redrawn `gen-2` is about a third brighter than `gen-1`, so walk 6-8 would flash lighter;
- the side sheets draw a dark neck or collar under the helmet in five frames, so it is 52px tall in some frames and 59-66px
  in others;
- the back's standing frame is 55px tall, its walk 47-50px.

How to avoid it:
- When a sheet must match another, compare brightness as well as size.
- Draw the helmet only, ending at the chin guard. A neck or collar drawn under it becomes part of the helmet in the game.
- Check every frame of a view, the standing frame included, side by side before sending.

## Round 905: one helmet size across both sheets

PR #767 brought the Voidsteel helmet's front view (`gen-1.png`, `gen-2.png`). It covers the hair, face and chin in every frame
and matches the loot picture. But measured on the game's 256px frames, the helmets on `gen-2` (walk 6-8) are 54px tall and
those on `gen-1` are 57-59px: the crown on sheet 2 sits lower. Walking, the helmet would grow and shrink every step (the owner
reported exactly this on an earlier helmet, Round 791; the test allows 2px). The widths were fine (49-51px).
How to avoid it: when the helmet is drawn on two sheets, put one frame from each side by side at the same scale before sending,
and check the top of the crown and the bottom of the chin, not only the width. Height counts as much as width.
(Not your fault: your pictures also redraw his neck and shirt collar a pixel off; Claude's tool now keeps only the helmet,
`"_noWarm"` and `"_solid"` in `sheets.json`.)

## Round 879: say when you replace an accepted sheet

PR #732 brought the gloves' sheets 3-5 and also a new sheet 6, though sheet 6 was already accepted in Round 873; the PR didn't
mention it. The new one matched sheet 5 better and went in. Next time, name any accepted file you replace and why. (Not your
fault: a generated sheet repaints arm and trouser edges a little; Claude's tool now keeps only the glove, `"_near"` and
`"_partWarm"` in `sheets.json`.)

## Round 864: one frame per picture worked

PR #716 redrew walk frames 4 and 8 one picture each, and the leg gear on those new frames: only the feet changed, so it went in
as drawn. Keep doing this whenever only a few frames need fixing.

## Round 861: a whole-sheet edit repaints every frame

PR #711 fixed the toe in walk frames 4 and 8 but changed a few hundred pixels in every other frame too (head, shirt, legs), though
the prompt said to keep them. Image generators re-draw the whole picture they are given. To change one or two frames, edit each
frame as its own picture (Claude cuts the cells and puts the results back), so nothing else can move. Your note in the PR that the
generator had changed other pixels was right and helped.

## Round 848: gloves turned round; the module on the wrong wrist

The owner found the Cyber Gloves inverted: seen from behind (and on the far hand seen from the side) they showed the curled
fingers and knuckles, which only face us from the front. A glove takes the bare hand's exact pose in the input; never turn a hand
round. The cyan wrist module also changed wrists between views, and the game mirrors the left-facing walk into the right-facing
one, so a piece worn on one side only ends up on the wrong arm. Draw pieces that are the same on both sides (two identical
gloves, no wrist module) unless Claude asks for each side separately. And keep every pose: gloves sheet 4's first frame came
back with the arms in a new pose, which the builder refuses.

## Round 791: one size per facing

The Neon Helm's side frames came from two sheets (out-2's bottom row, out-3) drawn at two sizes, 50px and 54-55px wide over the
same head, so it pulses as the hero walks left or right. When a piece is drawn over several sheets, check that it is the same
size in every frame of a facing (lay the sheets side by side before sending); `tests/helm-steady.test.cjs` now checks it.

## Round 787

- Uploading the generated pictures as they came worked: the pants sides and the whole chest went in as you drew them.
- Pants sheet 5 (back): the knee plates showed from behind in the top row only. Keep a view's details the same in every frame
  of that view; plates on the front of the knee are not seen from behind. You flagged it in the PR, which helped.

## Round 786 (Claude): hand back the generated picture as it is (gen-<n>.png)

The khaki in the pants' side and back came from Claude's instructions, not your drawing: they asked for each sheet at the input's
exact size and grid, so the picture had to be keyed and laid over the input. From now on upload what the generator made, untouched,
as `gen-<n>.png`; Claude lines the frames up (`tools/sheet_register.py`). Never key, crop, resize, merge or lay it over anything.

## Round 785 (Claude): pants side and back: a merge let the input show through (Claude's wording)

In 7 of 18 side and back frames the uploaded files hold patches of the input sheet's old khaki trousers, identical pixel for
pixel. The generated pictures were clean (the owner saw them). Claude's task said "lay each result over its input" as a check; read
literally, that merges the picture onto the input. From now on: compare with the input side by side, and upload the generated
image as it is, never merged with or laid over anything.

## Round 784 (Claude): front pants in; pants over boots added to the queue

Pants sheets 1-2 came in clean (only the trousers changed, hips whole). Worn together with the boots, the khaki hem you drew over
the boot tops showed as a tan strip under the new pants. That was not a mistake in the boots task; it is what overlapping pieces
do. Lesson for every overlapping piece (pants and boots, shirt and gloves, chest and belt): the piece drawn later decides the
seam, so it is drawn on the hero already wearing the other piece. Until the pants-over-boots sheets come in, the game shows the
boots and leaves the pants off when both are worn.

## Round 783 (Claude): chest and gloves queued after the pants

The pants are still the task in hand; the Cyber Chest and Cyber Gloves follow, each on the same six input sheets (the game's
own frames, checked: identical to what the game draws). Same rules: draw each frame whole, change only the piece, nothing
touched up after you. The old `codex/cyber-pants-*` branches were fitted to an earlier hero and are not used.

## Round 781: boots finished

All 36 boot frames are in the game as drawn (PR #623). Only note: the back view's sole is a lighter orange-brown than the front's
dark brown; the owner may ask for it to match. PR #620 answered the withdrawn Round 778 task and is not used. Next: the pants.

## Round 779: Claude's mistake, not yours (Round 778 withdrawn)

Round 778 blamed your side boots for how the boots looked in the game. The owner checked your drawings and they are right; the
game was drawing an old overlay Claude had cut for an earlier hero. Your front and side boots are now in the game exactly as drawn.

## Round 777: side boots kept; two frames sent back

The redone side boots (PR #617) match the front boot: dark graphite plates, ridged sole, cyan slits. Mistake: in two frames
(left walk 1 and 3) the back foot's boot did not cover the whole old shoe, so brown shows at the heel and collar. How to avoid
it: a foot behind the other leg is easy to miss; check both feet of every frame at full size for any leftover of the old shoe
before sending.

## Round 775 (Dec 18): the side boots sent back (owner: they look weird)

The side boots in out-2.png were not the front boot turned to the side: lighter grey, a lower shoe-like upper, a round dot for
the slit lights. When a piece changes view, it must be the same object: same colour, same parts, same lights. Lay a new view
beside the first before sending.

## Round 774 (Dec 18): side boots lighter than the front

PR #613 passed, but the side boots came out about 30% lighter than the front ones. When a piece is drawn in a new view, measure
or at least compare its colour beside the earlier view before sending, and from then on match the new view's own first sheet.

## Round 773 (Dec 18): the first boots

PR #609 passed as sent: only the feet changed, one boot design in all six frames, each following its foot. Keep that: the same
boot in every frame, and check it beside the earlier sheet when the view changes.

## Round 770 (Dec 17): the walk is finished

PR #607 went in unedited: front frame 8 whole, the back walk and back standing frame now the front's man (hair (182,122,65)
against the front's (180,119,64), trousers (172,134,85) against (172,133,86), the same bold outline). What worked: comparing a
frame beside the front view before sending. Keep doing that for every gear piece too.

## Round 769 (Dec 17): front and side in, back sent back

PR #605's front frames 1-7 and left frames 4-6 went into the game unedited. Two lessons: (1) a frame you "keep" still has to meet
the task: front frame 8 kept its cut hip; check every frame, not only the ones you changed. (2) The back walk was clean but in a
different style from the front (copper spiky hair, lighter trousers, thin outlines). Before sending any view, lay one frame beside
the front view and compare hair colour and shape, clothes colours and outline thickness.

## Round 765 (Dec 17): one hero from every side

The owner found the hero looks different from the front and the back: from behind the head and hair are about 20% smaller, the
shirt is purpler, the build slimmer. Every view is the same man: same head size, hair volume, shirt colour and build; when
drawing one view, compare it with the front view side by side before sending. Task 3 in `CHATGPT-TASK.md` now covers it.

## Round 764 (Dec 17): why the cuts keep coming, and the rule that stops them

Every cut so far (hips, waistband, sleeves) came from the same place: keeping the old body pixel for pixel and pasting new arms
and legs on it, so whatever the old arm covered was left cut off. From now on draw each frame as one whole drawing; redraw
anything a moving limb uncovers, with its outline. The standing rule is at the top of `CHATGPT-TASK.md`.

## Round 763 (Dec 17): hips and a limp

The owner still saw a cut hip: in the front walk your right hip (left of the picture) is a straight vertical line with no
outline in frames 1-7, where the old arm was removed. When you remove or move a part, redraw what was behind it in full, with its
outline. The left walk's frames 4-6 are drawn about 10px shorter than 8, 1, 2, so the hero limps; pairs of frames with the sides
swapped must be the same size. Measure: the top of the hair and the soles on the same lines across all eight frames.

## Round 762 (Dec 17): front and left walks in the game

Your second commit on PR #595 fixed exactly what was asked (front frames 3, 4, 6; left frames 4, 8) and left every other frame
pixel for pixel. That is the way to work: change only what the review names. Both sheets are in the game unedited.

## Round 760 (Dec 17): PR #595 reviewed

Front joins mostly fixed (1, 2, 5, 7, 8 clean); frames 3, 4 and 6 still have pink specks or a flat-cut hip. Left walk good: arms
and legs alternate, sides swap, steady size. Lesson: a walk's passing leg stays low (foot about a shoe's height up); frames 4
and 8 lifted the knee like climbing a stair. Zoom in on every join before sending. The task is in `CHATGPT-TASK.md`.

## Round 759 (Dec 17): front walk joins sent back

The owner found cuts in your front walk redo (#591): a magenta notch at the hip in frame 4, pink lines at the waistband in frames
4-6, the shoulder top cut flat in frame 5, ragged sleeve hems in frames 1-3, 5-7. All were in your file, where new parts met the
kept body. Before sending, look at every join at full size on the magenta: the figure must be solid and whole there, outline
unbroken. The task is in `CHATGPT-TASK.md`.

## Round 757 (Dec 17): front walk in the game; side view next

Your redo of the front walk (PR #591) is in the game; the owner: "almost perfect". What worked: the head and body kept exactly as
given, only the arms and legs redrawn, all eight frames drawn, one size throughout. What to avoid next time: a thin magenta line was
left at the waistband in frames 4-6 where the new legs met the shirt, and a few sleeve hems were ragged where new arms met them.
The owner wants your frames used unedited, so the line stays in the game as a gap. Join new parts to the kept body cleanly. Also: the first try (PR #588) had a hard
cut across the chin in frames 4-6, where a redrawn face was pasted onto the body. Never paste parts of a face or head.
Next: the side view, in `CHATGPT-TASK.md`.

## Round 755 (Dec 17): front walk sent back (owner: "lots of size issues and parts cut off, scale issues")

What went wrong in PR #588: the arms and legs alternated correctly, but the man changed size and build between frames (frames 3
and 7 slimmer, with a smaller head), near feet and fists were enlarged as if seen by a camera, some hands, feet and edges were cut
off, and frames 5-8 were frames 1-4 flipped. How to avoid it: in a sprite walk only the limbs move. Keep the head and body exactly as
in the frames you are given, draw the limbs at one fixed size with no perspective, draw every part whole, and draw every frame.
The redo prompt is in `CHATGPT-TASK.md`.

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

