#!/usr/bin/env python3
"""The owner's review picture for one base-hero task (Rounds 713-714).

    python3 tools/hero_task_review.py <task 1-6> [out.png]

Reads tools/hero-sheets/r712/in-<task>.png (six of the original hero's frames, 3x2, 1536x1024) and out-<task>.png
(ChatGPT's edit). Draws the frames numbered 1 to 6: each number shows the original above the edit, the whole figure and the
waist and hips enlarged, with Claude's measures under it (the legs against the original, tools/hero_hips_check.py, and the
pixels changed outside the waist band). Owner (Round 714): "I'll need to sign off on each": a frame goes into the game only
once the owner has signed off on it, by its number; approvals are kept in tools/hero-sheets/r712/signoff.json.
"""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'tools'))
import hero_hips_check as H

DIR = os.path.join(ROOT, 'tools/hero-sheets/r712')
CELL = 512  # a frame in the 2x input images
WAIST = (190, 330)  # rows (in the 2x frame) of the waist band the edit may change: belt, pouch, cable


def cells(path):
    im = Image.open(path).convert('RGB')
    if im.size != (1536, 1024):
        im = im.resize((1536, 1024), Image.LANCZOS)
    return [im.crop(((i % 3) * CELL, (i // 3) * CELL, (i % 3 + 1) * CELL, (i // 3 + 1) * CELL)) for i in range(6)]


POSE_TOL = 4  # px in the 2x frame (2px at game size) for the head top, feet and centre


def figure(im):
    A = np.asarray(im).astype(int)
    return ~((A[..., 0] > 200) & (A[..., 1] < 90) & (A[..., 2] > 200))


def measure(a, b):
    """Round 718 (owner: the new hero is a new drawing): the pose must stay where the guide has it (head top, feet, centre),
    in 2x pixels; the trouser shape is no longer judged against the original's (gear is drawn on the new hero)."""
    fa, fb = figure(a), figure(b)
    ya, yb = np.where(fa.any(1))[0], np.where(fb.any(1))[0]
    xa, xb = np.where(fa.any(0))[0], np.where(fb.any(0))[0]
    head, feet = int(yb.min() - ya.min()), int(yb.max() - ya.max())
    centre = int((xb.min() + xb.max()) // 2 - (xa.min() + xa.max()) // 2)
    B = np.asarray(b).astype(int)
    navy = (B[..., 2] > B[..., 0] + 15) & (B[..., 2] > 60)
    rows = np.where(navy.sum(1) > 20)[0]
    waist = int(rows.max()) if len(rows) else -1
    return head, feet, centre, waist


def main():
    task = int(sys.argv[1])
    out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(DIR, f'review-{task}.png')
    src, new = cells(os.path.join(DIR, f'in-{task}.png')), cells(os.path.join(DIR, f'out-{task}.png'))
    sign = {}
    sp = os.path.join(DIR, 'signoff.json')
    if os.path.isfile(sp):
        sign = json.load(open(sp)).get(str(task), {})
    W, Hh = 6 * 340, 760
    page = Image.new('RGB', (W, Hh), (34, 36, 44))
    dr = ImageDraw.Draw(page)
    for i in range(6):
        x = i * 340
        a, b = src[i], new[i]
        head, feet, centre, waist = measure(a, b)
        ok = max(abs(head), abs(feet), abs(centre)) <= POSE_TOL
        dr.rectangle((x + 4, 4, x + 335, Hh - 4), outline=(70, 200, 110) if ok else (255, 70, 70), width=3)
        try:
            big = ImageFont.load_default(size=26)
        except TypeError:
            big = None
        page.paste((34, 36, 44), (x + 6, 6, x + 334, 30))
        dr.text((x + 14, 2), f'{i + 1}', fill=(255, 255, 255), font=big)
        dr.text((x + 46, 12), f'task {task}, frame {i + 1}', fill=(200, 200, 200))
        for k, im in enumerate((a, b)):
            page.paste(im.resize((160, 160), Image.LANCZOS), (x + 10 + k * 165, 34))
            page.paste(im.crop((128, WAIST[0] - 40, 384, WAIST[1] + 60)).resize((160, 150), Image.LANCZOS), (x + 10 + k * 165, 200))
            dr.text((x + 12 + k * 165, 354), 'original' if k == 0 else 'edit', fill=(200, 200, 200))
        page.paste(b.resize((320, 320), Image.LANCZOS), (x + 10, 372))
        lines = [f'pose vs guide (2x px): head {head:+d}, feet {feet:+d}, centre {centre:+d}', f'(allowed {POSE_TOL} each)',
                 f'waistline at row {waist} of 512', 'Claude: ' + ('pose in place' if ok else 'pose moved: REDO'),
                 'owner: ' + sign.get(str(i + 1), 'not signed off yet')]
        for j, t in enumerate(lines):
            dr.text((x + 12, 698 + j * 11), t, fill=(230, 230, 230))
    page.save(out)
    print('wrote', out)


if __name__ == '__main__':
    main()
