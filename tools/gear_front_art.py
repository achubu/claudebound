#!/usr/bin/env python3
"""Round 657: each worn look's front view, for the gear tile on the victory screen (owner: "place the gear front facing graphic
inside"). Takes the idle, facing-the-camera cell (row 0, column 0, 256px) of assets/characters/looks/<look>/overlay.png, trims it
to its drawn pixels and saves assets/items/gear-front/<look>.png. Run after adding a look (tools/hero_look_add.py)."""
import os, glob
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
out = os.path.join(ROOT, 'assets', 'items', 'gear-front'); os.makedirs(out, exist_ok=True)
for p in sorted(glob.glob(os.path.join(ROOT, 'assets', 'characters', 'looks', '*', 'overlay.png'))):
    look = os.path.basename(os.path.dirname(p)); cell = Image.open(p).convert('RGBA').crop((0, 0, 256, 256))
    box = cell.getchannel('A').point(lambda a: 255 if a > 20 else 0).getbbox()
    if not box: print('empty', look); continue
    cell.crop(box).save(os.path.join(out, look + '.png')); print(look, box)
