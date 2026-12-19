#!/usr/bin/env python3
"""Line up ChatGPT's generated gear sheets with the game's frames (Round 786).

ChatGPT's generator makes a picture at its own size, with a shaded magenta background. Asking for it back "at the input's size,
every frame where it was" made him key it and paste it onto the input sheet, and wherever the key took his dark fabric away
the input's old clothes showed through (Round 785, the pants' side and back). So he now uploads the generated picture exactly as
it is (tools/gear-sheets/<look>/gen-<n>.png) and this lines each frame up here: one uniform scale and a shift per frame, fitted
so the parts he leaves alone (the head and shirt above the piece) match the game's frame. Nothing is pasted onto the input.
"""
import numpy as np
from PIL import Image
from scipy import ndimage

MAG = np.array((255, 0, 255))


def background(a):
    """magenta and the darker or lighter magentas of a generator's shaded background"""
    r, g, b = a[..., 0].astype(int), a[..., 1].astype(int), a[..., 2].astype(int)
    return (r - g > 90) & (b - g > 90) & (np.abs(r - b) < 90)


def figure(a, min_part=200):
    m = ~background(a)
    lab, n = ndimage.label(m)
    if not n:
        return m
    sz = ndimage.sum(m, lab, range(1, n + 1))
    return np.isin(lab, 1 + np.where(sz >= min_part)[0])


def split(gen, n_frames, cols=3):
    """a generated sheet's frames, cols across, in reading order (the grid is the sheet divided evenly)"""
    rows = -(-n_frames // cols)
    h, w = gen.shape[0] / rows, gen.shape[1] / cols
    return [gen[int(r * h):int((r + 1) * h), int(c * w):int((c + 1) * w)] for r in range(rows) for c in range(cols)][:n_frames]


def register(gen, ref, top_frac=0.45, band=None):
    """gen: one generated frame (any size), ref: the game's 384x512 frame. Returns (frame, error, scale, dy, dx): gen scaled by
    one factor and shifted onto ref's cell, its background turned to flat magenta. Fitted on the rows outside the piece's band
    when one is given (Round 787: a chest piece covers the shirt, so the head and legs line it up), else on the top_frac above"""
    gm, rm = figure(gen), figure(ref)
    gy, gx = np.nonzero(gm); ry, rx = np.nonzero(rm)
    if not len(gy) or not len(ry):
        raise ValueError('no figure in a frame')
    rows = np.zeros(ref.shape[0], bool)
    if band is None:
        rows[:int(ry.min() + (ry.max() - ry.min()) * top_frac)] = True  # the head and shirt: what the piece leaves alone
    else:
        k = ref.shape[0] / 512
        rows[:int(band[0] * k)] = True; rows[int(band[1] * k):] = True
    s0 = (ry.max() - ry.min()) / (gy.max() - gy.min())
    flat = np.where(gm[..., None], gen, MAG).astype(np.uint8)
    best = None
    for s in np.linspace(s0 * 0.95, s0 * 1.05, 11):
        H, W = max(1, round(gen.shape[0] * s)), max(1, round(gen.shape[1] * s))
        g = np.asarray(Image.fromarray(flat).resize((W, H), Image.LANCZOS)).astype(int)
        f = figure(g.astype(np.uint8)); yy, xx = np.nonzero(f)
        hx = int(np.median(xx[yy < yy.min() + 60])); rhx = int(np.median(rx[ry < ry.min() + 60]))
        dy0, dx0 = ry.min() - yy.min(), rhx - hx
        for dy in range(dy0 - 4, dy0 + 5):
            for dx in range(dx0 - 8, dx0 + 9):
                out = np.empty(ref.shape, int); out[:] = MAG
                y0, x0 = max(dy, 0), max(dx, 0); y1, x1 = min(ref.shape[0], dy + H), min(ref.shape[1], dx + W)
                if y1 <= y0 or x1 <= x0:
                    continue
                out[y0:y1, x0:x1] = g[y0 - dy:y1 - dy, x0 - dx:x1 - dx]
                err = np.abs(out[rows] - ref[rows].astype(int)).mean()
                if best is None or err < best[1]:
                    best = (out, err, s, dy, dx)
    out = best[0]
    bg = background(out.astype(np.uint8)); out[bg] = MAG  # (resampling softens the background's edge: flat again)
    return (out,) + best[1:]
