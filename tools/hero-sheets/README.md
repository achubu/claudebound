# A new base hero, six frames at a time (Round 712)

Owner: "Can we try to generate a new 36 frame sprite 6 frames at a time with no pouch and belt". The simple hero (Round 696)
lost the original's clean hips and legs, so the new one is made from the original hero
(`unused assets/characters/protagonist-walk9-r695.png`) by taking things away, not by redrawing him.

- `r712/in-1.png` ... `in-6.png`: the original's 36 frames in order (front 0-8, left 0-8, right 0-8, back 0-8), six to an
  image in a 3x2 grid on magenta, 1536x1024 (each 256px frame at 2x).
- Round 713 (owner: "give gpt small tasks and let's review 1 to 6 frames at a time"): each goes to ChatGPT, one task at a
  time (`CHATGPT-NOTES.md`, Round 713); Canva was tried for batch 1 and stopped by its credit cooldown.
- Each goes to the image editor with one complete prompt: remove the belt and buckle, the pouch, its cable and the
  wristbands, continue the tee and trousers underneath, change nothing else (poses, hips, legs, head, gauntlet, shoes).
- Results come back as `r712/out-<n>.png`; each frame is checked by `python3 tools/hero_hips_check.py <sheet>` (the
  trousers must follow the original's legs: overlap >= 0.9, at most 80px outside them) and by eye. A failed frame is sent
  again on its own until all 36 pass.

**Review and sign-off (owner, Round 714: "I'll also need to review them numbered 1 to 6", "I'll need to sign off on each").**
`python3 tools/hero_task_review.py <task>` draws `r712/review-<task>.png`: frames 1-6, each with the original above the edit
(whole figure and the waist enlarged) and Claude's measures. The owner signs off frame by frame; approvals go in
`r712/signoff.json` (`{"<task>": {"<frame>": "signed off"}}`). Only signed-off frames are built into the new hero.
