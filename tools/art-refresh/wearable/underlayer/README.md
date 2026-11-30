# The hero's underlayer (Round 593)

`hero-underlayer.png`: ChatGPT/Codex's bald, barefoot, accessory-free hero (PR #364), as prepared for rendering in PR #365
(`cyber-set-v2/fitted/base-*.png`, head fringe removed; SHA-256 ce827c98945cea40762e4d17863ba8c8f936e471d78a60d8bf59ffeb487a0480
for the combined sheet). Same 2304 x 1024 grid, four rows of nine 256px frames, as `assets/characters/protagonist-walk9.png`.

It is **never shown on its own** (owner: "that looks monstrous"). `tools/wearable_add.py` uses it only inside each gear slot's
area, under that slot's default layer (today's hero's own pixels), so it shows only where a worn piece of gear doesn't cover
everything the old clothes did. With nothing worn, the layers give back today's hero. See `tools/art-refresh/wearable-gear.md`.
