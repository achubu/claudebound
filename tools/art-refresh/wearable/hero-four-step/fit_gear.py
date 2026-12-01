"""Compile independently drawn four-view gear into the flat 20-cell handoff.

All segmentation, landmarks and deformation are offline authoring operations.
The game consumes only each look's overlay.png and manifest.json.
"""
from pathlib import Path
import argparse,json,hashlib
import numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import (label,binary_dilation,binary_fill_holes,
                          distance_transform_edt)
import build_hero as hero
from art_mesh import mesh_strip

HERE=Path(__file__).resolve().parent
SRC=HERE/'sources/native-cyber'
Y,X=np.indices((256,256));ROWS=hero.ROWS
ITEMS={'pants':['galeweavePants','mossweavePants'],
       'boots':['boots','cloudstepBoots'],
       'shirt':['sunwovenShirt','timewornShirt'],
       'belt':['scarabBelt','stormglassBelt','hourglassBelt'],
       'gloves':['ember','thornhideGloves','tempestGloves'],
       'neon-helm':['neonVisor'],
       'sunforged':['sunforgedHelm'],'galecrest':['galecrestHelm'],
       'thornward':['thornwardHelm'],'stormcaller':['stormcallerHelm'],
       'chronoguard':['chronoguardHelm']}
SLOTS=['pants','boots','shirt','belt','gloves','neon-helm']

def blank():return Image.new('RGBA',(256,256))
def largest(m):
 l,n=label(m,np.ones((3,3)))
 if not n:return m
 z=np.bincount(l.ravel());z[0]=0;return l==z.argmax()
def trim(im):
 a=np.array(im.convert('RGBA'));m=largest(a[:,:,3]>64)
 a[~binary_dilation(m)]=0;y,x=np.where(m)
 return Image.fromarray(a).crop((x.min(),y.min(),x.max()+1,y.max()+1))
