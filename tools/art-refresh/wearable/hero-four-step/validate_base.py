"""Validate the flat 20-frame pair without trusting exported diagnostic masks."""
from pathlib import Path
import argparse,hashlib,json,zipfile
import numpy as np
from PIL import Image
from scipy.ndimage import label
from build_hero import HERE,ORIGINAL,SOURCE_HASH,ROWS,CUT,clean,warp,load_original,retained_hand_matte

FACE=[(110,43,149,73),(102,35,144,66),(121,39,151,67),(106,21,151,65)]
def require(ok,message):
 if not ok:raise AssertionError(message)
def validate(folder):
 folder=Path(folder);hero=Image.open(folder/'hero.png');beltless=Image.open(folder/'hero-beltless.png')
 require(hero.mode=='RGBA'and beltless.mode=='RGBA','Both sheets must be RGBA')
 require(hero.size==beltless.size==(1280,1024),'Wrong five-column grid')
 source=load_original();a=np.array(hero);b=np.array(beltless);records=[];data=json.loads((folder/'registration.json').read_text());poses={(p['row'],p['frame']):p for p in data['walks']}
 hand_masks=Image.open(HERE/'sources/original-hands.png').convert('L')
 total_hands=0
 for r,name in enumerate(ROWS):
  idle=clean(source.crop((0,r*256,256,(r+1)*256)));reference=np.array(idle);contact=[]
  for c in range(5):
   sl=(slice(r*256,(r+1)*256),slice(c*256,(c+1)*256));q=a[sl];t=b[sl];bob=0 if c in [0,1,3]else 2;x0,y0,x1,y1=FACE[r]
   require(np.array_equal(q[y0+bob:y1+bob,x0:x1],reference[y0:y1,x0:x1]),f'Original face/hair moved or redrawn: {r},{c}')
   require(np.array_equal(q[:80],t[:80]),f'Belt removal changed head/neck: {r},{c}')
   yy,xx=np.indices((256,256));y0_edit=[126,120,117,123][r]+(0 if c in [0,1,3]else 1)
   allowed=(yy>=y0_edit)&(yy<178)&(xx>77)&(xx<180)
   require(np.array_equal(q[~allowed],t[~allowed]),f'Changes outside belt region: {r},{c}')
   for n,cell in [('hero',q),('beltless',t)]:
    ys,xs=np.where(cell[:,:,3]>128);require(len(xs)>1500,f'Empty or truncated {n} frame {r},{c}');require(ys.max()==247,f'Uneven foot line: {n} {r},{c}')
    labs,count=label(cell[:,:,3]>32,structure=np.ones((3,3)));require(count==1,f'Detached pixels: {n} {r},{c}: {count}')
    require(not (cell[0,:,3]>0).any()and not (cell[:,0,3]>0).any()and not (cell[:,-1,3]>0).any(),'Frame touches edge')
   if c==0 or r!=1:
    original_col=0 if c==0 else poses[r,c]['source_original_frame'];mask=retained_hand_matte(hand_masks.crop((original_col*256,r*256,(original_col+1)*256,(r+1)*256)),r,original_col);rgba=Image.new('RGBA',(256,256),(255,255,255,0));rgba.putalpha(mask)
    if c:
     p=poses[r,c];rgba=warp(np.array(rgba),p['source_head_delta'],p['source_waist'],p['target_waist'],p['head_bob'],source_floor=p['source_floor'])
    protected=np.array(rgba)[:,:,3]>0;require(np.array_equal(q[protected],t[protected]),f'Original hand/fingers changed during belt removal: {r},{c}');total_hands+=int(protected.sum())
   if c in [1,3]:
    _,x=np.where(q[195:,:,3]>128);contact.append(int(x.max()-x.min()+1))
   records.append({'row':r,'frame':c,'original_head_reference_equal':True,'foot_line_y':247,'changes_outside_belt':0,'belt_removal_pixels':int(np.any(q!=t,axis=2).sum())})
  require(abs(contact[0]-contact[1])/max(contact)<=.08,f'Uneven contact stride extent {name}: {contact}')
 result={'status':'passed-flat-hero-pair','source_main_commit':'cc515133aae1768ff89909a0348b6ee2d7f88ddc','original_hero_sha256':SOURCE_HASH,'size':[1280,1024],'frames':20,'head_horizontal_motion_px':0,'head_bob_px':2,'ground_line_y':247,'outside_belt_pixel_changes':0,'original_hand_pixels_checked':total_hands,'all_head_references_match':True,'runtime_integration_tested':False,'hero_sha256':hashlib.sha256((folder/'hero.png').read_bytes()).hexdigest(),'beltless_sha256':hashlib.sha256((folder/'hero-beltless.png').read_bytes()).hexdigest(),'frames_checked':records}
 return result
if __name__=='__main__':
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('folder',type=Path);args=p.parse_args();r=validate(args.folder);(args.folder/'validation.json').write_text(json.dumps(r,indent=2)+'\n');print(json.dumps({k:v for k,v in r.items()if k!='frames_checked'},indent=2))
