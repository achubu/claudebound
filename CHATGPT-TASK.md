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

**Round 778 (owner: "the boots look horrible from the side"): the side boots are redone from one approved drawing.**
Your PR #617 side boots are not the front boot. Close-up, front boot on the left, your side boots in the middle and right:
https://raw.githubusercontent.com/achubu/claudebound/main/tools/gear-sheets/cyber-boots/review/r778-front-vs-side.png

What is wrong with them, against the front boot:
- The surface: the front boot is a few **large smooth plates** of satin gunmetal grey with soft highlights. The side boots are
  covered in many small overlapping scales, like reptile skin or a tyre tread, and are nearly black.
- The shape: the front boot is tall and chunky, with a **rounded toe cap** and laces over the instep, reaching above the
  ankle. The side boots are long, flat and low, like a slipper or a sneaker.
- The sole: the front boot has a thick **dark brown** lugged sole. The side soles are black and run into the upper.
- The lights: the front has **two short clean cyan slits** at the toe corners. The side ones are smeared cyan scribbles.
- Frames 1 and 3 of out-4.png still show brown from the old shoe on the back foot.

**Step 1 (do this first and stop): one side view of the boot, for the owner to approve.** Attach
https://raw.githubusercontent.com/achubu/claudebound/main/tools/gear-sheets/cyber-boots/out-1.png (front boots) and hand back
`tools/gear-sheets/cyber-boots/side-ref.png`, 512x512.

> Draw one boot on a flat magenta (#FF00FF) background, seen exactly from the side (toe pointing left), standing flat, large and
> centred. It is the same boot as the cyber boots in the attached image, only turned to the side: a chunky boot reaching just above
> the ankle, made of a few large smooth armour plates of satin gunmetal grey with soft highlights (not black, no small scales, no
> tread pattern on the upper), a rounded toe cap, laces over the instep, a thick dark brown lugged sole that stands out from the
> grey upper, and two short, clean, thin cyan glow slits near the toe. Painted 2D game-sprite style with a bold dark outline, the
> same as the attached image. Draw nothing else: no foot, no leg, no shadow, no text.

**Step 2 (only after the owner approves side-ref.png):** redo `in-4.png` -> `out-4.png` and `in-3.png` -> `out-3.png` with
side-ref.png attached as the boot to match, so every side frame shows that boot, following each foot's angle, with nothing brown
left of the old shoe on either foot. The prompt for step 2 will be given here with the approval.

Nothing is touched up after you (Claude only removes the magenta and lifts the boots off your drawing).
