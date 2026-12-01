#!/usr/bin/env python3
"""Round 604: armour added to the hero one frame at a time with Gemini (owner: "start adding armor 1 frame at a time with gemini").

The owner gives Gemini one frame of `assets/characters/protagonist-walk9.png` (frames numbered 1-36 row by row: down 1-9, left
10-18, right 19-27, up 28-36; in each row the standing pose, then the 8-step walk), enlarged to 1024 x 1024 on flat green, and
asks it to add the armour. Gemini repaints the frame but keeps the hero's outline, so the armour is cut out by its colours
(gunmetal grey and cyan) inside the shirt's area, with a clean, smoothed outline, and kept on the frame's own cell.

  python3 tools/armor_frames.py frame LOOK N RESULT.jpg      cut the armour out of Gemini's result for frame N
  python3 tools/armor_frames.py source N OUT.png             frame N enlarged to 1024 x 1024 on green, to send to Gemini
  python3 tools/armor_frames.py preview LOOK OUT_DIR         the frames done so far on the hero: sheet, strips, walk GIFs
  python3 tools/armor_frames.py build LOOK OUT_DIR           all 36 done: OUT_DIR/overlay.png for tools/hero_look_add.py

Frames are kept in tools/art-refresh/armor-frames/<look>/frame-NN.png (one 256px cell each, transparent outside the armour).
"""
import os, sys
import numpy as np
from PIL import Image
from scipy.ndimage import binary_dilation, binary_fill_holes, binary_opening, binary_erosion, gaussian_filter, label

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HERO = os.path.join(ROOT, 'assets/characters/protagonist-walk9.png')
WORK = os.path.join(ROOT, 'tools/art-refresh/armor-frames')
CELL, COLS, ROWS = 256, 9, 4
MIN_IOU = 0.94      # Gemini's outline must match the frame's this closely (after lining up), or the armour would sit off the body
SCALES = (0.96, 0.97, 0.98, 0.99, 1.0, 1.01, 1.02, 1.03, 1.04)   # how much larger or smaller Gemini may redraw him
SHIFT = 6           # px: how far off it may redraw him
SMOOTH = 1.2        # px: how much the armour's outline is smoothed (a clean cut, never pixel by pixel)


def hero():
    return np.asarray(Image.open(HERO).convert('RGBA')).astype(np.float32)


def cell(a, n):
    r, c = divmod(n - 1, COLS)
    return a[r * CELL:(r + 1) * CELL, c * CELL:(c + 1) * CELL]


def not_green(q):
    return ~((q[..., 1] > 150) & (q[..., 0] < 120) & (q[..., 2] < 120))


def align(im, orig):
    """Gemini's picture on the frame's cell: it often redraws the hero a few px off or a little larger, so the scale (by one
    factor for both sides: never distorted) and the shift that best fit his outline are found and used"""
    best = (-1, None)
    for sc in SCALES:
        size = round(CELL * sc); g = np.asarray(im.resize((size, size), Image.LANCZOS)).astype(np.float32)
        pad = np.zeros((CELL + 2 * SHIFT + size, CELL + 2 * SHIFT + size, 3), np.float32); pad[..., 1] = 255  # (green round it)
        off = SHIFT + (CELL - size) // 2; pad[off:off + size, off:off + size] = g
        for dy in range(-SHIFT, SHIFT + 1):
            for dx in range(-SHIFT, SHIFT + 1):
                q = pad[SHIFT + dy:SHIFT + dy + CELL, SHIFT + dx:SHIFT + dx + CELL]; m = not_green(q)
                iou = (m & orig).sum() / max(1, (m | orig).sum())
                if iou > best[0]: best = (iou, q)
    return best[1], best[0]


def cut(n, result):
    """the armour from Gemini's picture of frame n, on the frame's 256px cell"""
    o = cell(hero(), n)
    g, iou = align(Image.open(result).convert('RGB'), o[..., 3] > 128)
    body, orig = not_green(g), o[..., 3] > 128
    if iou < MIN_IOU: sys.exit(f'frame {n}: Gemini moved or reshaped the hero (outline overlap {iou:.2f}, needs {MIN_IOU}); ask again')
    mx, mn = g.max(2), g.min(2)
    grey = (mx - mn < 40) & (mx > 25) & (mx < 215)
    cyan = (g[..., 2] > 140) & (g[..., 1] > 120) & (g[..., 0] < 130)
    navy = (o[..., 2] > o[..., 0] + 15) & orig                    # the polo shirt: armour goes over it, and a little past it
    skin = (o[..., 0] > 150) & (o[..., 1] < 160) & (o[..., 2] < 120) & (o.max(2) - o.min(2) > 50)
    m = (grey | cyan) & binary_dilation(navy, iterations=8) & orig & ~skin
    m = binary_fill_holes(binary_opening(m, iterations=1))
    lab, k = label(m)
    if k > 1:
        size = np.bincount(lab.ravel())[1:]; m = np.isin(lab, 1 + np.where(size >= size.max() * .15)[0])
    f = gaussian_filter(m.astype(np.float32), SMOOTH)
    inside = binary_fill_holes(f > .5)
    a = np.clip((f - .5) * 4 + .5, 0, 1) * inside * (o[..., 3] / 255)
    out = np.zeros((CELL, CELL, 4), np.float32); out[..., :3] = g; out[..., 3] = a * 255
    rim = inside & ~binary_erosion(inside); out[rim, :3] *= .45   # a crisp dark outline
    return out, iou


