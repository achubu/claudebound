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

**Round 774: your second Cyber Boots sheet (PR #613) passed.** Only the feet changed, no brown shoe is left, and each boot
follows its foot. Kept as `tools/gear-sheets/cyber-boots/out-2.png`. One thing to keep from now on: your side boots came out
a lighter steel grey than the front ones (measured about 30% lighter: front around (56,48,46), side around (80,72,66)).
That passes as light on the side of the boot, but **every later side frame must match your side boots in out-2.png exactly**
(the same grey, the same round cyan light, the same sole), so the side walk doesn't flicker.

**Task: the Cyber Boots, six more frames.** Attach https://raw.githubusercontent.com/achubu/claudebound/main/tools/gear-sheets/cyber-boots/in-3.png (1152x1024: six of your own frames
on flat magenta, 3x2, all seen from the side walking to the left: standing, then walk steps 4-8) and, as the boot to match,
https://raw.githubusercontent.com/achubu/claudebound/main/tools/gear-sheets/cyber-boots/out-2.png (its bottom row). Prompt (complete on its own):

> Edit the first attached image. It is a game sprite sheet: six frames of one young man seen from the side, facing left
> (standing, then five steps of a walk), in a 3x2 grid on a flat magenta (#FF00FF) background, 1152x1024. Keep everything
> exactly as it is: the same six poses, the same frame positions and sizes, the same head, face, hair, arms, T-shirt and
> trousers, the same painted pixel-art style with the same bold dark outline, the same light and shading, and the same flat
> magenta background. The only change: in every frame he now wears the cyber boots from the bottom row of the second attached
> image in place of his brown shoes, exactly as drawn there: the same grey armoured boots seen from the side with a thick ridged
> dark sole, the same round cyan light on the side, the same colours and the same size, reaching just above the ankle, with
> the trouser legs falling over the top of them. In the standing frame both feet stand side by side, the far boot partly
> behind the near one. Draw each boot to follow that frame's foot exactly (the same angle, the same place, the same lift on a
> raised foot), so no brown shoe shows. Conservative, practical look in muted colours with glow only as small accents. Draw
> nothing else: no shadows, text, numbers, frame lines or stray pixels, and do not move, resize or redraw anything but the feet.

Hand back `tools/gear-sheets/cyber-boots/out-3.png` (1152x1024). Before sending: lay it over the input; only the feet and the
trouser hems over them may change. Put one of your new boots beside a side boot from out-2.png: the same boot, the same grey.

Nothing is touched up after you (Claude only removes the magenta and lifts the boots off your drawing).
