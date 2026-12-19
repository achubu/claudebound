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

**Round 787: the Cyber Pants front and both sides, and the Cyber Chest in all 36 frames, are in the game as you drew them. Thank
you.** (PRs #632 and #633 closed: their pictures are in, uploaded as generated, which worked.)

**One sheet to redo: Cyber Pants sheet 5 (back: standing, walk 1-5).** You flagged it yourself and the owner agrees it needs
fixing: in the top row (standing, walk 1 and walk 2) the knee plates and their cyan lights show from behind; in the bottom row
(walk 3-5) and in sheet 6 they don't. Seen from behind, the knee plates are hidden by the legs: draw the backs of the knees as
plain graphite fabric, as in your bottom row, in all six frames. Everything else on the sheet is right; keep it.

Input: https://raw.githubusercontent.com/achubu/claudebound/main/tools/gear-sheets/cyber-pants/in-5.png (attach first), your own
sheet as it was for reference: https://raw.githubusercontent.com/achubu/claudebound/main/tools/gear-sheets/cyber-pants/sent-back/gen-5.png
(attach second). Hand it back as `tools/gear-sheets/cyber-pants/gen-5.png`, the generated picture as it is (Round 786).

Prompt (complete on its own):

> Edit the first attached image. It is a game sprite sheet of one young man seen from behind, on a flat magenta (#FF00FF)
> background. Keep the same poses, head, hair, arms, T-shirt and shoes, the same painted style with the same bold dark outline,
> the same light and shading, and the same flat magenta background. The only change: in every frame he wears the dark graphite
> armoured cargo trousers from the second attached image, seen from behind, from the waistband down to the shoes, fitted to each
> leg's pose (bent where the knee bends), so no khaki shows. Seen from behind there are NO knee plates and NO cyan lights on the
> knees: the backs of the knees are plain graphite fabric, as in the bottom row of the second image. Conservative, practical look
> in muted colours. Draw nothing else: no shadows, text, numbers, frame lines or stray pixels.

Before sending: compare each frame with its input side by side (never merged) and check, at full size, that no frame shows a
knee plate or cyan light from behind and that the trouser side is whole where an arm swings past the hip.

**Round 784, right after pants sheet 5: the Cyber Pants once more, on the hero wearing your Cyber Boots.** Your boots were
drawn under the old khaki trouser hem, so worn with the Cyber Pants a strip of khaki shows between them (nothing wrong with your
boots). The fix is the pants drawn over the boots. The input sheets are your own boot frames, put in the same order as the pants
sheets: `https://raw.githubusercontent.com/achubu/claudebound/main/tools/gear-sheets/cyber-pants-booted/in-1.png` to `in-6.png` (1 front standing + walk 1-5, 2 front walk 6-8, 3-4 left
side, 5-6 back); hand each back as `tools/gear-sheets/cyber-pants-booted/gen-<n>.png`, the generated picture as it is (Round 786). You can reuse your
own pants drawings from the cyber-pants sheets for the legs; what matters is the hem.

Prompt (complete on its own; attach the input sheet first and the loot picture second,
https://raw.githubusercontent.com/achubu/claudebound/main/assets/items/gear-loot/cyber-pants.png):

> Edit the first attached image. It is a game sprite sheet of one young man on a flat magenta (#FF00FF) background, wearing dark
> armoured boots. Keep everything exactly as it is: the same poses, the same frame layout, the same head, face, hair,
> arms, T-shirt and boots, the same painted style with the same bold dark outline, the same light and shading, and the same flat
> magenta background. The only change: in every frame he now wears the armoured trousers from the second attached image in place
> of his khaki trousers: the same dark graphite fabric, the same armour plates on the thighs and knees, the same small cyan
> accents, from the waistband down to the top of the boots, fitted to each leg's pose in that frame, so no khaki shows anywhere,
> including the strip of khaki trouser hem lying over the top of each boot, which becomes the graphite trouser hem. The boots
> below the hem stay exactly as they are. Conservative, practical look in muted colours with glow only as small accents. Draw
> nothing else: no shadows, text, numbers, frame lines or stray pixels, and do not move, resize or redraw anything but the trousers.

Before sending: compare each result with its input side by side, without merging them (only the trousers and their hem over the boot top may change; never lay your picture over the input or save a merged picture) and check there is
no khaki left at the ankles.

**Round 783, queued after the pants: the Cyber Gloves, the same six sheets, the same way.** Match your own loot picture:
https://raw.githubusercontent.com/achubu/claudebound/main/assets/items/gear-loot/cyber-gloves.png
Input sheets `https://raw.githubusercontent.com/achubu/claudebound/main/tools/gear-sheets/cyber-gloves/in-1.png` to `in-6.png` (the same frames as the pants: 1 front standing + walk 1-5, 2 front walk 6-8, 3-4 left side, 5-6 back); hand each back as `tools/gear-sheets/cyber-gloves/gen-<n>.png`, the generated picture as it is (Round 786).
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
Input sheets `https://raw.githubusercontent.com/achubu/claudebound/main/tools/gear-sheets/cyber-belt/in-1.png` to `in-6.png` (the same frames as the pants); hand each back as `tools/gear-sheets/cyber-belt/gen-<n>.png`, the generated picture as it is (Round 786).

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


**Round 791: after pants sheet 5, one Neon Helm fix.** The owner saw helmets change size while the hero walks. The older
helmets were Claude's fault (fixed). Your Neon Helm also jumps, seen from the side: in the bottom row of your
`tools/gear-sheets/neon-helm/out-2.png` (facing left: standing, walk 1, walk 2) the helmet is about 8% narrower (50px against
54-55px in the game) than in `out-3.png` (facing left, walk 3-8), while the hero's head is the same width in all nine. Redraw
that sheet's bottom row only, with the helmet exactly the size and shape it has in `out-3.png`; keep its top row (the front)
exactly as it is.

Attach, in this order: https://raw.githubusercontent.com/achubu/claudebound/main/tools/gear-sheets/neon-helm/out-2.png (the sheet
to fix), https://raw.githubusercontent.com/achubu/claudebound/main/tools/gear-sheets/neon-helm/out-3.png (the size to match).
Hand it back as `tools/gear-sheets/neon-helm/out-2.png`, whole, as generated.
