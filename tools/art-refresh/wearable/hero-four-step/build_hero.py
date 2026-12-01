"""Art-only 20-cell hero assembly; no runtime/asset writes."""
from pathlib import Path
import argparse,hashlib,json
import numpy as np
from PIL import Image
from scipy.ndimage import label,binary_dilation,binary_erosion,map_coordinates
HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[3]
ORIGINAL=ROOT/'assets/characters/protagonist-walk9.png'
SOURCE_HASH='5c0e6e4f834f317f193e33202700ae7dbb94e0570a5c2924d48c0a079400fb42'
ROWS=['down','left','right','up'];CHOICES=[[3,5,7,1],[1,2,3,4],[1,3,5,7],[3,5,7,1]]
CUT=[76,74,74,74];YY,XX=np.indices((256,256))

def retained_hand_matte(matte,row,column):
 """Exclude an old pouch sliver accidentally included in the historical hand ROI."""
 a=np.array(matte.convert('L')).copy()
 if row==1 and column==0:a[143:154,132:137]=0
 return Image.fromarray(a)


def verify_sources():
 meta=json.loads((HERE/'SOURCE-ART.json').read_text())
 for name,data in meta['files'].items():
  if hashlib.sha256((HERE/name).read_bytes()).hexdigest()!=data['sha256']:raise ValueError('Art source changed: '+name)
 return meta

def load_original():
 meta=verify_sources();im=Image.new('RGBA',(2304,1024))
 for row,name in enumerate(ROWS):im.paste(Image.open(HERE/'sources'/f'original-{name}.png').convert('RGBA'),(0,row*256))
 if hashlib.sha256(np.array(im).tobytes()).hexdigest()!=meta['original_pixel_sha256']:raise ValueError('Original source snapshot changed')
 return im

def clean(im):
 a=np.array(im.convert('RGBA'));core=a[:,:,3]>32;labs,n=label(core,structure=np.ones((3,3)))
 counts=np.bincount(labs.ravel());counts[0]=0;main=labs==counts.argmax();support=binary_dilation(main,structure=np.ones((3,3)))
 edge=~binary_erosion(main,iterations=2);r,g,b=[a[:,:,i].astype(float)for i in range(3)]
 key=((r>160)&(g<70)&(b<70))|((g>160)&(r<70)&(b<70))|((r>180)&(b>180)&(g<70))
 a[~support|(edge&key)]=0
 return Image.fromarray(a)

def shirt_anchor(a):
 r,g,b=[a[:,:,k].astype(float)for k in range(3)];m=(b>r*1.3)&(b>g*1.12)&(r<100)&(YY>80)&(YY<140)&(a[:,:,3]>128)
 labs,n=label(m);counts=np.bincount(labs.ravel());counts[0]=0;m=labs==counts.argmax();y,x=np.where(m);lim=float(np.percentile(y,95));q=m&(YY>lim-4)&(YY<=lim+2)
 return [float(XX[q].mean()),lim]

def registration(idle,source,row):
 boxes=[(114,49,141,69),(107,40,129,59),(129,46,145,62),(110,34,145,59)];x0,y0,x1,y1=boxes[row]
 gray=np.array(source)[:,:,:3].mean(2);ref=np.array(idle)[:,:,:3].mean(2)[y0:y1,x0:x1];b=ref-ref.mean();best=(-1,0,0)
 for dy in range(-16,17):
  for dx in range(-16,17):
   q=gray[y0+dy:y1+dy,x0+dx:x1+dx];a=q-q.mean();den=np.sqrt((a*a).sum()*(b*b).sum());score=float((a*b).sum()/den)if den else -1
   if score>best[0]:best=(score,dx,dy)
 if best[0]<.8:raise ValueError(f'Uncertain original-head registration {row}: {best}')
 return best

def neck_x(a):
 r,g,b=[a[:,:,k].astype(float)for k in range(3)];m=(r>g*1.25)&(g>b*1.1)&(r>100)&(YY>=60)&(YY<74)&(a[:,:,3]>128)
 return float(XX[m].mean())

