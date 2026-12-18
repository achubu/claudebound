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

**Round 775 (owner: the side boots look weird; redo them).** Your front boots are right. Your side boots in
`tools/gear-sheets/cyber-boots/out-2.png` (bottom row) are not the same boot: a light steel grey (measured about 30% lighter
than the front), a low shoe-like upper, and one round cyan dot instead of the front's slit-shaped cyan lights. Redraw them as
**the front boot seen from the side**: the same dark graphite armour plates and colour as the front, the same chunky height
just above the ankle, the same thick ridged dark sole, the same thin slit-shaped cyan lights. Close-up of front against side:
https://raw.githubusercontent.com/achubu/claudebound/main/tools/gear-sheets/cyber-boots/review/r775-front-vs-side.png

**Task: the side boots, six frames, then the next six.**

1. Attach https://raw.githubusercontent.com/achubu/claudebound/main/tools/gear-sheets/cyber-boots/in-4.png (your own first three side steps, without boots, 1152x512: one row of three)
   and, as the boot to match, https://raw.githubusercontent.com/achubu/claudebound/main/tools/gear-sheets/cyber-boots/out-1.png (the front boots). Hand back
   `tools/gear-sheets/cyber-boots/out-4.png` (1152x512).
2. Then attach https://raw.githubusercontent.com/achubu/claudebound/main/tools/gear-sheets/cyber-boots/in-3.png (1152x1024: standing, then side steps 4-8) and your new out-4.png as
   the boot to match. Hand back `tools/gear-sheets/cyber-boots/out-3.png`.

Prompt (complete on its own; use it for both, saying which file is the boot to match):

> Edit the first attached image. It is a game sprite sheet of one young man seen from the side, facing left, on a flat magenta
> (#FF00FF) background. Keep everything exactly as it is: the same poses, the same frame positions and sizes, the same head,
> face, hair, arms, T-shirt and trousers, the same painted pixel-art style with the same bold dark outline, the same light and
> shading, and the same flat magenta background. The only change: in every frame he now wears the cyber boots from the second
> attached image in place of his brown shoes, seen from the side: chunky dark graphite-black armoured boots (the same dark
> colour as in the second image, not light grey or silver), built from the same armour plates, reaching just above the ankle,
> with the same thick ridged dark sole and the same thin slit-shaped cyan glow lights, and the trouser legs falling over the
> top of them. They must look like the same pair of boots as in the second image, only turned to the side. Draw each boot to
> follow that frame's foot exactly (the same angle, the same place, the same lift on a raised foot), so no brown shoe shows.
> Conservative, practical look in muted colours with glow only as small accents. Draw nothing else: no shadows, text, numbers,
> frame lines or stray pixels, and do not move, resize or redraw anything but the feet.

Before sending: lay each result over its input (only the feet and the trouser hems over them may change), and put one side boot
beside a front boot from out-1.png: the same dark colour, the same plates, the same cyan slits.

Nothing is touched up after you (Claude only removes the magenta and lifts the boots off your drawing).
