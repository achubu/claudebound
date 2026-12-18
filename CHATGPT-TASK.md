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

**Round 784: Cyber Pants sheets 1 and 2 (front) are in the game, exactly as you drew them. Thank you: whole hips where the arms
swing, no khaki left. Carry on with sheets 3-6 below.** (PR #627 closed: its two sheets are in.)

**Round 785: pants sheets 3-6 (side and back). Your generated drawings were clean (the owner saw them), but in 7 of the 18
frames the uploaded files hold patches of the input sheet's old khaki trousers, pixel for pixel identical to the input. That is
Claude's fault: the task said "lay each result over its input" as a check, which reads as merging your picture onto the input
sheet, and a merge leaves the input showing wherever your picture is not fully opaque.** Labelled review:
https://raw.githubusercontent.com/achubu/claudebound/main/tools/gear-sheets/cyber-pants/sent-back/review-r785.png (S = side, B = back): the far leg in **S5, S6, S7, S9**, both hips in
**B1, B3**, the ankle in **B2**.

Please upload the generated images themselves, saved straight from the generator, never merged with or laid over the input sheet:
`tools/gear-sheets/cyber-pants/out-3.png` to `out-6.png`, same sizes. Your current files are kept in
`tools/gear-sheets/cyber-pants/sent-back/`.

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

Before sending: compare each result with its input side by side, without merging them (only the trousers may change; never lay your picture over the input or save a merged picture) and look at every frame at full size where an arm
swings past the hip: the trouser side behind it must be whole, with its outline.

Nothing is touched up after you (Claude only removes the magenta and lifts the pants off your drawing).

**Round 784, right after pants sheets 3-6: the Cyber Pants once more, on the hero wearing your Cyber Boots.** Your boots were
drawn under the old khaki trouser hem, so worn with the Cyber Pants a strip of khaki shows between them (nothing wrong with your
boots). The fix is the pants drawn over the boots. The input sheets are your own boot frames, put in the same order as the pants
sheets: `https://raw.githubusercontent.com/achubu/claudebound/main/tools/gear-sheets/cyber-pants-booted/in-1.png` to `in-6.png` (1 front standing + walk 1-5, 2 front walk 6-8, 3-4 left
side, 5-6 back); hand each back as `tools/gear-sheets/cyber-pants-booted/out-<n>.png`, same size as its input. You can reuse your
own pants drawings from the cyber-pants sheets for the legs; what matters is the hem.

Prompt (complete on its own; attach the input sheet first and the loot picture second,
https://raw.githubusercontent.com/achubu/claudebound/main/assets/items/gear-loot/cyber-pants.png):

> Edit the first attached image. It is a game sprite sheet of one young man on a flat magenta (#FF00FF) background, wearing dark
> armoured boots. Keep everything exactly as it is: the same poses, the same frame positions and sizes, the same head, face, hair,
> arms, T-shirt and boots, the same painted style with the same bold dark outline, the same light and shading, and the same flat
> magenta background. The only change: in every frame he now wears the armoured trousers from the second attached image in place
> of his khaki trousers: the same dark graphite fabric, the same armour plates on the thighs and knees, the same small cyan
> accents, from the waistband down to the top of the boots, fitted to each leg's pose in that frame, so no khaki shows anywhere,
> including the strip of khaki trouser hem lying over the top of each boot, which becomes the graphite trouser hem. The boots
> below the hem stay exactly as they are. Conservative, practical look in muted colours with glow only as small accents. Draw
> nothing else: no shadows, text, numbers, frame lines or stray pixels, and do not move, resize or redraw anything but the trousers.

Before sending: compare each result with its input side by side, without merging them (only the trousers and their hem over the boot top may change; never lay your picture over the input or save a merged picture) and check there is
no khaki left at the ankles.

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
Before sending: compare each result with its input side by side, without merging them (only the shirt may change; never lay your picture over the input or save a merged picture); where an arm swings past the body the chest behind it must be whole, with its outline, and the neck must be clean.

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
Before sending: compare each result with its input side by side, without merging them (only the hands may change; never lay your picture over the input or save a merged picture) and check each glove at full size; a hand hidden behind the body stays hidden.

One PR per piece (or per sheet) is fine. Claude reviews each sheet and puts it in with `tools/build_sheet_look.py`.

**Round 784, queued after the gloves: the Cyber Belt, the same six sheets, the same way.** Match your own loot picture:
https://raw.githubusercontent.com/achubu/claudebound/main/assets/items/gear-loot/cyber-belt.png
Input sheets `https://raw.githubusercontent.com/achubu/claudebound/main/tools/gear-sheets/cyber-belt/in-1.png` to `in-6.png` (the same frames as the pants); hand each back as
`tools/gear-sheets/cyber-belt/out-<n>.png`, same size as its input.

Prompt (complete on its own; attach the input sheet first and the loot picture second):

> Edit the first attached image. It is a game sprite sheet of one young man on a flat magenta (#FF00FF) background. Keep
> everything exactly as it is: the same poses, the same frame positions and sizes, the same head, face, hair, arms, T-shirt,
> trousers and shoes, the same painted style with the same bold dark outline, the same light and shading, and the same flat
> magenta background. The only change: in every frame he now wears the belt from the second attached image round his waist, on
> the trouser waistband: the same dark graphite strap, the same buckle, the same small cyan accents, following the waist's turn in
> that frame (a part hidden behind an arm stays hidden). Conservative, practical look in muted colours with glow only as small
> accents. Draw nothing else: no shadows, text, numbers, frame lines or stray pixels, and do not move, resize or redraw anything
> but the belt.

Before sending: compare each result with its input side by side, without merging them (only the belt may change; never lay your picture over the input or save a merged picture), and where an arm swings in front of the waist the arm
stays whole in front of the belt.

