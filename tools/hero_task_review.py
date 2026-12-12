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


def measure(a, b):
    A, B = (np.asarray(x).astype(int) for x in (a, b))
    changed = np.abs(A - B).max(2) > 40
    band = np.zeros_like(changed); band[WAIST[0]:WAIST[1]] = True
    outside = int((changed & ~ndimage.binary_dilation(band, iterations=0 or 1)).sum())
    to_rgba = lambda x: np.dstack([np.asarray(x.resize((256, 256), Image.LANCZOS)), np.full((256, 256), 255)]).astype(int)
    ko, ke = H.khaki(to_rgba(a)), H.khaki(to_rgba(b))
    ko[:H.YMIN] = ke[:H.YMIN] = False
    iou = (ko & ke).sum() / max(1, (ko | ke).sum())
    extra = int((ke & ~ndimage.binary_dilation(ko, iterations=2)).sum())
    return outside, float(iou), extra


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
        outside, iou, extra = measure(a, b)
        ok = iou >= H.MIN_IOU and extra <= H.MAX_EXTRA  # Round 715: a new drawing, so changes elsewhere are expected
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
        lines = [f'legs vs original: {iou:.2f} (need {H.MIN_IOU})', f'trouser outside legs: {extra}px (max {H.MAX_EXTRA})',
                 f'differs from the guide outside the waist: {outside}px', 'Claude: ' + ('looks right' if ok else 'REDO'),
                 'owner: ' + sign.get(str(i + 1), 'not signed off yet')]
        for j, t in enumerate(lines):
            dr.text((x + 12, 698 + j * 11), t, fill=(230, 230, 230))
    page.save(out)
    print('wrote', out)


if __name__ == '__main__':
    main()
