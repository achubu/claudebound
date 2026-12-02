import os,sys
sys.path.insert(0,'tools')
import armor_frames as af
from PIL import Image
import numpy as np
from scipy import ndimage as d
from pathlib import Path
p=Path(af.WORK)/'cyber-chest';atlas=Image.open(p/'sources/design.png');w,h=atlas.size
def maincomp(m):
 a,k=d.label(m);return a==1+np.argmax(np.bincount(a.ravel())[1:])
def extent(m):
 y,x=np.nonzero(m); return [x.min(),y.min(),x.max(),y.max()]
def shirt(a):
 R,G,B,A=a.astype(float).transpose(2,0,1); y=np.indices(R.shape)[0];m=(B>R+12)&(B>G+4)&(A>160)&(y>40)&(y<148);return d.binary_fill_holes(maincomp(d.binary_closing(m,iterations=1)))
for n in range(2,37):
 r,c=divmod(n-1,9);i=r%2;j=r//2
 a=np.asarray(atlas.crop((i*w//2,j*h//2,(i+1)*w//2,(j+1)*h//2)).resize((256,256),Image.Resampling.LANCZOS).convert('RGB')).astype(float)
 R,G,B=a.transpose(2,0,1);Y,X=np.indices(R.shape)
 neutral=(a.max(2)-a.min(2)<45)&(G<230);cyan=(B>135)&(G>115)&(R<G-35); navy=(B>R+9)&(B>G+4)
 m=maincomp((neutral|cyan|navy)&(Y>48)&(Y<136)&(R<230));m=d.binary_fill_holes(m)
 # end plate at belt; trim below contiguous waist where brown pixels predominate
 for y in range(110,138):
  if ((R[y]>G[y]*1.18)&(G[y]>B[y]*1.2)&(X[y]>95)&(X[y]<155)).sum()>17:
   m[y:]=False;break
 t=np.asarray(af.cell(af.hero(),n),dtype=np.uint8);mask=shirt(t);sx,sy,ex,ey=extent(m);tx,ty,ux,uy=extent(mask)
 yy=sy+(Y-ty)*(ey-sy)/max(1,uy-ty);xx=sx+(X-tx)*(ex-sx)/max(1,ux-tx)
 # Retain the original foreground arms and gauntlet exactly, including in crossing poses.
 q=np.stack([d.map_coordinates(v,[yy,xx],order=1,mode='nearest') for v in a.transpose(2,0,1)],2)
 al=d.map_coordinates(m.astype(float),[yy,xx],order=1)*mask
 q=np.dstack((q,al*255)).astype('uint8');q[q[:,:,3]==0]=0
 Image.fromarray(q).save(p/f'frame-{n:02}.png')
