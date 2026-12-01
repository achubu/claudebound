"""Art-only corrections: whole-leg continuous UV fitting and shoe-silhouette fitting.

No thigh/shin cut planes, no rectangular foot windows used as delivered masks.
Runtime inputs are read from the pinned main commit, never modified here.
"""
from pathlib import Path
import io,json,subprocess,sys
import numpy as np
from PIL import Image,ImageDraw
from scipy.interpolate import CubicSpline
from scipy.spatial import cKDTree,ConvexHull
from scipy.ndimage import map_coordinates,binary_dilation,binary_fill_holes,label,distance_transform_edt,gaussian_filter1d
HERE=Path(__file__).resolve().parent;ROOT=HERE.parents[3];OLD=HERE.parent/'hero-four-step'
sys.path.insert(0,str(OLD));import fit_gear as oldfit
BASE='90a760328a06d6500298ec89ddf08035766544dd'
Y,X=np.indices((256,256));POINTS=np.column_stack([X.ravel(),Y.ravel()])
LOOKS={'cyber-pants':('pants','pants'),'cyber-boots':('boots','boots'),'cyber-chest':('shirt','shirt'),'cyber-belt':('belt','belt'),'cyber-gloves':('gloves','gloves'),'neon-helm':('neon-helm','helmet'),'sunforged-helm':('sunforged','helmet'),'galecrest-helm':('galecrest','helmet'),'thornward-helm':('thornward','helmet'),'stormcaller-helm':('stormcaller','helmet'),'chronoguard-helm':('chronoguard','helmet')}
# Curves follow the actual cloth hip/knee/ankle centres, independently in each view.
LEGS={1:[[[[118,145],[119,188],[122,224]],[[136,145],[140,190],[142,229]]],[[[121,145],[102,185],[80,222]],[[136,145],[153,186],[178,223]]],[[[126,145],[122,184],[124,225]],[[137,145],[155,180],[158,212]]],[[[124,145],[102,187],[80,222]],[[138,145],[163,185],[180,224]]],[[[120,145],[121,184],[121,230]],[[136,145],[139,182],[145,214]]]],
2:[[[[120,145],[118,188],[117,227]],[[133,145],[133,188],[135,228]]],[[[119,145],[103,185],[92,224]],[[131,145],[150,184],[164,223]]],[[[121,145],[111,184],[108,212]],[[132,145],[131,183],[132,228]]],[[[119,145],[100,185],[87,223]],[[132,145],[151,185],[171,224]]],[[[121,145],[108,187],[106,213]],[[132,145],[130,186],[132,229]]]]}
NEAR={1:[1,1,0,0,1],2:[0,0,1,1,0]}
WINDOWS={1:[[(84,215,137,248),(121,218,164,248)],[(45,212,104,248),(150,207,199,248)],[(84,214,140,248),(139,186,179,236)],[(43,214,106,248),(150,207,202,248)],[(88,219,142,248),(132,192,162,229)]],2:[[(98,216,148,248),(126,219,166,248)],[(65,210,115,248),(149,213,202,248)],[(86,187,128,235),(112,216,163,248)],[(62,210,113,248),(152,211,206,248)],[(83,188,125,235),(112,216,165,248)]]}
UTILITY={1:[(120,126,143,155),(124,135,155,173),(140,155,152,173),(133,139,154,173),(124,139,154,173)],2:[(121,125,147,163),(122,126,153,164),(97,125,119,159),(122,126,154,164),(96,123,119,160)]}

def blob(path):return subprocess.check_output(['git','show',f'{BASE}:{path}'],cwd=ROOT)
def image(path):return Image.open(io.BytesIO(blob(path))).convert('RGBA')
def largest(m):
 l,n=label(m,np.ones((3,3)));s=np.bincount(l.ravel());s[0]=0;return l==s.argmax()
def opaque_source(im):
 a=np.array(im);solid=a[:,:,3]>160;_,ind=distance_transform_edt(~solid,return_indices=True);a[:,:,:3]=a[ind[0],ind[1],:3];a[:,:,3]=255;return a
