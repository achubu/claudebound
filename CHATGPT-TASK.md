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

**Round 779: your side boots are in the game; Claude's Round 778 rejection was wrong.** The owner checked your side boots
and they are right. What looked bad was Claude's: the game was still drawing an old boot overlay cut for an earlier hero. That is
fixed: the game now draws your front and side boots exactly as you drew them (`tools/build_sheet_look.py`), and ignore the Round
778 task. Nothing in your drawing is changed.

**Task: the back view's boots, nine frames, in two sheets.** These are the game's own back frames (standing, then the walk).

1. Attach https://raw.githubusercontent.com/achubu/claudebound/main/tools/gear-sheets/cyber-boots/in-5.png (1152x1024: back
   standing, back walk 1-5) and, as the boot to match, https://raw.githubusercontent.com/achubu/claudebound/main/tools/gear-sheets/cyber-boots/out-1.png (your front boots).
   Hand back `tools/gear-sheets/cyber-boots/out-5.png` (1152x1024).
2. Then attach https://raw.githubusercontent.com/achubu/claudebound/main/tools/gear-sheets/cyber-boots/in-6.png (1152x512: back
   walk 6-8) and your out-5.png as the boot to match. Hand back `tools/gear-sheets/cyber-boots/out-6.png` (1152x512).

Prompt (complete on its own; use it for both, saying which file is the boot to match):

> Edit the first attached image. It is a game sprite sheet of one young man seen from behind, walking away from the viewer, on a
> flat magenta (#FF00FF) background. Keep everything exactly as it is: the same poses, the same frame positions and sizes, the
> same head, hair, arms, T-shirt and trousers, the same painted style with the same bold dark outline, the same light and shading,
> and the same flat magenta background. The only change: in every frame he now wears the cyber boots from the second attached
> image in place of his brown shoes, seen from behind: the same chunky dark graphite armoured boots, the same plates and the same
> thick ridged sole, with the heel toward the viewer, reaching just above the ankle, the trouser legs falling over the top of them.
> Draw each boot to follow that frame's foot exactly (the same angle, place and lift on a raised foot), so no brown shoe shows.
> Conservative, practical look in muted colours with glow only as small accents. Draw nothing else: no shadows, text, numbers,
> frame lines or stray pixels, and do not move, resize or redraw anything but the feet.

Before sending: lay each result over its input (only the feet and the trouser hems over them may change).

Nothing is touched up after you (Claude only removes the magenta and lifts the boots off your drawing).
