"""Register generated waistband art, preserving the original hero outside its belt domain."""
from pathlib import Path
import argparse,json,zipfile
import numpy as np
from PIL import Image
from scipy.ndimage import binary_dilation,binary_fill_holes,binary_propagation,label,shift
from build_hero import HERE,ROOT,clean,ROWS,shirt_anchor,warp,retained_hand_matte

def hue_skin(a,ratio=.49):
 r,g,b=[a[:,:,i].astype(float)for i in range(3)];return (r>100)&(r-g>30)&((g-b)<(r-b)*ratio)&(g-b>10)&(a[:,:,3]>128)
def navy(a):
 r,g,b=[a[:,:,i].astype(float)for i in range(3)];return (b>r*1.2)&(b>g*1.08)&(r<115)&(a[:,:,3]>32)
def cyan(a):
 r,g,b=[a[:,:,i].astype(float)for i in range(3)];return (g-r>30)&(b-r>45)&(g>120)&(b>145)&(a[:,:,3]>128)
def register(original,generated):
 mask=navy(original);mask[90:]=False
 if mask.sum()<60:raise ValueError('Missing shirt registration reference')
 best=(float('inf'),0,0)
 for dy in range(-10,11):
  for dx in range(-10,11):
   candidate=shift(generated.astype(float),(dy,dx,0),order=0,mode='constant')
   delta=candidate[mask,:3]-original[mask,:3];error=float(np.mean(delta*delta))+float((candidate[:,:,3][mask]<128).mean())*10000
   if error<best[0]:best=(error,dx,dy)
 error,dx,dy=best
 return shift(generated,(dy,dx,0),order=0,mode='constant'),[dx,dy,error]

def build(folder):
 folder=Path(folder)
 original_hands=Image.open(HERE/'sources/original-hands.png').convert('L')
 registration_data=json.loads((folder/'registration.json').read_text());poses={(p['row'],p['frame']):p for p in registration_data['walks']}
 hero=Image.open(folder/'hero.png').convert('RGBA');out=np.array(hero);allowed=np.zeros(out.shape[:2],bool);protected=allowed.copy();records=[]
 for r in range(4):
  for c in range(5):
   sl=(slice(r*256+80,r*256+208),slice(c*256+64,c*256+192));old=np.array(hero)[sl]
   edited=Image.open(HERE/'sources'/f'beltless-{r}-{c}.png').convert('RGBA').resize((256,256),Image.Resampling.LANCZOS);edited=np.array(clean(edited))
   original=np.array(Image.fromarray(old).resize((256,256),Image.Resampling.NEAREST));edited,reg=register(original,edited)
   edited=np.array(Image.fromarray(edited).resize((128,128),Image.Resampling.LANCZOS))
   # Foreground is identified in both aligned drawings: removed leather cannot seed skin.
   seeds=hue_skin(old,.42)&binary_dilation(hue_skin(edited,.42),iterations=1)
   labs,n=label(seeds);size=np.bincount(labs.ravel());keep=size>=18;keep[0]=False;seeds=keep[labs]
   skin=binary_propagation(seeds,mask=hue_skin(old,.51)&binary_dilation(hue_skin(edited,.51),iterations=2))
   skin=binary_fill_holes(binary_dilation(skin,iterations=1))
   old_core=cyan(old);supported=old_core&binary_dilation(cyan(edited),iterations=3)
   labs,n=label(old_core);keep=np.zeros(n+1,bool)
   for index in range(1,n+1):
    component=labs==index
    if (component&supported).sum()>=max(2,component.sum()*.25):keep[index]=True
   core=keep[labs];device=binary_dilation(core,iterations=7)
   # The casing's corner bolts lie outside a Manhattan-radius cyan halo.
   # Keep the complete original device rectangle, anchored to its largest screen.
   sizes=np.bincount(labs.ravel());sizes[0]=0
   if sizes.max()>0:
    ay,ax=np.where(labs==sizes.argmax());device[max(0,ay.min()-8):min(128,ay.max()+9),max(0,ax.min()-8):min(128,ax.max()+9)]=True
   rr,gg,bb=[old[:,:,i].astype(float)for i in range(3)];metal=device&(old[:,:,3]>0)
   skin|=binary_dilation(core,iterations=1)
   dark=(old[:,:,:3].max(2)-old[:,:,:3].min(2)<30)&(old[:,:,:3].max(2)<105)&(old[:,:,3]>32)
   skin|=dark&binary_dilation(skin,iterations=2)
   # Original finger mattes travel through exactly the same geometric transform.
   if c==0 or r!=1:
    column=0 if c==0 else poses[r,c]['source_original_frame']
    matte=retained_hand_matte(original_hands.crop((column*256,r*256,(column+1)*256,(r+1)*256)),r,column)
    mask_image=Image.new('RGBA',(256,256),(255,255,255,0));mask_image.putalpha(matte)
    if c:
     record=poses[r,c];mask_image=warp(np.array(mask_image),record['source_head_delta'],record['source_waist'],record['target_waist'],record['head_bob'],source_floor=record['source_floor'])
    skin|=np.array(mask_image)[80:208,64:192,3]>0
   cloth=navy(old)&binary_dilation(navy(edited),iterations=1)
   # Dark shirt outlines, but no brown leather, stay part of the unchanged shirt.
   cloth|=binary_dilation(cloth)&(bb>=rr*.9)&(gg>=rr*.9)
   guard=skin|metal|cloth
   y0=[126,120,117,123][r]+(0 if c in [0,1,3]else 1)
   yy,xx=np.indices((128,128));roi=(yy>=y0-80)&(yy<98)&(xx>13)&(xx<116)
   mask=roi&~guard
   # Every other pixel comes directly from hero.png, including all heads and feet.
   q=old.copy();q[mask]=edited[mask];out[sl]=q;allowed[sl]=roi;protected[sl]=guard&roi
   records.append({'row':r,'frame':c,'source_translation_2x':reg[:2],'registration_error':round(reg[2],2),'changed_pixels':int(np.any(q!=old,axis=2).sum())})
 # Removing a pouch can leave its translucent outline detached beside the arm.
 # Clean only within the authorized waist edit domain; identity pixels stay locked.
 for r in range(4):
  for c in range(5):
   sl=(slice(r*256,(r+1)*256),slice(c*256,(c+1)*256));a=out[sl];labs,n=label(a[:,:,3]>32,structure=np.ones((3,3)));counts=np.bincount(labs.ravel());counts[0]=0
   support=binary_dilation(labs==counts.argmax(),structure=np.ones((3,3)));a[~support&allowed[sl]]=0
 Image.fromarray(out).save(folder/'hero-beltless.png',optimize=True);Image.fromarray((allowed*255).astype('uint8')).save(folder/'belt-edit-domain.png',optimize=True);Image.fromarray((protected*255).astype('uint8')).save(folder/'belt-foreground-lock.png',optimize=True)
 Image.fromarray(out).resize((420,336),Image.Resampling.LANCZOS).save(folder/'beltless-review-84.png',optimize=True)
 (folder/'belt-removal-registration.json').write_text(json.dumps(records,indent=2)+'\n')
 for r,name in enumerate(ROWS):Image.fromarray(out).crop((0,r*256,1280,(r+1)*256)).save(folder/f'beltless-{name}-256.png',optimize=True)
 return folder/'hero-beltless.png'
if __name__=='__main__':
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('folder',type=Path);a=p.parse_args();print(build(a.folder))
