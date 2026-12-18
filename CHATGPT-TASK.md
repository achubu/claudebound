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

**Round 781: the boots are finished and in the game, all 36 frames, as you drew them. Thank you.** (PRs #620 and #623 closed:
#623's back boots and frame list are in; #620's side reference and redrawn side sheets were for the withdrawn Round 778 task and
are not used: the owner kept your first side boots.)

**Next piece: the Cyber Pants, six frames at a time, the same way.** The old pants picture was cut for an earlier hero and has been
removed, so this is a fresh drawing on today's hero. The look to match is your own loot picture:
https://raw.githubusercontent.com/achubu/claudebound/main/assets/items/gear-loot/cyber-pants.png

Six sheets, one at a time, each handed back as `tools/gear-sheets/cyber-pants/out-<n>.png` at the same size as its input:

1. https://raw.githubusercontent.com/achubu/claudebound/main/tools/gear-sheets/cyber-pants/in-1.png (front: standing, walk 1-5; 1152x1024)
2. https://raw.githubusercontent.com/achubu/claudebound/main/tools/gear-sheets/cyber-pants/in-2.png (front: walk 6-8; 1152x512)
3. https://raw.githubusercontent.com/achubu/claudebound/main/tools/gear-sheets/cyber-pants/in-3.png (left side: standing, walk 1-5)
4. https://raw.githubusercontent.com/achubu/claudebound/main/tools/gear-sheets/cyber-pants/in-4.png (left side: walk 6-8)
5. https://raw.githubusercontent.com/achubu/claudebound/main/tools/gear-sheets/cyber-pants/in-5.png (back: standing, walk 1-5)
6. https://raw.githubusercontent.com/achubu/claudebound/main/tools/gear-sheets/cyber-pants/in-6.png (back: walk 6-8)

Prompt (complete on its own; attach the input sheet first and the loot picture second):

> Edit the first attached image. It is a game sprite sheet of one young man on a flat magenta (#FF00FF) background. Keep
> everything exactly as it is: the same poses, the same frame positions and sizes, the same head, face, hair, arms, T-shirt and
> shoes, the same painted style with the same bold dark outline, the same light and shading, and the same flat magenta
> background. The only change: in every frame he now wears the armoured trousers from the second attached image in place of his
> khaki trousers: the same dark graphite fabric, the same armour plates on the thighs and knees, the same small cyan accents,
> from the waistband down to the shoes, fitted to each leg's pose in that frame (bent where the knee bends), so no khaki shows.
> Conservative, practical look in muted colours with glow only as small accents. Draw nothing else: no shadows, text, numbers,
> frame lines or stray pixels, and do not move, resize or redraw anything but the trousers.

Before sending: lay each result over its input (only the trousers may change) and look at every frame at full size where an arm
swings past the hip: the trouser side behind it must be whole, with its outline.

Nothing is touched up after you (Claude only removes the magenta and lifts the pants off your drawing).

**Round 783, queued after the pants: the Cyber Chest, the same six sheets, the same way.** Match your own loot picture:
https://raw.githubusercontent.com/achubu/claudebound/main/assets/items/gear-loot/cyber-chest.png
Input sheets `https://raw.githubusercontent.com/achubu/claudebound/main/tools/gear-sheets/cyber-chest/in-1.png` to `in-6.png` (the same frames as the pants: 1 front standing + walk 1-5, 2 front walk 6-8, 3-4 left side, 5-6 back); hand each back as `tools/gear-sheets/cyber-chest/out-<n>.png`, same size as its input.
Prompt (complete on its own; attach the input sheet first and the loot picture second):
> Edit the first attached image. It is a game sprite sheet of one young man on a flat magenta (#FF00FF) background. Keep
> everything exactly as it is: the same poses, the same frame positions and sizes, the same head, face, hair, arms, hands, trousers and shoes,
> the same painted style with the same bold dark outline, the same light and shading, and the same flat magenta background.
> The only change: in every frame he now wears the armoured top from the second attached image in place of his T-shirt: the same dark graphite
> fabric, the same chest and shoulder plates, the same small cyan accents, from the collar to the waistband and down each
> sleeve to where the T-shirt sleeve ends, following each arm's swing in that frame, so none of the T-shirt shows.
> Conservative, practical look in muted colours with glow only as small accents. Draw nothing else: no shadows, text, numbers,
> frame lines or stray pixels, and do not move, resize or redraw anything but the chest.
Before sending: lay each result over its input (only the shirt may change); where an arm swings past the body the chest behind it must be whole, with its outline, and the neck must be clean.

**Round 783, queued after the pants: the Cyber Gloves, the same six sheets, the same way.** Match your own loot picture:
https://raw.githubusercontent.com/achubu/claudebound/main/assets/items/gear-loot/cyber-gloves.png
Input sheets `https://raw.githubusercontent.com/achubu/claudebound/main/tools/gear-sheets/cyber-gloves/in-1.png` to `in-6.png` (the same frames as the pants: 1 front standing + walk 1-5, 2 front walk 6-8, 3-4 left side, 5-6 back); hand each back as `tools/gear-sheets/cyber-gloves/out-<n>.png`, same size as its input.
Prompt (complete on its own; attach the input sheet first and the loot picture second):
> Edit the first attached image. It is a game sprite sheet of one young man on a flat magenta (#FF00FF) background. Keep
> everything exactly as it is: the same poses, the same frame positions and sizes, the same head, face, hair, T-shirt, trousers and shoes,
> the same painted style with the same bold dark outline, the same light and shading, and the same flat magenta background.
> The only change: in every frame he now wears the armoured gloves from the second attached image on both hands: the same dark graphite, the
> same knuckle plates, the same small cyan accents, covering each hand and wrist, in the same pose as the hand in that frame (a
> hand behind the body stays behind it).
> Conservative, practical look in muted colours with glow only as small accents. Draw nothing else: no shadows, text, numbers,
> frame lines or stray pixels, and do not move, resize or redraw anything but the gloves.
Before sending: lay each result over its input (only the hands may change) and check each glove at full size; a hand hidden behind the body stays hidden.

One PR per piece (or per sheet) is fine. Claude reviews each sheet and puts it in with `tools/build_sheet_look.py`.