def strip_field(source,joints):
 a=opaque_source(source);h,w=a.shape[:2];curve=CubicSpline([0,.52,1],np.array(joints,float),bc_type='natural');ts=np.linspace(0,1,321);xy=curve(ts);dist,ind=cKDTree(xy).query(POINTS);t=ts[ind].reshape(256,256);center=curve(t);tangent=curve(t,1);tangent/=np.maximum(.01,np.linalg.norm(tangent,axis=2))[:,:,None];normal=np.dstack([tangent[:,:,1],-tangent[:,:,0]])
 projection=((np.dstack([X,Y])-center)*normal).sum(2);radius=np.interp(t,[0,.25,.52,.78,1],[16,14,12,11,10]);u=np.clip(.5+projection/(2*radius),0,1);sy=t*(h-1)
 # Use the source drawing's own variable-width cross-sections, including its outline.
 raw=np.array(source);left=[];right=[]
 for row in range(h):
  xs=np.where(raw[row,:,3]>80)[0];left.append(xs.min()if len(xs)else 0);right.append(xs.max()if len(xs)else w-1)
 sx=np.interp(sy,np.arange(h),left)*(1-u)+np.interp(sy,np.arange(h),right)*u
 rgb=np.stack([map_coordinates(a[:,:,k].astype(float),[sy,sx],order=1,mode='nearest')for k in range(3)],2)
 return rgb,dist.reshape(256,256),radius,t
def shoe_masks(a,r,c):
 R,G,B=[a[:,:,i].astype(float)for i in range(3)];ratio=np.divide(G-B,R-B,out=np.ones_like(R),where=R-B>8);on=a[:,:,3]>24
 seed=(R>G*1.5)&(G>B+4)&(ratio<.46)&(R>60)&on
 masks=[];bands=[]
 for i,(x,y,x2,y2)in enumerate(WINDOWS[r][c]):
  win=(X>=x)&(X<x2)&(Y>=y)&(Y<y2);s=seed&win
  if not s.any():raise ValueError(f'No brown shoe seed {r},{c}')
  s=largest(s);ankle=np.array(LEGS[r][c][i][2],float);axis=ankle-np.array(LEGS[r][c][i][1]);axis/=np.linalg.norm(axis);along=(X-ankle[0])*axis[0]+(Y-ankle[1])*axis[1];across=(X-ankle[0])*axis[1]-(Y-ankle[1])*axis[0]
  close=s&(abs(across)<14)&(along>-15)&(along<16)
  if not close.any():close=s
  cut=float(np.percentile(along[close],3))-2
  boundary=cut+.7*(np.clip(abs(across)/13,0,1)**2)
  support=binary_fill_holes(binary_dilation(s,iterations=3))
  # Keep the original thick dark sole as part of the fitted boot, not as an
  # uncovered strip underneath a boot fitted only to the brown leather core.
  sole=win&on&(a[:,:,:3].max(2)<90)&(along>=boundary+3)&(distance_transform_edt(~s)<=7)
  mask=(win&on&support&(along>=boundary))|sole;masks.append(mask);bands.append(win&on&support&(along<boundary+2.5))
 return masks,bands
def raster_foot(source,mask):
 y,x=np.where(mask);x0,y0,x1,y1=x.min(),y.min(),x.max()+1,y.max()+1;a=opaque_source(source);sy=(Y-y0)/max(1,y1-y0-1)*(a.shape[0]-1);sx=(X-x0)/max(1,x1-x0-1)*(a.shape[1]-1);rgb=np.stack([map_coordinates(a[:,:,k].astype(float),[sy,sx],order=1,mode='nearest')for k in range(3)],2);out=np.zeros((256,256,4),np.uint8);out[mask,:3]=rgb[mask].clip(0,255).astype('uint8');out[mask,3]=255;return out

