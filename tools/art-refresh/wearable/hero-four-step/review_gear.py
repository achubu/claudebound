"""Make full-resolution/game-size proofs from exactly the delivered flat sheets."""
from pathlib import Path
import argparse,itertools,json
from PIL import Image,ImageDraw
from fit_gear import HERE,ITEMS,SLOTS,ROWS

def review(folder):
 folder=Path(folder);normal=Image.open(HERE/'hero.png').convert('RGBA');beltless=Image.open(HERE/'hero-beltless.png').convert('RGBA')
 images={name:Image.open(folder/name/'overlay.png').convert('RGBA')for name in ITEMS}
 proof=Image.new('RGBA',(7*256,4*256),(43,48,60,255));draw=ImageDraw.Draw(proof)
 for i,name in enumerate(['base']+SLOTS):
  im=(beltless if name=='belt'else normal).copy()
  if name!='base':im.alpha_composite(images[name])
  for r in range(4):proof.alpha_composite(im.crop((0,r*256,256,(r+1)*256)),(i*256,r*256));draw.text((i*256+3,r*256+3),name,fill='white')
 proof.save(folder/'individual-slots-256.png',optimize=True)
 helmets=Image.new('RGBA',(6*256,4*256),(43,48,60,255));draw=ImageDraw.Draw(helmets)
 for i,name in enumerate(['neon-helm','sunforged','galecrest','thornward','stormcaller','chronoguard']):
  full=beltless.copy()
  for slot in SLOTS[:-1]:full.alpha_composite(images[slot])
  full.alpha_composite(images[name]);full.save(folder/name/'outfit-256.png',optimize=True);full.resize((420,336),Image.Resampling.LANCZOS).save(folder/name/'outfit-84.png',optimize=True)
  for r in range(4):helmets.alpha_composite(full.crop((0,r*256,256,(r+1)*256)),(i*256,r*256));draw.text((i*256+3,r*256+3),name,fill='white')
 helmets.save(folder/'helmets-256.png',optimize=True);helmets.resize((504,336),Image.Resampling.LANCZOS).save(folder/'helmets-84.png',optimize=True)
 # Four directional idle views of every equip/unequip state, at actual game scale.
 combinations=Image.new('RGBA',(8*4*84,8*96),(43,48,60,255));draw=ImageDraw.Draw(combinations)
 for i,bits in enumerate(itertools.product([False,True],repeat=6)):
  im=(beltless if bits[3]else normal).copy()
  for enabled,name in zip(bits,SLOTS):
   if enabled:im.alpha_composite(images[name])
  x=(i%8)*336;y=(i//8)*96;draw.text((x+2,y),'+'.join(n.replace('neon-helm','helm')for n,b in zip(SLOTS,bits)if b)or 'base',fill='white')
  for r in range(4):combinations.alpha_composite(im.crop((0,r*256,256,(r+1)*256)).resize((84,84),Image.Resampling.LANCZOS),(x+r*84,y+12))
 combinations.save(folder/'combinations-84.png',optimize=True)
 return folder
if __name__=='__main__':
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('folder',type=Path);print(review(p.parse_args().folder))
