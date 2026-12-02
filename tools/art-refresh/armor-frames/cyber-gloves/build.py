"""Run from the repository root. Fit the same short glove to each visible hand."""
import sys,io,json,zipfile
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as d
sys.path.insert(0,'tools')
import armor_frames as af
p=Path(__file__).resolve().parent
with zipfile.ZipFile('tools/art-refresh/wearable/cyber-gloves-preparation/Gloves-Preparation.zip') as z:
 rois=json.loads(z.read('hand-regions.json'));mask=np.array(Image.open(io.BytesIO(z.read('hands-mask.png'))).convert('L'))
# Far fingertips visible behind the wristband in the rear passing poses.
for col in (1,4,8):rois[3][col].append((158,116,181,143))
rois[2][7].append((147,121,164,145))
src=Image.open(p/'design.png').convert('RGBA');w,h=src.size;refs=[]
for j in range(3):
 im=src.crop((w*j//3,0,w*(j+1)//3,h));im=im.crop(im.getchannel('A').point(lambda a:255 if a>120 else 0).getbbox())
 refs.append(np.array(im.resize((64,64),Image.Resampling.LANCZOS)))
hero=af.hero().astype('uint8');Y,X=np.indices((256,256))
for n in range(36):
 r,c=divmod(n,9);t=af.cell(hero,n+1);R,G,B,A=t.astype(float).transpose(2,0,1)
 out=np.zeros_like(t)
 for x,y,x2,y2 in rois[r][c]:
  allowed=(af.cell(mask,n+1)>0)&(X>=x)&(X<x2)&(Y>=y)&(Y<y2)&(A>180)&(R>1.32*G)&(G>1.2*B)&(G>63)&(R>130)
  lab,k=d.label(allowed)
  if not k:continue
  m=lab==np.argmax(np.bincount(lab.ravel())[1:])+1
  yy,xx=np.where(m);cx=xx.mean();cy=yy.mean()
  # Infer the wrist edge from nearby wristband/device pigments; fallback to top.
  nearby=(d.distance_transform_edt(~m)<9)&(~m)&(Y<cy+1)&(A>200)
  device=nearby&(((B>R+18)&(B>G*.88))|((B>105)&(G>100)&(R<G*.83)))
  wy,wx=np.where(device);vx,vy=(cx-wx.mean(),cy-wy.mean()) if wx.size>4 else (0.,1.)
  vy=max(1.4,vy);length=np.hypot(vx,vy);vx/=length;vy/=length
  along=(X-cx)*vx+(Y-cy)*vy;across=(X-cx)*vy-(Y-cy)*vx
  def norm(a):return np.clip((a-a[m].min())/max(1,np.ptp(a[m])),0,1)
  v=norm(along);u=norm(across);q=np.clip((v-.035)/.70,0,1)
  ref=refs[1 if r in (1,2) else (0 if r==0 else 2)]
  if cx<128:u=1-u
  # Supersampled atlas lookup using prefiltered area samples for the tiny sprite.
  tex=np.array(Image.fromarray(ref).resize((max(7,int(np.ptp(across[m]))),max(8,int(np.ptp(along[m])*.70))),Image.Resampling.LANCZOS))
  sample=tex[np.rint(q*(len(tex)-1)).astype(int),np.rint(u*(tex.shape[1]-1)).astype(int)]
  alpha=np.clip((v-.02)*20,0,1)*np.clip((.76-v)*20,0,1)*sample[...,3]*m
  use=alpha>0;out[use,:3]=sample[use,:3];out[use,3]=alpha[use].astype('uint8')
  assert not out[(v>.78)&m,3].any()
 assert np.count_nonzero(out[...,3]>127)>=40
 Image.fromarray(out).save(p/f'frame-{n+1:02}.png')
af.overlay('cyber-gloves').save(p/'overlay.png');af.preview('cyber-gloves',str(p/'proofs'))
sheet=Image.open(p/'proofs/sheet.png');sheet.resize((756,336),Image.Resampling.LANCZOS).save(p/'proofs/sheet-84.png')
o=Image.new('RGB',(1296,560),'#505866');base=Image.fromarray(hero)
for r in range(4):
 for c in range(9):
  for j,im in enumerate((base,sheet)):
   b=im.crop((c*256+56,r*256+108,c*256+200,r*256+178));o.paste(b,(c*144,(2*r+j)*70),b)
o.save(p/'proofs/hand-comparison.webp',lossless=True)
