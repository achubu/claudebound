#!/usr/bin/env python3
"""Close-ups of every place an arm swings past the body, for checking ChatGPT's hero frames by eye (Round 763, owner: "there are
always cuts around where the arm swings, we need that fixed permanently").

    python3 tools/hero_join_review.py sheet.png out.png [--cell 384x512]

For each frame it crops the band from the shoulders to mid-thigh (where the arms swing past the shirt and the hips) at twice
its size on the magenta, numbered, so a cut (a straight edge, a missing outline, a magenta notch) is plain to see. Look at it
for every sheet ChatGPT sends, before it goes into the game; send any cut back to him.
"""
import sys
from PIL import Image, ImageDraw

def main():
    a = sys.argv[1:]
    src, out = a[0], a[1]
    cw, ch = 384, 512
    if '--cell' in a:
        cw, ch = map(int, a[a.index('--cell') + 1].split('x'))
    im = Image.open(src).convert('RGB')
    cols, rows = im.width // cw, im.height // ch
    y0, y1 = int(ch * .22), int(ch * .75)        # shoulders to mid-thigh
    tw, th = cw * 2, (y1 - y0) * 2
    sheet = Image.new('RGB', (min(cols * rows, 4) * tw, -(-cols * rows // 4) * th), (255, 255, 255))
    d = ImageDraw.Draw(sheet)
    for k in range(cols * rows):
        x, y = (k % cols) * cw, (k // cols) * ch
        crop = im.crop((x, y + y0, x + cw, y + y1)).resize((tw, th), Image.NEAREST)
        px, py = (k % 4) * tw, (k // 4) * th
        sheet.paste(crop, (px, py))
        d.rectangle((px, py, px + 26, py + 18), fill=(0, 0, 0))
        d.text((px + 5, py + 3), str(k + 1), fill=(255, 255, 255))
    sheet.save(out)
    print('wrote', out)

if __name__ == '__main__':
    main()
