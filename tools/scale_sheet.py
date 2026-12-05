#!/usr/bin/env python3
"""Round 670: draws a scale sheet (tools/scale-sheet.cjs passes the job as JSON on stdin): every picture at its size in the game
(its longer side, room px, x2 for a clear look), each row starting with the hero (60px) and a quest NPC (62px), a line at the
hero's height across each row, labels under each picture."""
import sys, json
from PIL import Image, ImageDraw
job = json.load(sys.stdin); Z = 2  # draw at twice the room size
def fit(path, longer=None, tall=None, frame=None):
    im = Image.open(path).convert('RGBA')
    if frame: im = im.crop((0, 0, im.width // frame, im.width // frame))  # the idle frame, facing the camera (first row)
    bb = im.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox(); im = im.crop(bb) if bb else im
    k = (tall / im.height) if tall else (longer / max(im.size)); return im.resize((max(1, round(im.width * k * Z)), max(1, round(im.height * k * Z))), Image.LANCZOS)
people = [('hero 60px', fit(job['hero'], tall=60, frame=9))] + ([('NPC 62px', fit(job['npc'], tall=62))] if job.get('npc') else [])
pics = [(it['label'] + ' ' + str(it['px']), fit(it['file'], longer=it['px'])) for it in job['items']]
W, PAD, LAB = 1800, 14, 16
rows, row, x = [], [], 0
for lab, im in pics:
    if row and x + im.width + PAD > W - sum(p.width + PAD for _, p in people): rows.append(row); row, x = [], 0
    row.append((lab, im)); x += im.width + PAD
if row: rows.append(row)
heights = [max(im.height for _, im in people + r) + LAB + PAD * 2 for r in rows]
sheet = Image.new('RGB', (W, 40 + sum(heights)), (52, 54, 62)); d = ImageDraw.Draw(sheet); d.text((PAD, 12), 'Scale: ' + job['title'] + ' (x2; hero 60px)', fill=(240, 240, 240))
y = 40
for r, h in zip(rows, heights):
    base = y + h - LAB - PAD; d.line([(0, base - 60 * Z), (W, base - 60 * Z)], fill=(110, 115, 130)); d.line([(0, base), (W, base)], fill=(90, 95, 110))
    x = PAD
    for lab, im in people + r:
        sheet.paste(im, (x, base - im.height), im); d.text((x, base + 3), lab, fill=(220, 220, 200) if lab.startswith(('hero', 'NPC')) else (200, 205, 215)); x += max(im.width, 6 * len(lab)) + PAD
    y += h
sheet.save(job['out']); print('wrote', job['out'])