def build(output):
 output=Path(output).resolve()
 if output==ROOT/'assets'or ROOT/'assets'in output.parents:raise ValueError('No runtime writes')
 output.mkdir(parents=True,exist_ok=True);hero=image('assets/characters/hero/hero.png');beltless=image('assets/characters/hero/hero-beltless.png')
 hero.paste(Image.open(HERE/'sources/passing-B-normal.png'),(1024,256));beltless.paste(Image.open(HERE/'sources/passing-B-beltless.png'),(1024,256));hero.save(output/'hero.png',optimize=True);beltless.save(output/'hero-beltless.png',optimize=True)
 sheets={};meta={}
 for name,(old,slot)in LOOKS.items():
  if name in ['cyber-pants','cyber-boots']:
   sheets[name]=image(f'tools/art-refresh/wearable/hero-four-step/gear/{old}/overlay.png');m=json.loads(blob(f'tools/art-refresh/wearable/hero-four-step/gear/{old}/manifest.json'));m['look']=name
  else:sheets[name]=image(f'assets/characters/hero/looks/{name}/overlay.png');m=json.loads(blob(f'assets/characters/hero/looks/{name}/look.json'));m={'look':name,'slot':m['slot'],'items':m['items']}
  meta[name]=m
 hands=Image.open(OLD/'sources/original-hands.png').convert('RGBA');poses={(p['row'],p['frame']):p for p in oldfit.load_poses()};requirements=[]
 for r in [1,2]:
  ps=oldfit.parts(OLD/f'sources/native-cyber/pants-row-{r}.png',1,3)[0];bs=oldfit.parts(OLD/f'sources/native-cyber/boots-row-{r}.png',1,4)[0]
  for c in range(5):
   box=(c*256,r*256,(c+1)*256,(r+1)*256);a=np.array(beltless.crop(box));d=oldfit.domains(a,r,c,poses[r,c],hands);on=a[:,:,3]>24;feet,bands=shoe_masks(a,r,c);shoe=feet[0]|feet[1];R,G,B=[a[:,:,i].astype(float)for i in range(3)];ratio=np.divide(G-B,R-B,out=np.ones_like(R),where=R-B>10);khaki=(R>G)&(G>B)&(ratio>.49)&(ratio<.8)&on
   skin=(R>160)&(R>G*1.35)&(G>B*1.15)&(ratio<.49)&(Y<178)&on
   neutral_device=d['device']&(R-G<18)&(G-B<18)
   neutral_device=binary_fill_holes(neutral_device)
   guard=skin|neutral_device
   anchor=oldfit.hero.shirt_anchor(a);waist=anchor[1];domain=on&(Y>=waist-1)&~guard&(~shoe|bands[0]|bands[1])&~d['shirt']
   # Preserve dark wristbands as well as skin. They must not affect pelvis UVs.
   for arm in poses[r,c]['arms'].values():
    wr=np.array(arm['wrist']);el=np.array(arm['elbow']);v=wr-el;t=np.clip(((X-el[0])*v[0]+(Y-el[1])*v[1])/max(.1,v@v),0,1.35);dist=np.hypot(X-el[0]-v[0]*t,Y-el[1]-v[1]*t)
    domain&=~((dist<15)&(B>R*.7)&(Y<178))
    domain&=~((dist<10)&(R>70)&(R>G*1.35)&(ratio<.49)&(Y<178))
   # Smooth clothing bounds prevent a hand/watch from widening one UV row.
   lows=[];highs=[]
   for y in range(256):
    xs0=np.where(khaki[y]&~d['protect'][y])[0];lows.append(float(xs0.min())if len(xs0)else anchor[0]-22);highs.append(float(xs0.max())if len(xs0)else anchor[0]+22)
   lo=gaussian_filter1d(np.array(lows),1.2);hi=gaussian_filter1d(np.array(highs),1.2);domain&=((Y>=159)|((X>=lo[:,None]-1)&(X<=hi[:,None]+1)))
   # A single overlay must also cover the default utility's overhang when no belt
   # is equipped. Join it into one rounded hip plate, never a dangling key shape.
   normal=np.array(hero.crop(box));ux,uy,ux2,uy2=UTILITY[r][c];overhang=(normal[:,:,3]>24)&~on&(X>=ux)&(X<ux2)&(Y>=uy)&(Y<uy2)
   extension=np.zeros((256,256),bool)
   if overhang.any():
    _,nearest=distance_transform_edt(~(domain&khaki),return_indices=True);yy,xx=np.where(overhang);pts=np.vstack([np.column_stack([xx,yy]),np.column_stack([nearest[1][overhang],nearest[0][overhang]])]);pts=np.unique(pts,axis=0)
    if len(pts)>2:
     hull=ConvexHull(pts);m=Image.new('L',(256,256));ImageDraw.Draw(m).polygon([tuple(p)for p in pts[hull.vertices]],fill=255);extension=binary_dilation(np.array(m)>0,iterations=1)&~guard&~d['hands']&(Y>=waist)&(Y<175);domain|=extension
   fields=[strip_field(ps[i+1],LEGS[r][c][i])for i in range(2)];near=NEAR[r][c];far=1-near;rgb=fields[far][0].copy();select=(fields[near][1]<=fields[near][2])&(Y>=142);rgb[select]=fields[near][0][select]
   # Pelvis overlaps the complete legs with a smooth fade; it has no hard cut plane.
   pelvis=opaque_source(ps[0]);ys=np.clip((Y-waist)/36,0,1)*(pelvis.shape[0]-1);width=44 if r==1 else 40;xs=np.clip((X-anchor[0]+width/2)/width,0,1)*(pelvis.shape[1]-1)
   hiprgb=np.stack([map_coordinates(pelvis[:,:,k].astype(float),[ys,xs],order=1,mode='nearest')for k in range(3)],2);mix=np.clip((158-Y)/17,0,1);mix=mix*mix*(3-2*mix);rgb=hiprgb*mix[:,:,None]+rgb*(1-mix[:,:,None])
   # Keep one coherent, independently drawn pelvis shell in every pose. Its own
   # curved outline covers the utility overhang consistently, avoiding a pad that
   # appears only in the frames where the old pouch projects outside the body.
   hw=56 if r==1 else 60;hc=125 if r==1 else 128
   hip=np.array(oldfit.placed(ps[0],(hc-hw/2,waist,hc+hw/2,waist+49)))
   hip_support=(hip[:,:,3]>32)&~d['protect']&~skin&~d['shirt']&(Y>=waist)
   domain|=hip_support
   blend=(hip[:,:,3].astype(float)/255)*np.where(on,np.clip((171-Y)/15,0,1),1)
   blend[~hip_support]=0;rgb=rgb*(1-blend[:,:,None])+hip[:,:,:3]*blend[:,:,None]
   pant=np.zeros((256,256,4),np.uint8);pant[domain,:3]=np.round(rgb[domain]).clip(0,255).astype('uint8');pant[domain,3]=np.where(a[:,:,3][domain]>=128,255,a[:,:,3][domain]);pant[extension,3]=255;outer=hip_support&~on;pant[outer,3]=hip[outer,3];pant[overhang&(normal[:,:,3]>=128),3]=255
   # Each boot is fitted to the actual shoe pigment/outline, not to its old box.
   boot=np.zeros_like(pant)
   for i in [far,near]:
    mask=feet[i]&~guard;y,x=np.where(mask);ratio_shape=(y.max()-y.min()+1)/(x.max()-x.min()+1);pose=3 if ratio_shape>1.05 else 2 if abs(LEGS[r][c][i][2][0]-LEGS[r][c][i][1][0])>23 else 0;part=raster_foot(bs[pose],mask);boot[mask]=part[mask]
   boot[boot[:,:,3]>0,3]=np.where(a[:,:,3][boot[:,:,3]>0]>=128,255,a[:,:,3][boot[:,:,3]>0])
   sheets['cyber-pants'].paste(Image.fromarray(pant),(c*256,r*256));sheets['cyber-boots'].paste(Image.fromarray(boot),(c*256,r*256));requirements.append({'row':r,'column':c,'pants_pixels':int(domain.sum()),'boot_pixels':int(shoe.sum())})
 for name,im in sheets.items():
  p=output/'gear'/name;p.mkdir(parents=True,exist_ok=True);im.save(p/'overlay.png',optimize=True);(p/'manifest.json').write_text(json.dumps(meta[name],separators=(',',':'))+'\n')
 (output/'fit-records.json').write_text(json.dumps(requirements,indent=2)+'\n');return output
if __name__=='__main__':print(build(sys.argv[1]if len(sys.argv)>1 else HERE/'handoff'))