def frames(look):
    d = os.path.join(WORK, look)
    return {int(f[6:8]): os.path.join(d, f) for f in sorted(os.listdir(d)) if f.startswith('frame-')} if os.path.isdir(d) else {}


def overlay(look):
    ov = np.zeros((ROWS * CELL, COLS * CELL, 4), np.uint8)
    for n, p in frames(look).items():
        r, c = divmod(n - 1, COLS); ov[r * CELL:(r + 1) * CELL, c * CELL:(c + 1) * CELL] = np.asarray(Image.open(p).convert('RGBA'))
    return Image.fromarray(ov)


def preview(look, out):
    os.makedirs(out, exist_ok=True)
    sheet = Image.open(HERO).convert('RGBA'); sheet.alpha_composite(overlay(look)); sheet.save(os.path.join(out, 'sheet.png'))
    base = Image.open(HERO).convert('RGBA'); done = set(frames(look))
    for r, view in enumerate(('down', 'left', 'right', 'up')):
        def at(im, c, s): b = Image.new('RGBA', (s, s), (52, 56, 70, 255)); b.alpha_composite(im.crop((c * CELL, r * CELL, (c + 1) * CELL, (r + 1) * CELL)).resize((s, s), Image.LANCZOS)); return b
        strip = Image.new('RGBA', (COLS * 128, 256))
        for c in range(COLS): strip.paste(at(base, c, 128), (c * 128, 0)); strip.paste(at(sheet, c, 128), (c * 128, 128))
        strip.save(os.path.join(out, f'{view}-strip.png'))
        if all(r * COLS + c + 1 in done for c in range(1, COLS)):
            walk = [at(sheet, c, 168).convert('P', palette=Image.ADAPTIVE) for c in range(1, COLS)]
            walk[0].save(os.path.join(out, f'{view}-walk.gif'), save_all=True, append_images=walk[1:], duration=85, loop=0)
    print(f'{look}: {len(done)} of 36 frames done ({", ".join(map(str, sorted(done)))}); preview in {out}')


if __name__ == '__main__':
    a = sys.argv[1:]
    if len(a) == 4 and a[0] == 'frame':
        look, n = a[1], int(a[2])
        import hashlib
        h = hashlib.sha256(open(a[3], 'rb').read()).hexdigest(); src = os.path.join(WORK, look, 'gemini')
        for f in sorted(os.listdir(src)) if os.path.isdir(src) else []:   # (the same picture given for another frame: a mix-up)
            if f != f'frame-{n:02d}.jpg' and not os.path.samefile(os.path.join(src, f), a[3]) and hashlib.sha256(open(os.path.join(src, f), 'rb').read()).hexdigest() == h:
                sys.exit(f'{look}: this picture is already {f}; frame {n} needs its own')
        out, iou = cut(n, a[3])
        os.makedirs(os.path.join(WORK, look), exist_ok=True)
        Image.fromarray(out.clip(0, 255).astype(np.uint8)).save(os.path.join(WORK, look, f'frame-{n:02d}.png'))
        print(f'{look}: frame {n} cut (outline overlap {iou:.3f}, {int((out[..., 3] > 128).sum())} px of armour)')
    elif len(a) == 3 and a[0] == 'source':
        n = int(a[1]); g = Image.new('RGBA', (CELL, CELL), (0, 255, 0, 255)); g.alpha_composite(Image.fromarray(cell(hero(), n).astype(np.uint8)))
        g.convert('RGB').resize((1024, 1024), Image.LANCZOS).save(a[2]); print('wrote', a[2])
    elif len(a) == 3 and a[0] == 'preview': preview(a[1], a[2])
    elif len(a) == 3 and a[0] == 'build':
        missing = [n for n in range(1, 37) if n not in frames(a[1])]
        if missing: sys.exit(f'{a[1]}: frames still to do: {missing}')
        os.makedirs(a[2], exist_ok=True); overlay(a[1]).save(os.path.join(a[2], 'overlay.png')); print('wrote', os.path.join(a[2], 'overlay.png'))
    else: sys.exit(__doc__)