def parts(path,rows,cols):
 im=Image.open(path).convert('RGBA')
 return [[trim(im.crop((c*im.width//cols,r*im.height//rows,(c+1)*im.width//cols,(r+1)*im.height//rows)))for c in range(cols)]for r in range(rows)]
def covered(im,target):
 a=np.array(im);solid=a[:,:,3]>180
 if not solid.any():raise ValueError('Empty fitted source')
 miss=target&(a[:,:,3]<255);_,ind=distance_transform_edt(~solid,return_indices=True)
 a[miss,:3]=a[ind[0][miss],ind[1][miss],:3];a[miss,3]=255
 return Image.fromarray(a)
def clipped(im,allowed):
 a=np.array(im);a[~allowed]=0;return Image.fromarray(a)
def placed(src,box):
 x,y,x2,y2=map(round,box);out=blank();out.alpha_composite(src.resize((x2-x,y2-y),Image.Resampling.LANCZOS),(x,y));return out
def shifted(im,dx,dy):
 out=blank();out.alpha_composite(im,(round(dx),round(dy)));return out
def bbox(m):
 y,x=np.where(m);return [int(x.min()),int(y.min()),int(x.max()+1),int(y.max()+1)]

def forward_point(pt,reg):
 if reg is None:return list(pt)
 dx,dy=reg['source_head_delta'];sw=reg['source_waist'];tw=reg['target_waist'];bob=reg['head_bob'];wy=tw[1]+bob*.5
 y=float(np.interp(pt[1],[dy-bob,74+dy,sw[1],reg['source_floor'],255],[0,74+bob,wy,247,255]))
 f=np.clip((y-74-bob)/(wy-74-bob),0,1);d=dx*(1-f)+(sw[0]-tw[0])*f
 if y>wy:d*=1-np.clip((y-wy)/(220-wy),0,1)
 return [float(pt[0]-d),y]
def mapped(im,reg):
 if reg is None:return im
 return hero.warp(np.array(im),reg['source_head_delta'],reg['source_waist'],reg['target_waist'],reg['head_bob'],reg['source_floor'])

def load_poses():
 old=json.loads((SRC/'original-rig.json').read_text())['frames']
 regs={(p['row'],p['frame']):p for p in json.loads((HERE/'registration.json').read_text())['walks']}
 result=[]
 # New left limbs were independently generated; these anchors follow their actual artwork.
 left_legs=[[(125,145),(100,184),(78,227),(139,145),(161,183),(177,228)],
            [(125,145),(119,188),(114,232),(139,145),(155,180),(158,215)],
            [(125,145),(98,200),(79,227),(139,145),(165,185),(179,230)],
            [(125,145),(115,182),(103,225),(139,145),(137,190),(135,235)]]
 left_arms=[{'R':[(133,87),(109,105),(101,118),(86,132)],'L':[(149,86),(151,100),(157,116),(163,136)]},
            {'R':[(146,87),(151,105),(152,124),(155,136)],'L':[(142,88),(134,103),(117,119),(91,132)]},
            {'R':[(147,87),(151,105),(152,122),(159,136)],'L':[(140,88),(129,102),(111,116),(84,129)]},
            {'R':[(133,89),(117,101),(101,112),(82,120)],'L':[(149,89),(154,103),(161,119),(171,138)]}]
 for r in range(4):
  for c in range(5):
   reg=regs.get((r,c));oc=reg['source_original_frame']if reg else 0
   if r==1 and c:
    z=left_legs[c-1];legs=[dict(track=i,**dict(zip(['hip','knee','ankle'],z[i*3:i*3+3])))for i in range(2)]
    arms={role:dict(zip(['shoulder','cuff','elbow','wrist'],pts),near=role=='L')for role,pts in left_arms[c-1].items()}
    result.append(dict(row=r,frame=c,original=None,registration=reg,legs=legs,arms=arms));continue
   p=old[r*9+oc];legs=[dict(track=l['track'],**{k:forward_point(l[k],reg)for k in ['hip','knee','ankle']})for l in p['legs']]
   arms={role:dict(near=a['near'],**{k:forward_point(a[k],reg)for k in ['shoulder','cuff','elbow','wrist']},occluded_hand=a.get('occluded_hand',False))for role,a in p['arms'].items()}
   result.append(dict(row=r,frame=c,original=oc,registration=reg,legs=legs,arms=arms))
 return result

def domains(a,r,c,pose,hand_source):
 R,G,B=[a[:,:,i].astype(float)for i in range(3)];on=a[:,:,3]>24
 ratio=np.divide(G-B,R-B,out=np.ones_like(R),where=R-B>10)
 arm_region=Image.new('L',(256,256));draw=ImageDraw.Draw(arm_region)
 for arm in pose['arms'].values():
  wrist=np.array(arm['wrist'],float);elbow=np.array(arm['elbow'],float);axis=wrist-elbow;axis/=max(.1,np.linalg.norm(axis))
  draw.line([tuple(arm['cuff']),tuple(elbow),tuple(wrist+axis*17)],fill=255,width=42)
 arm_region=np.array(arm_region)>0
 skin=(R>G+12)&(G>B+9)&(ratio<.44)&(R>185)&on&(Y>75)&(Y<178)&arm_region
 # Grow only through warm skin colours, never tan trousers.
 skin=binary_dilation(skin,iterations=3)&on&arm_region&(Y<178)&((ratio<.50)|(R<80))
 labs,n=label(skin,np.ones((3,3)));good=np.zeros_like(skin)
 for i in range(1,n+1):
  component=labs==i
  if (component&(R>195)&(ratio<.43)).sum()>=7:good|=component
 skin=good
 cy=(G-R>30)&(B-R>45)&(G>120)&(B>145)&on&(Y>95)&(Y<177)
 device=binary_dilation(cy,iterations=6)&on&(B>=R*.55)&(G>=R*.8)
 # Preserve all original hand pixels for the 16 poses that reuse original limbs.
 hands=np.zeros_like(on)
 if pose['original']is not None:
  matte=hero.retained_hand_matte(hand_source.crop((pose['original']*256,r*256,(pose['original']+1)*256,(r+1)*256)),r,pose['original'])
  old=Image.new('RGBA',(256,256),(255,255,255,0));old.putalpha(matte)
  hands=np.array(mapped(old,pose['registration']))[:,:,3]>0
 hands|=skin
 protect=binary_dilation(device)|hands
 navy=(B>R*1.18)&(B>G*1.1)&(R<110)&on&(Y>61)&(Y<141)
 neck=(R>G+10)&(G>B+8)&on&(Y<80)
 shirt=largest(navy&~device);shirt=binary_fill_holes(binary_dilation(shirt))&on&~protect&~neck&(Y>61)
 tan=(R>G)&(G>B)&(ratio>=.49)&(ratio<.8)&on&(Y>125)&(Y<234)&~protect
 pants=largest(tan);pants=binary_fill_holes(binary_dilation(pants))&on&~protect
 return dict(shirt=shirt,pants=pants,skin=skin,hands=hands,device=device,protect=protect,neck=neck)

def fit_helm(src,head,r):
 # Size from the canonical head, retain the source's own cheek/neck outline.
 # Iterative coverage drives scale, rather than a cropped template silhouette.
 req=head.copy();x0,y0,x1,y1=bbox(req);cx=(x0+x1)/2
 for scale in np.arange(1.03,1.50,.025):
  w=(x1-x0)*scale;h=(y1-y0)*scale*1.12
  q=placed(src,(cx-w/2,y0-3,cx+w/2,y0-3+h));alpha=np.array(q)[:,:,3]
  miss=req&(alpha<230)
  if miss.sum()<max(8,req.sum()*.015):break
 q=covered(q,req)
 return q

def fit(output,source_override=None):
 output=Path(output).resolve()
 if output==HERE.parents[3]/'assets'or HERE.parents[3]/'assets'in output.parents:raise ValueError('No runtime writes')
 hero.verify_sources()
 output.mkdir(parents=True,exist_ok=True)
 normal=Image.open(HERE/'hero.png').convert('RGBA');base=Image.open(HERE/'hero-beltless.png').convert('RGBA')
 hands=Image.open(HERE/'sources/original-hands.png').convert('RGBA')
 poses=load_poses();meta=json.loads((SRC/'foot-calibration.json').read_text())
 source_override=source_override or {}
 chest=parts(source_override.get('shirt',SRC/'chest-atlas.png'),1,4)[0];pants=[parts(SRC/f'pants-row-{r}.png',1,3)[0]for r in range(4)]
 boots=[parts(SRC/f'boots-row-{r}.png',1,4)[0]for r in range(4)]
 if 'pants'in source_override:pants=parts(source_override['pants'],4,3)
 if 'boots'in source_override:boots=parts(source_override['boots'],4,4)
 belts=parts(source_override.get('belt',SRC/'belt-atlas.png'),1,4)[0];gloves=sum(parts(source_override.get('gloves',SRC/'gloves-atlas.png'),2,2),[])
 helms={'neon-helm':sum(parts(source_override.get('helmet',SRC/'helmet-atlas.png'),2,2),[])}
 for name in ['sunforged','galecrest','thornward','stormcaller','chronoguard']:
  helms[name]=[trim(Image.open(HERE/'sources/helms'/f'{name}-{v}.png'))for v in ROWS]
 sheets={s:Image.new('RGBA',(1280,1024))for s in ITEMS};targets={s:Image.new('L',(1280,1024))for s in ['shirt','pants','boots','hair','protected','hands','gloves']}
 fitted_heads={}
 for r in range(4):
  a=np.array(base.crop((0,r*256,256,(r+1)*256)));head=(a[:,:,3]>32)&(Y<=[62,60,62,63][r]);head=binary_fill_holes(head)
  for name,srcs in helms.items():fitted_heads[name,r]=fit_helm(srcs[r],head,r)
 for p in poses:
  r,c=p['row'],p['frame'];box=(c*256,r*256,(c+1)*256,(r+1)*256);a=np.array(base.crop(box));on=a[:,:,3]>24;d=domains(a,r,c,p,hands);bob=0 if not c or c%2 else 2
  # Pelvis + two continuous hip/knee/ankle strips; never mirrored between views.
  trouser=blank()
  for leg in sorted(p['legs'],key=lambda l:l['ankle'][1]):trouser.alpha_composite(mesh_strip(pants[r][leg['track']+1],[leg[k]for k in ['hip','knee','ankle']],mid=.52,width=1.12))
  bx=bbox(d['pants']);waist=hero.shirt_anchor(a);pw=[58,42,40,62][r];ph=34
  hip=placed(pants[r][0],(waist[0]-pw/2,waist[1]-1,waist[0]+pw/2,waist[1]-1+ph));trouser.alpha_composite(hip)
  # Shoes use original foot poses, transformed by the exact body registration.
  shoe=blank();footmask=np.zeros((256,256),bool)
  if p['original']is not None:
   oc=p['original'];old=blank()
   for i in sorted(range(2),key=lambda i:meta['ankles'][r][oc][i][1]):old.alpha_composite(placed(boots[r][meta['foot_poses'][r][oc][i]],meta['foot_boxes'][r][oc][i]))
   shoe=mapped(old,p['registration'])
   for i in range(2):
    x,y,x2,y2=meta['foot_boxes'][r][oc][i];fm=Image.new('RGBA',(256,256));ImageDraw.Draw(fm).rectangle((x,y,x2-1,y2-1),fill=(255,255,255,255));footmask|=(np.array(mapped(fm,p['registration']))[:,:,3]>128)&on
  else:
   windows=[[(47,214,115,249),(153,214,199,249)],[(86,217,138,249),(138,188,178,236)],[(46,217,111,249),(152,215,201,249)],[(57,217,111,242),(108,218,157,249)]][c-1]
   for i,b in enumerate(windows):
    x,y,x2,y2=b;footmask|=(X>=x)&(X<x2)&(Y>=y)&(Y<y2)&on
    shoe.alpha_composite(placed(boots[r][[1,3,1,0][c-1]if i==0 else [0,2,0,1][c-1]],b))
  shoe=covered(shoe,footmask);shoe=clipped(shoe,binary_dilation(footmask,iterations=1)&(Y<248))
  # Full silhouette below the waist, with the actual forearms/hands and shoes in front.
  # Colour thresholds alone omit khaki highlights/shadows and can split a leg.
  R,G,B=[a[:,:,i].astype(float)for i in range(3)];ratio=np.divide(G-B,R-B,out=np.ones_like(R),where=R-B>10)
  cuff_cloth=binary_dilation((R>G)&(G>B)&(ratio>.49)&(ratio<.8)&on&(Y>waist[1]),iterations=2)&footmask&on
  d['pants']=on&(Y>=waist[1]-1)&(~footmask|cuff_cloth)&~d['protect']
  trouser=covered(trouser,d['pants']);allowed=binary_dilation(d['pants'],iterations=1)&~d['protect']&(Y>=waist[1]-1)&(~footmask|cuff_cloth)
  trouser=clipped(trouser,allowed)
  # Chest follows the actual polo silhouette, retaining shoulder/sleeve coverage.
  sb=bbox(d['shirt']);body=placed(chest[r],(sb[0]-1,sb[1]-2,sb[2]+1,sb[3]+1));body=covered(body,d['shirt'])
  body=clipped(body,binary_dilation(d['shirt'],iterations=2)&~d['protect']&~d['neck'])
  # Clean beltless waist, independent front/profile/rear art and a detailed rear.
  bw=[64,46,44,66][r];by=waist[1]-2;belt=placed(belts[r],(waist[0]-bw/2,by,waist[0]+bw/2,by+17))
  belt=clipped(belt,~d['protect']&(Y>110)&(Y<160))
  glove=blank();glove_domain=np.zeros((256,256),bool)
  for role,arm in p['arms'].items():
   if arm.get('occluded_hand'):continue
   wrist=np.array(arm['wrist'],float);axis=wrist-np.array(arm['elbow'],float);axis/=max(.1,np.linalg.norm(axis));along=(X-wrist[0])*axis[0]+(Y-wrist[1])*axis[1];across=-(X-wrist[0])*axis[1]+(Y-wrist[1])*axis[0]
   domain=d['hands']&(along>-1)&(along<7)&(abs(across)<9)&~binary_dilation(d['device'],iterations=1)
   domain=largest(binary_fill_holes(domain))
   if domain.sum()<8:continue
   # Keep original distal fingers; map only the short proximal fingerless shell.
   y,x=np.where(domain);src=gloves[0 if r==0 else 1 if r==3 else 2 if r==1 else 3]
   cross_axis=np.array([axis[1],-axis[0]]);pts=np.column_stack([x,y])-wrist;lo,hi=(pts@axis).min(),(pts@axis).max();le,ri=(pts@cross_axis).min(),(pts@cross_axis).max()
   M=np.column_stack([cross_axis*(ri-le+1)/src.width,axis*(hi-lo+1)/src.height]);inv=np.linalg.inv(M);off=-inv@(wrist+cross_axis*le+axis*lo)
   shell=src.transform((256,256),Image.Transform.AFFINE,tuple([*inv[0],off[0],*inv[1],off[1]]),Image.Resampling.BICUBIC)
   glove.alpha_composite(clipped(covered(shell,domain),domain));glove_domain|=domain
  for name,im in [('pants',trouser),('boots',shoe),('shirt',body),('belt',belt),('gloves',glove)]:sheets[name].alpha_composite(im,(c*256,r*256))
  for name in helms:sheets[name].alpha_composite(shifted(fitted_heads[name,r],0,bob),(c*256,r*256))
  hair=(a[:,:,3]>32)&(Y<=[62,60,62,63][r]+bob)
  for name,m in [('shirt',d['shirt']),('pants',d['pants']),('boots',footmask),('hair',hair),('protected',d['device']),('hands',d['hands']),('gloves',glove_domain)]:targets[name].paste(Image.fromarray((m*255).astype('uint8')),(c*256,r*256))
 for name,im in sheets.items():
  folder=output/name;folder.mkdir(exist_ok=True);pixels=np.array(im);pixels[pixels[:,:,3]==0]=0;im=Image.fromarray(pixels);sheets[name]=im;im.save(folder/'overlay.png',optimize=True)
  (folder/'manifest.json').write_text(json.dumps(dict(look='four-step-'+name,slot='helmet'if name in helms else name,items=ITEMS[name]),separators=(',',':'))+'\n')
  proof=(base if name=='belt'else normal).copy();proof.alpha_composite(im);proof.resize((420,336),Image.Resampling.LANCZOS).save(folder/'review-84.png',optimize=True)
 for name,im in targets.items():im.save(output/f'{name}-domain.png',optimize=True)
 (output/'pose-anchors.json').write_text(json.dumps(poses,indent=2)+'\n')
 full=base.copy()
 for name in SLOTS:full.alpha_composite(sheets[name])
 full.save(output/'full-set.png',optimize=True);full.resize((420,336),Image.Resampling.LANCZOS).save(output/'full-set-84.png',optimize=True)
 for r,name in enumerate(ROWS):
  strip=full.crop((0,r*256,1280,(r+1)*256));strip.save(output/f'{name}-256.png',optimize=True)
  frames=[strip.crop((c*256,0,(c+1)*256,256)).resize((84,84),Image.Resampling.LANCZOS)for c in range(1,5)];frames[0].save(output/f'{name}-walk.gif',save_all=True,append_images=frames[1:],duration=250,loop=0,disposal=2)
 return output
if __name__=='__main__':
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('output',type=Path);print(fit(p.parse_args().output))
