'use strict';
// Round 843 (owner: "techno future vibes with high tech ruins and also sprawling podlike city"): Elaris's art is the owner's
// eight sheets on magenta (assets/environment/wilds-gen/src/v2/, tools/art-refresh/elaris-v2/prompts.md):
//  1. no prop or edge keeps the keying magenta (bright magenta pixels);
//  2. every picture the theme names is in wilds-gen (and wilds-gen holds nothing else: graphics the game stops using are deleted).
const assert = require('assert'), path = require('path'), { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const py = `
import os, json, numpy as np
from PIL import Image
A='assets/environment/wilds-gen'; out={'pink':[], 'magenta':[], 'green':[], 'files':[]}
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
assert.deepStrictEqual(o.magenta, [], 'no keying magenta left in Elaris art');
process.env.HARNESS_ONLY = '1';
const { run } = require('./expansion.test.cjs');
const named = JSON.parse(run(`(() => { const T = GEN_THEMES.wilds, out = new Set();
  for (const [slot, ns] of Object.entries(T.tdArt)) for (const n of ns) out.add(genWith('wilds', () => cityArtPath(slot, n)));
  for (const v of Object.values(T.tex)) out.add(v); for (const l of T.samePics || []) for (const v of l) out.add(v); return JSON.stringify([...out]); })()`));
const files = new Set(o.files), missing = named.filter(n => !files.has(n)), extra = [...files].filter(f => !named.includes(f));
assert.deepStrictEqual(missing, [], 'every picture Elaris names is on disk');
assert.deepStrictEqual(extra, [], 'wilds-gen holds only pictures Elaris uses');
console.log('elaris-art ok: ' + files.size + ' pictures');
