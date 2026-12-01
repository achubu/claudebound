"""Offline flat-sheet checks; intentionally does not invoke the retired 36-cell importer."""
from pathlib import Path
import argparse,hashlib,itertools,json
import numpy as np
from PIL import Image
from scipy.ndimage import binary_dilation,label
from fit_gear import HERE,ITEMS,SLOTS,Y,X

def require(ok,message):
 if not ok:raise AssertionError(message)
def validate(folder):
 folder=Path(folder);normal=Image.open(HERE/'hero.png').convert('RGBA');beltless=Image.open(HERE/'hero-beltless.png').convert('RGBA');base=np.array(beltless)
 masks={n:np.array(Image.open(folder/f'{n}-domain.png'))>0 for n in ['shirt','pants','boots','hair','protected','hands','gloves']}
 images={};records=[]
 for name,ids in ITEMS.items():
  f=folder/name;im=Image.open(f/'overlay.png');m=json.loads((f/'manifest.json').read_text());require(im.mode=='RGBA'and im.size==(1280,1024),f'Wrong grid: {name}');require(m['items']==ids,f'Wrong item ids: {name}')
  require(m['slot']==('helmet'if name not in SLOTS[:-1]else name),f'Wrong slot: {name}');require(len((f/'manifest.json').read_text().splitlines())==1,f'Manifest must be one line: {name}')
  a=np.array(im);require(not(a[:,:,3][masks['protected']]>0).any(),f'Aetherlink overpainted: {name}')
  if name in ['pants','boots','shirt','belt']:require(not(a[:,:,3][masks['hands']]>0).any(),f'Hands/forearms overpainted: {name}')
  target=masks[name]if name in ['shirt','pants','boots']else masks['hair']if m['slot']=='helmet'else masks['gloves']if name=='gloves'else None
  if target is not None:require((a[:,:,3][target]==255).all(),f'Clothing/head coverage gap: {name}')
  for r in range(4):
   for c in range(5):
    q=a[r*256:(r+1)*256,c*256:(c+1)*256];require(q[:,:,3].sum()>1000,f'Empty cell: {name} {r},{c}')
    require(not q[0,:,3].any()and not q[:,0,3].any()and not q[:,-1,3].any()and not q[248:,:,3].any(),f'Clipped or below ground: {name} {r},{c}')
    # Fixed directional helmet, only the same 2px bob as the canonical head.
    if m['slot']=='helmet':
     ref=a[r*256:(r+1)*256,:256];bob=2 if c in [2,4]else 0;shift=np.zeros_like(ref);shift[bob:]=ref[:256-bob]
     require(np.array_equal(q,shift),f'Helmet pulses/slides: {name} {r},{c}')
  images[name]=im;records.append(dict(look=m['look'],slot=m['slot'],frames=20,sha256=hashlib.sha256((f/'overlay.png').read_bytes()).hexdigest()))
 # All 64 base/slot combinations, on every pose. No hidden underlayer or clear patch.
 face=(base[:,:,3]>128)&(np.tile(Y,(4,5))<76)
 R,G,B=[base[:,:,i].astype(float)for i in range(3)];face&=(R>G+10)&(G>B+8)
 for bits in itertools.product([False,True],repeat=6):
  outfit=(beltless if bits[3]else normal).copy()
  for bit,name in zip(bits,SLOTS):
   if bit:outfit.alpha_composite(images[name])
  a=np.array(outfit);require(np.array_equal(a[masks['protected']],base[masks['protected']]),'Aetherlink changes in combination')
  if not bits[-1]:require(np.array_equal(a[face],base[face]),'Face or neck changes without helmet')
 return dict(status='passed-offline-art-checks',grid=[1280,1024],frames_per_look=20,looks=records,cyber_combinations=64,combination_pose_checks=1280,helmet_pose_checks=120,protected_device_overpaint=0,runtime_integration_tested=False)
if __name__=='__main__':
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('folder',type=Path);a=p.parse_args();result=validate(a.folder);(a.folder/'validation.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result,indent=2))
