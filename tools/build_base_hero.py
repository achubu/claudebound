#!/usr/bin/env python3
"""Build the hero the game draws from the simple base and the Aetherlink gauntlet (Round 698).

    python3 tools/build_base_hero.py [--check]

assets/characters/protagonist-walk9.png = assets/characters/protagonist-walk9-simple.png (ChatGPT's plain hero, Round 696:
tee, trousers, shoes, nothing hanging off) with assets/characters/looks/aetherlink/overlay.png (the gauntlet alone) over it.
Gear looks are fitted to, and drawn over, this sheet. Re-run after either source changes, then bump HERO_WEAR_VERSION in
assets/hero-wear.js and the ?v= on #player .hero-sprite in index.html. --check fails if the sheet on disk is out of date.
"""
import os, sys
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SIMPLE = os.path.join(ROOT, 'assets/characters/protagonist-walk9-simple.png')
GAUNTLET = os.path.join(ROOT, 'assets/characters/looks/aetherlink/overlay.png')
OUT = os.path.join(ROOT, 'unused assets/characters/protagonist-walk9-r709.png')  # Round 731: the game draws the original hero again; this builds the kept copy


def build():
    base, glove = (Image.open(p).convert('RGBA') for p in (SIMPLE, GAUNTLET))
    if base.size != (2304, 1024) or glove.size != base.size: raise SystemExit('both sheets must be 2304 x 1024')
    base.alpha_composite(glove)
    return base


def main():
    sheet = build()
    if '--check' in sys.argv:
        ok = os.path.isfile(OUT) and np.array_equal(np.asarray(Image.open(OUT).convert('RGBA')), np.asarray(sheet))
        print('OK: the hero sheet is the simple base with the gauntlet' if ok else 'OUT OF DATE: run tools/build_base_hero.py')
        sys.exit(0 if ok else 1)
    sheet.save(OUT, optimize=True); print('wrote', os.path.relpath(OUT, ROOT))


if __name__ == '__main__':
    main()
