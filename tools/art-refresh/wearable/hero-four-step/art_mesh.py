"""Offline triangular deformation of already drawn gear; no runtime dependencies."""
import numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import map_coordinates
def mesh_strip(im,joints,mid=.5,end=1.,width=1.,max_total=None):
 src=np.array(im.convert('RGBA'));h,w=src.shape[:2];P0,P1,P2=map(lambda p:np.array(p,float),joints);d1=P1-P0;d2=P2-P1;total=np.linalg.norm(d1)+np.linalg.norm(d2);scale=(min(total,max_total)if max_total else total)/max(1,end*(h-1))*width
 d1=d1/max(.1,np.linalg.norm(d1));d2=d2/max(.1,np.linalg.norm(d2));uv=[];xy=[];ts=sorted(set([0,.08,.16,mid-.07,mid-.03,mid,mid+.03,mid+.07,(mid+end)/2,end,min(1,end+.04)]))
 for t in ts:
  sy=min(h-1,max(0,t*(h-1)));on=np.where(src[round(sy),:,3]>80)[0]
  if not len(on):on=np.arange(w)
  left=max(0,on.min()-1);right=min(w-1,on.max()+1);cen=(left+right)/2;center=P0+(P1-P0)*(t/mid)if t<=mid else P1+(P2-P1)*((t-mid)/(end-mid));mix=np.clip((t-(mid-.07))/.14,0,1);tangent=d1*(1-mix)+d2*mix;tangent/=max(.1,np.linalg.norm(tangent));normal=np.array([tangent[1],-tangent[0]])
  for sx in(left,right):uv.append([sx,sy]);xy.append(center+normal*(sx-cen)*scale)
 uv=np.array(uv);xy=np.array(xy)*2;out=np.zeros((512,512,4),float)
 for row in range(len(ts)-1):
  for ids in([row*2,row*2+1,row*2+2],[row*2+1,row*2+3,row*2+2]):
   dst=xy[ids];source=uv[ids];matrix=np.vstack([dst.T,np.ones(3)])
   if abs(np.linalg.det(matrix))<.05:continue
   lo=np.maximum(np.floor(dst.min(0)).astype(int),0);hi=np.minimum(np.ceil(dst.max(0)).astype(int)+1,512)
   if(hi<=lo).any():continue
   gy,gx=np.mgrid[lo[1]:hi[1],lo[0]:hi[0]];bary=np.linalg.inv(matrix)@np.stack([gx.ravel(),gy.ravel(),np.ones(gx.size)]);good=(bary>=-1e-5).all(0);coords=source.T@bary;vals=np.stack([map_coordinates(src[:,:,k].astype(float),[coords[1],coords[0]],order=1,mode='constant')for k in range(4)],1);o=out[gy.ravel()[good],gx.ravel()[good]];v=vals[good];pick=v[:,3]>=o[:,3];o[pick]=v[pick];out[gy.ravel()[good],gx.ravel()[good]]=o
 return Image.fromarray(out.clip(0,255).astype('uint8')).resize((256,256),Image.Resampling.LANCZOS)
