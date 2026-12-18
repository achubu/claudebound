# Unused assets

Round 780 (owner: "Delete old graphics if we don't use them"): everything the game no longer loads was deleted (it stays in git
history). What is left here is read by tools or tests, not by the game:

- `characters/protagonist-walk9-r695.png`: the original hero, which `tools/base_hero_check.py` and `tools/hero_hips_check.py`
  measure the new hero against.
- `environment/sky-gen-pink/`: the Sky Isles art before it was recoloured; `tools/recolor_sky.py` recolours from it
  (`tests/sky-art.test.cjs`).
- `cards/` and `assets/cards/`: **card art is archived, never deleted** (Round 782, owner: "You can delete art that has been
  replaced unless it's card art, archive that"): the original card paintings and every replaced card picture.
  Owner: archived card art may stand in as placeholder art while new graphics are made (copy it into `assets/`).

Don't reference this folder from game code. Other graphics the game stops using are deleted, not moved here; replaced card art
is moved here.