def warp(a,source_head_delta,source_waist,target_waist,bob,source_floor=None):
 dx,dy=source_head_delta
 waist_y=target_waist[1]+bob*.5;ty=[0,74+bob,waist_y,247,255];sy=[dy-bob,74+dy,source_waist[1],float(np.where(a[:,:,3]>128)[0].max())if source_floor is None else source_floor,255]
 # Preserve vertical order even when a bent leg raises its back shoe.
 if not all(sy[i+1]>sy[i]for i in range(len(sy)-1)):raise ValueError('Invalid actor registration')
 sy=np.interp(YY[:,0],ty,sy)[:,None]+np.zeros((256,256));f=np.clip((YY-74-bob)/(waist_y-74-bob),0,1)
 delta=dx*(1-f)+(source_waist[0]-target_waist[0])*f
 lower=np.clip((YY-waist_y)/(220-waist_y),0,1);delta=np.where(YY>waist_y,delta*(1-lower),delta);sx=XX+delta
 # Premultiplied sampling preserves soft edges without dark matte boxes.
 q=a.astype(float)/255;alpha=q[:,:,3];p=np.dstack([q[:,:,:3]*alpha[:,:,None],alpha]);z=np.stack([map_coordinates(p[:,:,k],[sy,sx],order=1,mode='constant')for k in range(4)],2)
 z[248:]=0
 rgb=np.divide(z[:,:,:3],z[:,:,3:4],out=np.zeros_like(z[:,:,:3]),where=z[:,:,3:4]>0);return Image.fromarray(np.round(np.dstack([rgb,z[:,:,3]])*255).clip(0,255).astype('uint8'))

def build(output):
 output=Path(output).resolve()
 if output==ROOT/'assets'or ROOT/'assets'in output.parents:raise ValueError('Cannot write runtime assets')
 output.mkdir(parents=True,exist_ok=True);source=load_original()
 sheet=Image.new('RGBA',(1280,1024));records=[]
 for row,name in enumerate(ROWS):
  idle=clean(source.crop((0,row*256,256,(row+1)*256)));idle_a=np.array(idle);target=shirt_anchor(idle_a);sheet.alpha_composite(idle,(0,row*256))
  for frame,col in enumerate(CHOICES[row],1):
   if row==1:
    im=Image.open(HERE/'sources'/f'left-walk-{frame}.png').convert('RGBA').resize((256,256),Image.Resampling.LANCZOS);im=clean(im);a=np.array(im);dx=neck_x(a)-neck_x(idle_a);dy=float(np.where(a[:,:,3]>128)[0].max())-247;score=None
   else:
    im=clean(source.crop((col*256,row*256,(col+1)*256,(row+1)*256)));a=np.array(im);score,dx,dy=registration(idle,im,row)
   bob=0 if frame%2 else 2
   posed=warp(a,(dx,dy),shirt_anchor(a),target,bob)
   # The exact original idle head/face/neck is the identity source for every pose.
   p=np.array(posed);p[:CUT[row]+bob]=0;posed=Image.fromarray(p);head=idle.crop((0,0,256,CUT[row]));posed.alpha_composite(head,(0,bob));posed=clean(posed)
   sheet.alpha_composite(posed,(frame*256,row*256));records.append({'row':row,'frame':frame,'source_original_frame':col if row!=1 else None,'generated_source':f'left-walk-{frame}.png'if row==1 else None,'head_bob':bob,'source_floor':int(np.where(a[:,:,3]>128)[0].max()),'source_head_delta':[dx,dy],'source_waist':shirt_anchor(a),'target_waist':target,'original_registration_score':score})
 sheet.save(output/'hero.png',optimize=True);sheet.resize((420,336),Image.Resampling.LANCZOS).save(output/'hero-review-84.png',optimize=True)
 for row,name in enumerate(ROWS):
  strip=sheet.crop((0,row*256,1280,(row+1)*256));strip.save(output/f'{name}-256.png',optimize=True)
  frames=[strip.crop((col*256,0,(col+1)*256,256)).resize((84,84),Image.Resampling.LANCZOS)for col in range(1,5)];frames[0].save(output/f'{name}-walk.gif',save_all=True,append_images=frames[1:],duration=250,loop=0,disposal=2)
 (output/'registration.json').write_text(json.dumps({'source_original_sha256':SOURCE_HASH,'grid':{'width':1280,'height':1024,'rows':ROWS,'columns':5,'cell':256},'walks':records},indent=2)+'\n');return output
if __name__=='__main__':
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('output',type=Path);args=p.parse_args();print(build(args.output))
