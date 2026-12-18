# Unused assets

Round 780 (owner: "Delete old graphics if we don't use them"): everything the game no longer loads was deleted (it stays in git
history). What is left here is read by tools or tests, not by the game:

- `characters/protagonist-walk9-r695.png`: the original hero, which `tools/base_hero_check.py` and `tools/hero_hips_check.py`
  measure the new hero against.
- `environment/sky-gen-pink/`: the Sky Isles art before it was recoloured; `tools/recolor_sky.py` recolours from it
  (`tests/sky-art.test.cjs`).

Don't reference this folder from game code. Graphics the game stops using are deleted, not moved here.
