// Round 703: tools/gear_place.py places whole gear pictures (turned, one size per view) so they cover the hero.
// The live cyber-boots are its output: re-rendering the saved placement gives the same overlay, the hero's shoe is
// covered in every frame, and the Aetherlink gauntlet is never painted over.
const { execFileSync } = require('child_process');
const path = require('path');
const fs = require('fs');
const os = require('os');
const root = path.join(__dirname, '..');
const out = fs.mkdtempSync(path.join(os.tmpdir(), 'gear-place-'));
const py = `
import sys, json, numpy as np
sys.path.insert(0, 'tools')
from PIL import Image
import gear_place as g
spec = json.load(open('tools/gear-place/cyber-boots.json'))
art = g.load_art('tools/gear-art/cyber-boots')
ov = g.render(spec, art)
live = np.asarray(Image.open('assets/characters/looks/cyber-boots/overlay.png').convert('RGBA')).astype(int)
new = np.asarray(ov).astype(int)
diff = int((np.abs(new - live).max(axis=2) > 2).sum())
shoe = g.cover_target(spec.get('target', 'shoe'), spec.get('ymin', 170))
showing = int((shoe & (new[..., 3] < 128)).sum())
per = [int((shoe & (new[..., 3] < 128))[r*256:(r+1)*256, c*256:(c+1)*256].sum()) for r in range(4) for c in range(9)]
gl = np.asarray(Image.open(str(g.GAUNTLET)).convert('RGBA').getchannel('A')) > 0
on_gauntlet = int((gl & (new[..., 3] > 0)).sum())
# Whole pictures: no part-transparent smear inside the piece (only its rim is soft).
a = new[..., 3]
soft = int(((a > 0) & (a < 200)).sum()); solid = int((a >= 200).sum())
# Round 704 (owner: resize the shoes instead of cutting them): one size per view, no per-part sizes, nothing cut,
# and no frame's boots reach the cell's edge (they would be cut off there).
sized = sum(1 for fr in spec['frames'] for p in fr if 'size' in p or 'cut' in p)
# Round 706 (owner: match the soles, distort to fit, cut at the edge of the pants): the boots stop at the trouser hem.
from scipy import ndimage
pants = g.under_mask('pants') & ~ndimage.binary_dilation(shoe, iterations=3)  # the hem seam may overlap by 2px
on_pants = int((pants & (new[..., 3] > 128)).sum())
under = spec.get('under')
warped = sum(1 for fr in spec['frames'] for p in fr if p.get('warp'))
edge = 0
for r in range(4):
    for c in range(9):
        A = a[r*256:(r+1)*256, c*256:(c+1)*256] > 0
        edge += int(A[0].any() or A[-1].any() or A[:, 0].any() or A[:, -1].any())
# Round 705: a stretched and leaned picture is one smooth transform: its anchor stays put and its edge stays crisp.
im, ax, ay = g.place(art['side'], spec['anchor']['side'], 0.42, 0, False, 1.15, 0.85, 8)
im0, ax0, ay0 = g.place(art['side'], spec['anchor']['side'], 0.42, 0, False)
sa = np.asarray(im.getchannel('A')).astype(int)
stretch_soft = int(((sa > 0) & (sa < 200)).sum()) / max(1, int((sa >= 200).sum()))
stretch_w = im.getbbox()[2] - im.getbbox()[0]
print_extra = dict(on_pants=on_pants, under=under, warped=warped, stretch_soft=stretch_soft, anchor_dy=abs(ay - ay0 * 0.85), widened=stretch_w > im0.width)
print(json.dumps(dict(**print_extra, diff=diff, showing=showing, worst=max(per), on_gauntlet=on_gauntlet, soft_share=soft / max(1, solid),
                      sized=sized, edge=edge)))
`;
const r = JSON.parse(execFileSync('python3', ['-c', py], { cwd: root }).toString());
let fail = 0;
const check = (ok, msg) => { if (!ok) { fail++; console.error('FAIL', msg); } else console.log('ok', msg); };
check(r.diff < 50, `the saved placement re-renders the live boots (${r.diff} pixels differ)`);
check(r.showing <= 40 && r.worst <= 15, `the hero's foot (shoe and bare ankle) is covered (${r.showing} pixels show in all 36 frames, at most ${r.worst} in one)`);
check(r.sized === 0, `one size per view, no part resized or cut on its own (${r.sized})`);
check(r.edge === 0, `no frame's boots touch the cell's edge (${r.edge} frames do)`);
check(r.widened && r.anchor_dy < 1.5, 'a stretched part widens and keeps its anchor (the sole) where it was');
check(r.stretch_soft < 0.2, `a stretched, leaned picture keeps a crisp edge (${(r.stretch_soft * 100).toFixed(1)}% soft)`);
check(r.under === 'pants' && r.on_pants === 0, `the boots go under the trousers, cut at the hem (${r.on_pants} pixels on the trousers past the 2px seam)`);
check(r.warped >= 60, `each boot is bent to the hero's own foot (${r.warped} parts)`);
check(r.on_gauntlet === 0, 'the boots never paint over the gauntlet');
check(r.soft_share < 0.32, `crisp pictures, soft only at the rim (shoe-sized pieces have more rim for their size) (${(r.soft_share * 100).toFixed(1)}% part-transparent)`);
fs.rmSync(out, { recursive: true, force: true });
if (fail) process.exit(1);
console.log('gear-place: all checks passed');
