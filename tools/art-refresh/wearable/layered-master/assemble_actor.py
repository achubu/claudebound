#!/usr/bin/env python3
"""Rebuild the modular actor from pinned art and original identity pixels. No runtime writes."""
from pathlib import Path
import argparse,hashlib,json,zipfile
import numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import label,binary_fill_holes,binary_dilation,map_coordinates
HERE=Path(__file__).parent;ROOT=HERE.parents[3];yy,xx=np.indices((256,256))
P=json.loads((HERE/'assembled-base/RENDERER-RECOVERY.json').read_text())
def trim(im):
 a=np.array(im.convert('RGBA'));r,g,b=[a[:,:,k].astype(float)for k in range(3)];a[((r>180)&(g<85)&(b<85))|((r>100)&(b<r*.12))]=0;labs,n=label(a[:,:,3]>160)
 if not n:raise ValueError('Empty source')
 z=np.bincount(labs.ravel());z[0]=0;m=labs==z.argmax();a[~binary_dilation(m,iterations=1)]=0;y,x=np.where(m);return Image.fromarray(a).crop((x.min(),y.min(),x.max()+1,y.max()+1))
def cells(path,rows,cols):
 im=Image.open(path).convert('RGBA');return [[trim(im.crop((c*im.width//cols,r*im.height//rows,(c+1)*im.width//cols,(r+1)*im.height//rows)))for c in range(cols)]for r in range(rows)]
def affine(im,A,B,a,b):
 A,B,a,b=map(lambda v:np.array(v,float),(A,B,a,b));u=B-A;v=b-a;scale=np.linalg.norm(v)/max(.01,np.linalg.norm(u));ang=np.arctan2(v[1],v[0])-np.arctan2(u[1],u[0]);M=scale*np.array([[np.cos(ang),-np.sin(ang)],[np.sin(ang),np.cos(ang)]]);inv=np.linalg.inv(M);off=A-inv@a
 return im.transform((256,256),Image.Transform.AFFINE,tuple([*inv[0],off[0],*inv[1],off[1]]),Image.Resampling.BICUBIC)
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
def torso_delta(cell):
 r,g,b=[cell[:,:,i].astype(float)for i in range(3)];m=(b>r*1.3)&(b>g*1.12)&(r<100)&(yy>80)&(yy<140)&(cell[:,:,3]>128);labs,n=label(m);z=np.bincount(labs.ravel());z[0]=0;m=labs==z.argmax();y,x=np.where(m);lim=np.percentile(y,95);q=m&(yy>lim-4)&(yy<=lim+2);return np.array([xx[q].mean(),lim])
def shirt_sources(srcs,r):
 sp=srcs[r][0];w,h=sp.size;x,y,x2,y2=P['shirt_boxes'][r];cut=round(h*.53);targetcut=P['shirt_cuff_y'][r]-y
 def place(p):
  out=Image.new('RGBA',(256,256));out.alpha_composite(p.crop((0,0,w,cut)).resize((x2-x,targetcut),Image.Resampling.LANCZOS),(x,y));out.alpha_composite(p.crop((0,cut,w,h)).resize((x2-x,y2-y-targetcut),Image.Resampling.LANCZOS),(x,y+targetcut));return out
 a=np.array(sp);body=a.copy();sygrid,sxgrid=np.indices((h,w));inset=np.clip((sygrid/h-.23)/.27,0,1)
 if r in(0,3):body[(sxgrid<w*.20*inset)|(sxgrid>w*(1-.20*inset))]=0
 elif r==1:body[sxgrid>w*(1-.21*inset)]=0
 else:body[sxgrid<w*.21*inset]=0
 caps={}
 for name,poly in P['cap_polygons'].items():
  m=Image.new('L',(w,h));ImageDraw.Draw(m).polygon([(px*w,py*h)for px,py in poly],fill=255);q=a.copy();q[np.array(m)==0]=0;caps[name]=place(Image.fromarray(q))
 return place(Image.fromarray(body)),caps
def foot_part(parts,meta,r,c,i):
 x,y,x2,y2=meta['foot_boxes'][r][c][i];p=parts[r][meta['foot_poses'][r][c][i]];a=np.array(p);ay,ax=np.where(a[:min(10,p.height),:,3]>160);sx=ax.mean();tw=round((x2-x)*.88);h=y2-y;tx,ty=meta['ankles'][r][c][i];ty-=3;ang=np.radians(meta['foot_rotations'][r][c][i]);rot=np.array([[np.cos(ang),-np.sin(ang)],[np.sin(ang),np.cos(ang)]]);M=rot@np.diag([tw/p.width,h/p.height])
 def render(M):
  inv=np.linalg.inv(M);off=np.array([sx,0])-inv@np.array([tx,ty]);return p.transform((256,256),Image.Transform.AFFINE,tuple([*inv[0],off[0],*inv[1],off[1]]),Image.Resampling.BICUBIC)
 part=render(M);q=np.array(part);fy,fx=np.where(q[:,:,3]>64)
 if len(fy)and fy.max()>y2-1:part=render(np.diag([1,(y2-1-ty)/max(1,fy.max()-ty)])@M)
 return part

def main(heads,feet_cache,outdir):
 outdir=Path(outdir).resolve()
 if outdir==ROOT/'assets'or ROOT/'assets'in outdir.parents:raise ValueError('Cannot write runtime assets')
 outdir.mkdir(parents=True,exist_ok=True);hr=json.loads((Path(heads)/'report.json').read_text());fr=json.loads((Path(feet_cache)/'foot-report.json').read_text());meta={'source_sha256':fr['source_sha256'],'head_registration':hr['registration'],'ankles':fr['ankles'],'foot_boxes':fr['editing_windows'],'foot_poses':fr['pose_indices'],'foot_rotations':fr['rotation_degrees']};hero=ROOT/'assets/characters/protagonist-walk9.png'
 if hashlib.sha256(hero.read_bytes()).hexdigest()!=meta['source_sha256']:raise ValueError('Original changed')
 sm=json.loads((HERE/'source-art.json').read_text())
 for file in['torso-turnaround.png','trouser-parts.png','bare-arms-turnaround.png','bare-feet-poses.png','scalp-turnaround.png']:
  if hashlib.sha256((HERE/'sources'/file).read_bytes()).hexdigest()!=sm['files'][file]['sha256']:raise ValueError('Source art changed: '+file)
 orig=np.array(Image.open(hero).convert('RGBA'));head=np.array(Image.open(Path(heads)/'scalp-fit.png').convert('RGBA'));face=np.array(Image.open(Path(heads)/'face-lock.png'))>128;neck=np.array(Image.open(Path(heads)/'neck-lock.png'))>128
 shirt=cells(HERE/'sources/torso-turnaround.png',1,4);shirt=[[shirt[0][r]]for r in range(4)];pants=cells(HERE/'sources/trouser-parts.png',4,3);arms=cells(HERE/'sources/bare-arms-turnaround.png',4,2);feet=cells(HERE/'sources/bare-feet-poses.png',4,4)
 with zipfile.ZipFile(ROOT/'tools/art-refresh/wearable/cyber-gloves-preparation/Gloves-Preparation.zip')as z:rois=json.loads(z.read('hand-regions.json'))
 rois[2][8][1]=[157,112,179,141];regs={(r,c):np.array([dx,dy],float)for r,c,dx,dy,_ in meta['head_registration']};full=np.zeros_like(orig);planes={k:np.zeros_like(orig)for k in['feet','legs','hips','far-arms','torso','near-arms','head','hands']};rig=[];shoulders=P['shoulders'];elbs=P['profile_elbows']
 for r in range(4):
  body,caps=shirt_sources(shirt,r);reference=torso_delta(orig[r*256:(r+1)*256,:256])
  for c in range(9):
   cell=orig[r*256:(r+1)*256,c*256:(c+1)*256];hd=regs[r,c];wd=torso_delta(cell)-reference;R,G,B=[cell[:,:,k].astype(float)for k in range(3)];local={k:Image.new('RGBA',(256,256))for k in planes};pose={'row':r,'frame':c,'head_delta':hd.tolist(),'waist_delta':wd.tolist(),'arms':{},'legs':[]}
   for i in range(2):local['feet'].alpha_composite(foot_part(feet,meta,r,c,i))
   order=sorted(range(2),key=lambda i:meta['ankles'][r][c][i][1])
   for i in order:
    hip=np.array(P['hip_anchors'][r][i])+wd;ank=np.array(meta['ankles'][r][c][i]);knee=hip+.56*(ank-hip)
    if r in(1,2):knee[0]+=(-1 if r==1 else 1)*max(0,222-ank[1])*.65
    local['legs'].alpha_composite(mesh_strip(pants[r][i+1],[hip,knee,ank],mid=.52,width=.87));pose['legs'].append({'track':i,'hip':hip.tolist(),'knee':knee.tolist(),'ankle':ank.tolist()})
   p=pants[r][0];pw,ph=P['pelvis_size'][r];center=np.array(P['pelvis_waist_centres'][r])+wd;arr=np.array(p.resize((pw,ph),Image.Resampling.LANCZOS));fade=np.ones(ph);fade[round(ph*.72):]=np.linspace(1,0,ph-round(ph*.72));arr[:,:,3]=(arr[:,:,3].astype(float)*fade[:,None]).astype('uint8');local['hips'].alpha_composite(Image.fromarray(arr),(round(center[0]-pw/2),round(center[1]-2)))
   f=np.clip((yy-65)/65,0,1);sX=xx-hd[0]*(1-f)-wd[0]*f;sY=yy-hd[1]*(1-f)-wd[1]*f;ba=np.array(body);warped=np.stack([map_coordinates(ba[:,:,k].astype(float),[sY,sX],order=1,mode='constant')for k in range(4)],2);local['torso']=Image.fromarray(warped.clip(0,255).astype('uint8'))
   cy=(B>170)&(G>155)&(R<150)&(yy>90)&(yy<175)&(cell[:,:,3]>128);dev=np.array([xx[cy].mean(),yy[cy].mean()])if cy.any()else None;hands=[]
   for j,(x0,y0,x1,y1)in enumerate(rois[r][c]):
    roi=(xx>=x0)&(xx<x1)&(yy>=y0)&(yy<y1);seed=roi&(R>160)&(G>90)&(B>60)&(R-G>1.2*(G-B))&(G<1.9*B)&(cell[:,:,3]>128);labs,n=label(seed)
    if not n:seed=roi&(R>130)&(G>65)&(R>G*1.32)&(G>B*1.2)&(cell[:,:,3]>128);labs,n=label(seed)
    if not n:raise ValueError('No hand seed')
    z=np.bincount(labs.ravel());z[0]=0;m=labs==z.argmax();hy,hx=np.where(m);first=int(np.percentile(hy,5));top=m&(yy<=first+3);wr=np.array([xx[top].mean(),float(first)]);hm=binary_fill_holes(binary_dilation(m,iterations=2))&roi&(cell[:,:,3]>0);hm[(B>R*.9)&(G>R*.9)]=False;hands.append({'wrist':wr,'mask':hm,'seed':m,'index':j})
   if r in(0,3):roles=['R','L']if r==0 else['L','R']
   elif len(hands)==1:roles=['L'if r==1 else'R']
   else:
    left=min(range(len(hands)),key=lambda i:np.linalg.norm(hands[i]['wrist']-dev))if dev is not None else(1 if r==1 else 0);roles=['L'if j==left else'R'for j in range(len(hands))]
   for hand,role in zip(hands,roles):
    shoulder=np.array(shoulders[r][role])+hd;wr=hand['wrist'];elbow=shoulder+.58*(wr-shoulder)if r in(0,3)else np.array(elbs[str(r)][role][c]);sy0,sx0=np.where(hand['seed']);pts=np.column_stack([sx0,sy0]);dd=np.linalg.norm(pts-elbow,axis=1);wr=pts[dd<=np.percentile(dd,20)].mean(0);axis=elbow-wr;wr+=axis/max(.1,np.linalg.norm(axis))*1.5
    if r in(0,3):elbow=shoulder+.58*(wr-shoulder)
    cuff=(shoulder+elbow)/2;near=r in(0,3)or(r==1 and role=='L')or(r==2 and role=='R');name='near-arms'if near else'far-arms';ac=0 if r in(1,2)else(0 if role=='L'else 1);armstart=cuff-(elbow-shoulder)/max(.1,np.linalg.norm(elbow-shoulder))*4.5 if near else shoulder;local[name].alpha_composite(mesh_strip(arms[r][ac],[armstart,elbow,wr],mid=.33,end=.65,width=.90,max_total=54))
    capname=('right'if role=='L'else'left')if r==0 else('left'if role=='L'else'right')if r==3 else'profile_left'if r==1 else'profile_right';source_role=('L'if r==1 else'R')if r in(1,2)else role;local[name].alpha_composite(affine(caps[capname],shoulders[r][source_role],P['cap_source_cuffs'][source_role][r],shoulder,cuff));dist=xx-wr[0];disty=yy-wr[1];axis=wr-elbow;axis/=max(.1,np.linalg.norm(axis));hand['mask'] &= dist*axis[0]+disty*axis[1]>=1.5;ha=np.zeros_like(cell);ha[hand['mask']]=cell[hand['mask']];local['hands'].alpha_composite(Image.fromarray(ha));pose['arms'][role]={'shoulder':shoulder.tolist(),'cuff':cuff.tolist(),'elbow':elbow.tolist(),'wrist':wr.tolist(),'near':near}
   if r==3 and'R'not in roles:
    shoulder=np.array(shoulders[r]['R'])+hd;elbow=np.array([160,118])+hd;wr=np.array([147,140])+wd;cuff=(shoulder+elbow)/2;local['far-arms'].alpha_composite(mesh_strip(arms[r][1],[shoulder,elbow,wr],mid=.33,end=.65,width=.9,max_total=54));local['far-arms'].alpha_composite(affine(caps['right'],shoulders[r]['R'],[164,108],shoulder,cuff));pose['arms']['R']={'shoulder':shoulder.tolist(),'cuff':cuff.tolist(),'elbow':elbow.tolist(),'wrist':wr.tolist(),'near':False,'occluded_hand':True}
   hmask=(yy<[69,64,65,66][r]+hd[1])&(xx>=90+hd[0])&(xx<170+hd[0]);headcell=head[r*256:(r+1)*256,c*256:(c+1)*256];navy=(headcell[:,:,2]>headcell[:,:,0]*.95)&(headcell[:,:,2]>headcell[:,:,1]*1.05);hmask &= ~navy;hmask|=neck[r*256:(r+1)*256,c*256:(c+1)*256];ha=np.zeros_like(cell);ha[hmask]=headcell[hmask];local['head']=Image.fromarray(ha);canvas=Image.new('RGBA',(256,256))
   for name in['feet','legs','far-arms','hips','torso','near-arms','head','hands']:canvas.alpha_composite(local[name]);planes[name][r*256:(r+1)*256,c*256:(c+1)*256]=np.array(local[name])
   a=np.array(canvas);lock=face[r*256:(r+1)*256,c*256:(c+1)*256]|neck[r*256:(r+1)*256,c*256:(c+1)*256];a[lock]=cell[lock]
   for hand in hands:a[hand['mask']]=cell[hand['mask']]
   edge=binary_dilation(a[:,:,3]==0,iterations=1)&(a[:,:,3]>0);fringe=edge&(a[:,:,0]>100)&(a[:,:,2]<a[:,:,0]*.12)&~lock
   for hand in hands:fringe &= ~hand['mask']
   a[fringe]=0;full[r*256:(r+1)*256,c*256:(c+1)*256]=a;rig.append(pose)
 Image.fromarray(full).save(outdir/'actor.png');Image.fromarray(full).resize((756,336),Image.Resampling.LANCZOS).save(outdir/'review-84.png')
 for name,a in planes.items():Image.fromarray(a).save(outdir/(name+'.png'))
 identity=face|neck|(planes['hands'][:,:,3]>0);raw=np.zeros_like(orig);raw[identity]=orig[identity];Image.fromarray(raw).save(outdir/'identity-lock.png');Image.fromarray((identity*255).astype('uint8')).save(outdir/'identity-lock-mask.png')
 for r,name in enumerate(['down','left','right','up']):
  strip=Image.fromarray(full).crop((0,r*256,2304,(r+1)*256));strip.save(outdir/(name+'-256.png'));frames=[strip.crop((c*256,0,(c+1)*256,256)).resize((168,168),Image.Resampling.LANCZOS)for c in range(1,9)];frames[0].save(outdir/(name+'-walk.gif'),save_all=True,append_images=frames[1:],duration=125,loop=0,disposal=2)
 protected=face|neck;assert np.array_equal(full[protected],orig[protected]);(outdir/'rig.json').write_text(json.dumps({'source_sha256':meta['source_sha256'],'grid':{'width':2304,'height':1024,'cell':256,'rows':['down','left','right','up'],'idle':0,'walk':[1,2,3,4,5,6,7,8]},'frames':rig},indent=2)+'\n');print(hashlib.sha256((outdir/'actor.png').read_bytes()).hexdigest())
if __name__=='__main__':
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('heads');p.add_argument('feet_cache');p.add_argument('output');a=p.parse_args();main(a.heads,a.feet_cache,a.output)
