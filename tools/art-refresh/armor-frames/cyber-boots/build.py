"""Run from repo root: python tools/art-refresh/armor-frames/cyber-boots/build.py <approved pants overlay.png>"""
from pathlib import Path
import sys
from PIL import Image
import numpy as np
from scipy import ndimage as d
sys.path.insert(0,'tools')
import armor_frames as af
p=Path(__file__).resolve().parent
src=Image.open(p/'design.png').convert('RGBA');w,h=src.size
refs=[]
for lo,hi in [(0,.26),(.26,.75),(.75,1)]:
 im=src.crop((int(lo*w),0,int(hi*w),h));im=im.crop(im.getchannel('A').point(lambda v:255 if v>128 else 0).getbbox());refs.append(np.asarray(im.resize((240,160),Image.Resampling.LANCZOS)))
centers=[
(45,116,81,116),(49,95,69,116),(51,90,69,116),(52,116,73,86),(51,99,68,102),(49,116,71,85),(51,90,71,116),(52,99,68,116),(52,102,69,90),
(44,115,75,117),(19,114,93,114),(38,118,96,109),(62,117,89,109),(18,104,117,116),(20,114,105,115),(36,117,101,98),(52,117,91,102),(12,107,108,117),
(54,117,79,117),(23,111,111,112),(21,112,103,117),(39,103,66,117),(54,118,89,97),(20,111,113,114),(18,111,105,117),(40,102,76,118),(32,118,89,89),
(42,114,88,114),(53,83,77,115),(54,92,76,115),(63,114,81,94),(63,117,81,62),(58,80,77,116),(58,91,78,116),(62,116,81,88),(61,117,81,74)]
Y,X=np.indices((256,256));hero=af.hero().astype('uint8');pants=np.array(Image.open(sys.argv[1]))
for n,(x,y,u,v) in enumerate(centers):
 t=af.cell(hero,n+1);R,G,B,A=t.astype(float).transpose(2,0,1);cloth=af.cell(pants,n+1)[...,3]>100
 seeds=[];coords=[(x+64,y+119),(u+64,v+119)]
 for cx,cy in coords:
  brown=(R>40)&(G<R*.696)&(B<R*.46)&(G>B)&(A>100)&(((X-cx)/29)**2+((Y-cy)/17)**2<1)&~cloth
  other=coords[1-len(seeds)];brown &= ((X-cx)**2+(Y-cy)**2)<=((X-other[0])**2+(Y-other[1])**2)
  assert brown.any();seeds.append(brown)
 ds=np.array([d.distance_transform_edt(~s) for s in seeds]);out=np.zeros_like(t)
 for i in range(2):
  cx,cy=coords[i];m=(ds[i]<=ds[1-i])&(A>0)&((ds[i]<2.1)|((ds[i]<8)&(R<65)&(G<48)&(B<45)))&(Y<cy+20)
  m=d.binary_fill_holes(m&~cloth)&~cloth&(A>0);yy,xx=np.where(m);l,r=xx.min(),xx.max();ref=refs[(0,1,1,2)[n//9]];ref=ref[:,::-1] if n//9==2 else ref
  bounds=[np.flatnonzero(m[:,c]) for c in range(l,r+1)];avail=np.array([j for j,b in enumerate(bounds) if len(b)])
  top,bot=[d.gaussian_filter1d(np.interp(np.arange(len(bounds)),avail,[bounds[j][k] for j in avail]),1.3) for k in (0,-1)]
  for col in range(l,r+1):
   rows=np.flatnonzero(m[:,col])
   if not len(rows):continue
   sx=round(5+229*(col-l)/max(1,r-l));sy=np.flatnonzero(ref[:,sx,3]>110)
   if not len(sy):continue
   sy=np.clip(sy[0]+(sy[-1]-sy[0])*(rows-top[col-l])/max(1,bot[col-l]-top[col-l]),sy[0],sy[-1]).astype(int)
   out[rows,col,:3]=ref[sy,sx,:3];out[rows,col,3]=A[rows,col]
   sole=(rows>top[col-l]+.65*(bot[col-l]-top[col-l]))&(R[rows,col]<41)&(G[rows,col]<33)&(B[rows,col]<34)
   out[rows[sole],col,:3]=(t[rows[sole],col,:3]*.88).astype('uint8')
 assert not out[cloth,3].any()
 Image.fromarray(out).save(p/f'frame-{n+1:02}.png')
ov=af.overlay('cyber-boots');ov.save(p/'overlay.png');af.preview('cyber-boots',str(p/'proofs'))
base=Image.fromarray(hero);outfit=base.copy()
for garment in (Image.fromarray(pants),ov,Image.open('assets/characters/looks/cyber-chest/overlay.png')):outfit.alpha_composite(garment)
outfit.resize((756,336),Image.Resampling.LANCZOS).save(p/'proofs/outfit-84.png')
o=Image.new('RGB',(1440,624),'#505866');sheet=Image.open(p/'proofs/sheet.png')
for r in range(4):
 for c in range(9):
  box=(256*c+48,256*r+178,256*c+208,256*r+256)
  for i,im in enumerate((base,sheet)):
   tile=im.crop(box);o.paste(tile,(c*160,(2*r+i)*78),tile)
o.save(p/'proofs/feet-review.webp',lossless=True)
