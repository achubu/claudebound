'use strict';
// Round 583 (owner: "sky isles is too pink, i want it to be more blue and cool steel and vibrant but not pink or purple";
// "some of the art didnt have the green background cut out properly"). Round 841: the Sky Isles' art is the owner's white,
// silver and sapphire sheets (assets/environment/sky-gen/src/v2/, cut on magenta and green; no recolouring any more):
//  1. no picture is pink or purple: under 3% of its strongly coloured pixels have a pink/magenta/violet hue;
//  2. no prop or edge keeps the keying magenta (bright magenta pixels): the magenta sheets' fringe is cleared;
//  3. no edge strip keeps the keying green on its see-through pixels;
//  4. every picture the theme names is in sky-gen (and sky-gen holds nothing else: graphics the game stops using are deleted).
const assert = require('assert'), path = require('path'), { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const py = `
import os, json, numpy as np
from PIL import Image
A='assets/environment/sky-gen'; out={'pink':[], 'magenta':[], 'green':[], 'files':[]}
for dp,_,fs in os.walk(A):
  if '/src' in dp: continue
  for f in fs:
    if not f.endswith('.webp'): continue
    p=os.path.join(dp,f); rel=os.path.relpath(p,A); out['files'].append(rel[:-5]); a=np.asarray(Image.open(p).convert('RGBA')).astype(float)/255
    rgb,al=a[...,:3],a[...,3]; mx,mn=rgb.max(-1),rgb.min(-1); d=mx-mn; s=np.where(mx>0,d/np.maximum(mx,1e-6),0)
    r,g,b=rgb[...,0],rgb[...,1],rgb[...,2]; h=np.zeros_like(mx); nz=d>1e-6
    hr=nz&(mx==r); hg=nz&(mx==g)&~hr; hb=nz&~hr&~hg
    h[hr]=((g-b)[hr]/d[hr])%6; h[hg]=(b-r)[hg]/d[hg]+2; h[hb]=(r-g)[hb]/d[hb]+4; h*=60
    col=(al>0.5)&(s>0.3)&(mx>0.25)
    if col.sum()>200:
      pk=col&(h>=250)&(h<=345); fr=pk.sum()/col.sum()
      if fr>0.03: out['pink'].append([rel, round(float(fr),3)])
    mg=(al>0.15)&(np.minimum(r,b)-g>=0.3)
    if mg.sum()>40: out['magenta'].append([rel, int(mg.sum())])
    if rel.startswith('surfaces/') and 'water' not in rel and 'planter' not in rel:  # (the planters' leaves are green)
      gk=(al>0.15)&(g-np.maximum(r,b)>=0.2)
      if gk.sum()>60: out['green'].append([rel, int(gk.sum())])
print(json.dumps(out))`;
const r = spawnSync('python3', ['-c', py], { cwd: ROOT, encoding: 'utf8' });
assert.strictEqual(r.status, 0, r.stderr);
const o = JSON.parse(r.stdout);
assert.deepStrictEqual(o.pink, [], 'no pink or purple Sky Isles art');
assert.deepStrictEqual(o.magenta, [], 'no keying magenta left in Sky Isles art');
assert.deepStrictEqual(o.green, [], 'no keying green left on the Sky Isles\' edge strips');
process.env.HARNESS_ONLY = '1';
const { run } = require('./expansion.test.cjs');
const named = JSON.parse(run(`(() => { const T = GEN_THEMES.sky, out = new Set();
  for (const [slot, ns] of Object.entries(T.tdArt)) for (const n of ns) out.add(genWith('sky', () => cityArtPath(slot, n)));
  for (const v of Object.values(T.tex)) out.add(v); for (const l of T.samePics || []) for (const v of l) out.add(v); return JSON.stringify([...out]); })()`));
const files = new Set(o.files), missing = named.filter(n => !files.has(n)), extra = [...files].filter(f => !named.includes(f));
assert.deepStrictEqual(missing, [], 'every picture the Sky Isles name is on disk');
assert.deepStrictEqual(extra, [], 'sky-gen holds only pictures the Sky Isles use');
console.log('sky-art ok: ' + files.size + ' pictures');
