# Round 666: cut a sheet of gear icons (3 columns x 2 rows on green, e.g. from Canva: tools/canva_fetch.py) into the game's
# 128x128 inventory icons, assets/items/gear/<id>.png.
# Usage: python3 tools/cut_gear_icons.py sheet.png id1 id2 id3 id4 id5 id6   (ids in reading order: top row left to right)
# Each row is split at its emptiest column near the thirds and the rows at the emptiest row near the middle (the generator
# leaves gaps, but a few faint off-green pixels can sit in them); each cell is keyed with tools/key_object.py (despill, trim),
# scaled by one factor to fit ICON_ART px and centred on a transparent 128x128 square.
import os, subprocess, sys, tempfile
import numpy as np
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
ICON, ICON_ART = 128, 116

def art_mask(a):
    return ~((a[..., 1] > a[..., 0] + 50) & (a[..., 1] > a[..., 2] + 50))

def emptiest(counts, lo, hi):
    lo, hi = max(0, lo), min(len(counts), hi)
    seg = counts[lo:hi]; m = seg.min(); idx = np.nonzero(seg == m)[0]
    return lo + int(idx[len(idx) // 2])  # the middle of the emptiest run

def cells(path):
    im = Image.open(path).convert('RGB'); a = np.asarray(im).astype(int); art = art_mask(a); H, W = art.shape
    ys = emptiest(art.sum(1), H // 3, 2 * H // 3)
    out = []
    for y0, y1 in ((0, ys), (ys, H)):
        cols = art[y0:y1].sum(0)
        x1 = emptiest(cols, W // 3 - W // 8, W // 3 + W // 8); x2 = emptiest(cols, 2 * W // 3 - W // 8, 2 * W // 3 + W // 8)
        for x0, xe in ((0, x1), (x1, x2), (x2, W)):
            out.append(im.crop((x0, y0, xe, y1)))
    return out

def main():
    if len(sys.argv) != 8:
        print('usage: cut_gear_icons.py sheet.png id1 .. id6'); sys.exit(2)
    sheet, ids = sys.argv[1], sys.argv[2:]
    with tempfile.TemporaryDirectory() as tmp:
        for cid, cell in zip(ids, cells(sheet)):
            src, keyed = os.path.join(tmp, cid + '.png'), os.path.join(tmp, cid + '-keyed.png')
            cell.save(src)
            subprocess.run([sys.executable, os.path.join(ROOT, 'tools/key_object.py'), src, keyed, '--max=512', '--clear-enclosed'],
                           check=True, stdout=subprocess.DEVNULL)
            k = Image.open(keyed).convert('RGBA'); bb = k.getbbox(); k = k.crop(bb)
            s = ICON_ART / max(k.size); k = k.resize((max(1, round(k.width * s)), max(1, round(k.height * s))), Image.LANCZOS)
            out = Image.new('RGBA', (ICON, ICON), (0, 0, 0, 0)); out.paste(k, ((ICON - k.width) // 2, (ICON - k.height) // 2), k)
            dst = os.path.join(ROOT, 'assets/items/gear', cid + '.png'); out.save(dst, optimize=True)
            print('%s: %dx%d art -> %s' % (cid, k.width, k.height, os.path.relpath(dst, ROOT)))

if __name__ == '__main__':
    main()
