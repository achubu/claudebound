// Round 709: the live cyber-boots are lifted from ChatGPT's 36-frame gear sheets (tools/gear-sheets/cyber-boots/) by
// tools/gear_sheet_lift.py. Re-lifting gives the live overlay; the hero's foot is covered in every frame; nothing is taken
// above the knee (never the head), from the trousers ChatGPT drew over the boot tops, or over the gauntlet; no magenta.
const { execFileSync } = require('child_process');
const path = require('path');
const root = path.join(__dirname, '..');
const py = `
import sys, json, numpy as np
sys.path.insert(0, 'tools')
from PIL import Image
import gear_sheet_lift as L, gear_place as g
from scipy import ndimage
img, stats = L.lift('cyber-boots', 140, 40, False, 'foot')
new = np.asarray(img).astype(int)
live = np.asarray(Image.open('assets/characters/looks/cyber-boots/overlay.png').convert('RGBA')).astype(int)
diff = int((np.abs(new - live).max(axis=2) > 2).sum())
a = new[..., 3] > 0
foot = g.cover_target('foot', 140)
showing = int((foot & ~a).sum())
ys = np.arange(a.shape[0])[:, None] % 256
high = int((a & (ys < 140)).sum())
gl = np.asarray(Image.open(str(g.GAUNTLET)).convert('RGBA').getchannel('A')) > 0
pants = g.under_mask('pants') & ~ndimage.binary_dilation(foot, iterations=3)
hero = np.asarray(Image.open(str(g.HERO)).convert('RGBA')).astype(int)
# pixels taken where the hero is trousers and ChatGPT left them as they were (the boot top goes under the hem)
same = (np.abs(new[..., :3] - hero[..., :3]).max(2) <= 12)
on_pants = int((pants & a & same).sum())
r, gg, b = new[..., 0], new[..., 1], new[..., 2]
magenta = int((a & (np.minimum(r - gg, b - gg) > 60)).sum())
frames = sum(1 for rr in range(4) for c in range(9) if a[rr*256:(rr+1)*256, c*256:(c+1)*256].sum() > 500)
edge = sum(1 for rr in range(4) for c in range(9) if (lambda A: A[0].any() or A[-1].any() or A[:, 0].any() or A[:, -1].any())(a[rr*256:(rr+1)*256, c*256:(c+1)*256]))
print(json.dumps(dict(diff=diff, showing=showing, high=high, on_gauntlet=int((gl & a).sum()), on_pants=on_pants, magenta=magenta, frames=frames, edge=edge)))
`;
const r = JSON.parse(execFileSync('python3', ['-c', py], { cwd: root }).toString());
let fail = 0;
const check = (ok, msg) => { if (!ok) { fail++; console.error('FAIL', msg); } else console.log('ok', msg); };
check(r.diff < 50, `re-lifting the sheets gives the live boots (${r.diff} pixels differ)`);
check(r.frames === 36, `a boot in all 36 frames (${r.frames})`);
check(r.showing === 0, `the hero's foot is covered in every frame (${r.showing} pixels show)`);
check(r.high === 0, `nothing taken above the knee line (${r.high})`);
check(r.on_gauntlet === 0, `nothing over the gauntlet (${r.on_gauntlet})`);
check(r.on_pants < 40, `the trousers ChatGPT left over the boot tops are not taken (${r.on_pants})`);
check(r.magenta === 0, `no magenta fringe (${r.magenta})`);
check(r.edge === 0, `no frame's boots touch the cell's edge (${r.edge})`);
if (fail) process.exit(1);
console.log('gear-sheet-lift: all checks passed');
