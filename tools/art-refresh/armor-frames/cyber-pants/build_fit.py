"""Run from repository root; keep the original hero's foreground utility gear."""
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import binary_dilation
import sys
sys.path.insert(0,'tools')
import armor_frames as af
p=Path(__file__).resolve().parent
def load(path):return np.asarray(Image.open(path).convert('RGBA'))
a=load('assets/characters/protagonist-walk9.png')
b=load('assets/characters/protagonist-walk9-base.png')
o=load('tools/art-refresh/wearable/cyber-pants/overlay.png').copy()
for n in range(1,37):
 t=af.cell(a,n);u=af.cell(b,n);v=af.cell(o,n)
 diff=np.max(np.abs(t.astype(int)-u.astype(int)),axis=2)>3
 y=np.indices(diff.shape)[0]
 protect=binary_dilation(diff & (y>96)&(y<189),iterations=1)
 v[protect]=0;v[...,3]=np.minimum(v[...,3],t[...,3]);v[v[...,3]==0]=0
 Image.fromarray(v).save(p/f'frame-{n:02}.png')
Image.fromarray(o).save(p/'overlay.png')
af.preview('cyber-pants',str(p/'proofs'))
im=Image.open(p/'proofs/sheet.png');im.resize((756,336),Image.Resampling.LANCZOS).save(p/'proofs/sheet-84.png')
