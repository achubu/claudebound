#!/usr/bin/env python3
"""Round 677: the cards that still used their first paintings loaded 1-3MB PNGs (1024-2048px) where every refreshed card
loads a 512px WebP of about 100KB. This writes each such card's WebP beside it (one factor for both sides, never distorted)
and moves the originals, and every card picture the game no longer loads, to `unused assets/cards/` under their old paths.

  python3 tools/card_art_webp.py           convert and move
  python3 tools/card_art_webp.py --check   exit 1 if a card the game loads is not a 512px WebP
"""
import glob, json, os, shutil, subprocess, sys
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SIZE, Q = 512, 86

def used():
    js = "const {run}=require('./tests/expansion.test.cjs');console.log(run('JSON.stringify(Object.keys(defs).flatMap(id=>[0,1,2,3].map(l=>cardArtPath(id,l))))'))"
    out = subprocess.run(['node', '-e', js], cwd=ROOT, env={**os.environ, 'HARNESS_ONLY': '1'}, capture_output=True, text=True).stdout
    return set(json.loads(out.strip().splitlines()[-1]))

def main():
    os.chdir(ROOT)
    if '--check' in sys.argv:
        bad = [p for p in sorted(used()) if not p.endswith('.webp') or not os.path.exists(p) or max(Image.open(p).size) > SIZE]
        print('\n'.join(bad) or 'every card picture the game loads is a WebP of at most %dpx' % SIZE); sys.exit(1 if bad else 0)
    for f in sorted(glob.glob('assets/cards/level[0-3]/*')):
        stem, ext = os.path.splitext(f)
        if ext.lower() in ('.png', '.jpg', '.jpeg') and not os.path.exists(stem + '.webp'):
            im = Image.open(f).convert('RGB'); k = SIZE / max(im.size)
            if k < 1: im = im.resize((round(im.size[0] * k), round(im.size[1] * k)), Image.LANCZOS)
            im.save(stem + '.webp', quality=Q, method=6); print('wrote', stem + '.webp')
    keep = used(); moved = 0
    for f in sorted(glob.glob('assets/cards/level[0-3]/*')):
        if f not in keep and not f.endswith('.webp'):
            dst = os.path.join('unused assets', f[len('assets/'):]); os.makedirs(os.path.dirname(dst), exist_ok=True)
            subprocess.run(['git', 'mv', '-f', f, dst], check=True); moved += 1
    print('moved', moved, 'card pictures the game no longer loads to unused assets/cards/')

if __name__ == '__main__': main()
