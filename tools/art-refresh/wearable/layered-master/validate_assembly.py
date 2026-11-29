#!/usr/bin/env python3
import argparse,json,hashlib
from pathlib import Path
import numpy as np
from PIL import Image
HERE=Path(__file__).parent;ROOT=HERE.parents[3]
def validate(folder,heads):
 folder=Path(folder);actor=folder/('actor.png'if(folder/'actor.png').exists()else'hero-underlayer.png');a=np.array(Image.open(actor).convert('RGBA'));orig=np.array(Image.open(ROOT/'assets/characters/protagonist-walk9.png').convert('RGBA'));rig=json.loads((folder/'rig.json').read_text());h=json.loads((Path(heads)/'report.json').read_text());regs={(r,c):(dx,dy)for r,c,dx,dy,_ in h['registration']};identity=np.array(Image.open(folder/'identity-lock-mask.png'))>128
 assert a.shape==(1024,2304,4),'Wrong grid'
 assert np.array_equal(a[identity],orig[identity]),'Original identity drift'
 boxes=[[(115,49,140,53),(125,54,131,61),(122,63,135,66)],[(108,40,117,44),(104,46,109,50),(108,52,116,56)],[(140,45,144,48),(145,49,149,52),(141,54,147,58)],[]];bad=[];samples=0
 for p in rig['frames']:
  r,c=p['row'],p['frame'];cell=a[r*256:(r+1)*256,c*256:(c+1)*256];o=orig[r*256:(r+1)*256,c*256:(c+1)*256];dx,dy=regs[r,c]
  for x,y,x2,y2 in boxes[r]:assert np.array_equal(cell[y+dy:y2+dy,x+dx:x2+dx],o[y+dy:y2+dy,x+dx:x2+dx]),'Core face patch drift'
  joints=[]
  for role,arm in p['arms'].items():joints += [(role,j,arm[j],arm[b],arm[e]if e else None)for j,b,e in[('cuff','shoulder','elbow'),('elbow','cuff','wrist'),('wrist','elbow',None)]]
  for leg in p['legs']:joints.append((leg['track'],'ankle',leg['ankle'],leg['knee'],None))
  for role,name,v,b,e in joints:
   v=np.array(v,float);d=v-np.array(b);d/=max(.1,np.linalg.norm(d))
   for t in range(-3,4):
    q=v+d*t if t<0 or e is None else v+(np.array(e)-v)/max(.1,np.linalg.norm(np.array(e)-v))*t;x,y=np.round(q).astype(int);samples+=1
    if not(0<=x<256 and 0<=y<256)or cell[y,x,3]<80:bad.append([r,c,role,name,t])
 assert not bad,f'Joint gaps: {bad}'
 yy=np.arange(1024)[:,None]%256;r,g,b=[a[:,:,k].astype(float)for k in range(3)];cyan=(b>170)&(g>155)&(r<150)&(yy>90)&(yy<178)&(a[:,:,3]>128);assert not cyan.any(),'Device pixels remain'
 digest=hashlib.sha256(actor.read_bytes()).hexdigest();assert digest=='ce4669535fb2ac50cf56bb59fdde34181ff94accebf35f846aa67d9b5b8f2280','Rebuild differs from approved art'
 report={'frames':36,'actor_sha256':digest,'identity_rgba_drift':0,'joint_samples':samples,'joint_gaps':bad,'cyan_device_pixels':0,'exact_rebuild':True};(folder/'rebuild-validation.json').write_text(json.dumps(report,indent=2)+'\n');return report
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('folder');p.add_argument('heads');a=p.parse_args();print(json.dumps(validate(a.folder,a.heads),indent=2))
