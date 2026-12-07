#!/usr/bin/env python3
"""Round 678: creature sheets load as WebP. The PNG sheets in assets/monsters/ stay the source (cut_sprite_sheet.py,
pad_sprite_frames.py, sprite_audit.py, enemy_sizes.py and the creature tests all read them); the game loads a WebP copy beside
each (quality 90, transparency kept exactly), about a quarter of the PNG's size. Run this after adding or re-cutting a sheet.

  python3 tools/sprite_webp.py           write the WebP for every sheet whose copy is missing or out of step
  python3 tools/sprite_webp.py --check   exit 1 if a sheet's WebP is missing or no longer matches its PNG
"""
import glob, os, sys
import numpy as np
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
Q = 90

def stale(png, webp):
    if not os.path.exists(webp): return 'missing'
    a = Image.open(png).convert('RGBA')
    try: b = Image.open(webp).convert('RGBA')
    except Exception: return 'unreadable'
    if a.size != b.size: return 'size %s, PNG %s' % (b.size, a.size)
    d = np.abs(np.asarray(a).astype(np.int16) - np.asarray(b).astype(np.int16))
    seen = np.asarray(a)[..., 3] > 0; col = d[..., :3][seen].mean() if seen.any() else 0  # colour under full transparency is not kept
    if d[..., 3].max() > 8 or col > 8: return 'pixels differ (alpha %d, colour %.1f)' % (d[..., 3].max(), col)
    return None

def main():
    os.chdir(ROOT); bad = []
    for png in sorted(p for p in glob.glob('assets/monsters/**/*.png', recursive=True) if '/src/' not in p):  # src/: drafts the game never loads
        webp = png[:-4] + '.webp'; why = stale(png, webp)
        if not why: continue
        if '--check' in sys.argv: bad.append('%s: %s' % (webp, why)); continue
        Image.open(png).convert('RGBA').save(webp + '.tmp', 'WEBP', quality=Q, alpha_quality=100, method=6)
        os.replace(webp + '.tmp', webp); print('wrote', webp, flush=True)  # written whole or not at all
    if '--check' in sys.argv:
        print('\n'.join(bad) or 'every creature sheet has a WebP copy in step with its PNG'); sys.exit(1 if bad else 0)

if __name__ == '__main__': main()
