"""Verify the requested scope and import every look in an isolated game fixture."""
from pathlib import Path
import argparse,hashlib,json,shutil,subprocess,tempfile,sys
import numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import distance_transform_edt,binary_dilation,label
import build as art

def require(ok,message):
 if not ok:raise AssertionError(message)
def cells_changed(a,b):
 return [[r,c]for r in range(4)for c in range(5)if not np.array_equal(a[r*256:(r+1)*256,c*256:(c+1)*256],b[r*256:(r+1)*256,c*256:(c+1)*256])]
def validate(folder):
 folder=Path(folder);record={'baseline_main':art.BASE,'runtime_integration_tested':False,'hero':{},'looks':{}}
 bases={}
 for n in ['hero.png','hero-beltless.png']:
  im=Image.open(folder/n);require(im.mode=='RGBA'and im.size==(1280,1024),f'Wrong hero grid: {n}');a=np.array(im);old=np.array(art.image('assets/characters/hero/'+n));changed=cells_changed(a,old);require(set(map(tuple,changed))<={(1,4)},f'Hero edit escaped requested cell: {n} {changed}')
  q=a[256:512,1024:1280];ref=old[256:512,1024:1280];require(np.array_equal(q[:140],ref[:140]),f'Head/neck/torso moved: {n}');require(np.array_equal(q[110:169,156:],ref[110:169,156:]),f'Left device/hand changed: {n}')
  y,x=np.where(q[:,:,3]>128);require(y.max()==247,f'Wrong ground line: {n}');yy,xx=np.where(q[195:,:,3]>128);span=int(xx.max()-xx.min()+1);require(span<=65,f'Passing B is still a wide stride: {span}')
  feet,_=art.shoe_masks(q,1,4);bottoms=[int(np.where(m)[0].max())for m in feet];require(min(bottoms)<236 and max(bottoms)==247,f'Passing B must have a raised foot: {bottoms}')
  require(changed==[[1,4]],f'Hero pose was not corrected: {n}')
  bases[n]=im;record['hero'][n]={'changed_cells':changed,'upper_140_rows_identical':True,'device_hand_rectangle_identical':True,'foot_span_px':span,'shoe_bottoms_y':bottoms,'sha256':hashlib.sha256((folder/n).read_bytes()).hexdigest()}
 for name,(oldname,slot)in art.LOOKS.items():
  f=folder/'gear'/name;im=Image.open(f/'overlay.png');require(im.mode=='RGBA'and im.size==(1280,1024),f'Wrong look grid: {name}');a=np.array(im);m=json.loads((f/'manifest.json').read_text());require(m['look']==name and m['slot']==slot,f'Wrong manifest: {name}')
  if name in ['cyber-pants','cyber-boots']:old=art.image(f'tools/art-refresh/wearable/hero-four-step/gear/{oldname}/overlay.png');expected={(r,c)for r in [1,2]for c in range(5)}
  else:old=art.image(f'assets/characters/hero/looks/{name}/overlay.png');expected={(1,4)}
  changed=cells_changed(a,np.array(old));require(set(map(tuple,changed))<=expected,f'Accepted cells changed: {name} {changed}')
  original_meta=json.loads(art.blob(f'tools/art-refresh/wearable/hero-four-step/gear/{oldname}/manifest.json'))if name in ['cyber-pants','cyber-boots']else json.loads(art.blob(f'assets/characters/hero/looks/{name}/look.json'))
  require(m['items']==original_meta['items'],f'Item ids changed: {name}');require(set(m)=={'look','slot','items'},f'Unexpected manifest fields: {name}');require(len((f/'manifest.json').read_text().splitlines())==1,f'Manifest must be one line: {name}')
  if name in ['cyber-pants','cyber-boots']:require(set(map(tuple,changed))==expected,f'Missing side-view correction: {name}')
  for r in range(4):
   for c in range(5):require((a[r*256:(r+1)*256,c*256:(c+1)*256,3]>=128).sum()>=40,f'Missing look cell: {name} {r},{c}')
  record['looks'][name]={'changed_cells':changed,'sha256':hashlib.sha256((f/'overlay.png').read_bytes()).hexdigest()}
 # Side-view boot cores must remain on their original shoe silhouette and near
 # brown shoe pigment, rather than being located by a rectangular old foot box.
 boot=np.array(Image.open(folder/'gear/cyber-boots/overlay.png'));pants=np.array(Image.open(folder/'gear/cyber-pants/overlay.png'));b=np.array(bases['hero-beltless.png']);normal=np.array(bases['hero.png']);checks=[]
 for r in [1,2]:
  for c in range(5):
   q=b[r*256:(r+1)*256,c*256:(c+1)*256];a=boot[r*256:(r+1)*256,c*256:(c+1)*256,3];on=q[:,:,3]>24;require(not((a>=128)&~binary_dilation(on)).any(),f'Boot floats off body: {r},{c}')
   nq=normal[r*256:(r+1)*256,c*256:(c+1)*256];pa=pants[r*256:(r+1)*256,c*256:(c+1)*256,3];ux,uy,ux2,uy2=art.UTILITY[r][c];utility=(nq[:,:,3]>=128)&~on&(art.X>=ux)&(art.X<ux2)&(art.Y>=uy)&(art.Y<uy2);require((pa[utility]==255).all(),f'Default utility overhang peeks through pants: {r},{c}')
   R,G,B=[q[:,:,i].astype(float)for i in range(3)];ratio=np.divide(G-B,R-B,out=np.ones_like(R),where=R-B>8);seed=(R>G*1.5)&(G>B+4)&(ratio<.46)&(R>60)&on;window=np.zeros((256,256),bool)
   for x,y,x2,y2 in art.WINDOWS[r][c]:window[y:y2,x:x2]=True
   seed&=window;dist=distance_transform_edt(~seed);maxdist=float(dist[a>=128].max());allow=np.where(q[:,:,:3].max(2)<90,7.1,3.1);require(not((a>=128)&(dist>allow)).any(),f'Boot floats away from shoe: {r},{c}: {maxdist}')
   # A source-cyan/neutral casing is never painted by either repaired item.
   cy=(G-R>30)&(B-R>45)&(G>120)&(B>145)&on
   for look in ['cyber-pants','cyber-boots']:
    z=np.array(Image.open(folder/'gear'/look/'overlay.png'))[r*256:(r+1)*256,c*256:(c+1)*256];require(not(z[:,:,3][cy]>0).any(),f'Aetherlink screen painted: {look} {r},{c}')
   checks.append({'row':r,'column':c,'maximum_boot_distance_to_shoe_px':round(maxdist,3)})
 record['side_pose_checks']=checks;return record

def import_fixture(folder):
 folder=Path(folder).resolve();logs={}
 with tempfile.TemporaryDirectory(prefix='hero-graphics-import-')as tmp:
  root=Path(tmp);(root/'tools').mkdir();(root/'assets/characters/hero/looks').mkdir(parents=True)
  for path in ['tools/hero_look_add.py','assets/gear.js','assets/hero-wear-looks.js']:
   dest=root/path;dest.parent.mkdir(parents=True,exist_ok=True);dest.write_bytes(art.blob(path))
  for n in ['hero.png','hero-beltless.png']:shutil.copyfile(folder/n,root/'assets/characters/hero'/n)
  for name in art.LOOKS:
   if name in ['cyber-pants','cyber-boots']:continue
   for n in ['look.json','overlay.png']:
    path=f'assets/characters/hero/looks/{name}/{n}';dest=root/path;dest.parent.mkdir(parents=True,exist_ok=True);dest.write_bytes(art.blob(path))
  for name in art.LOOKS:
   r=subprocess.run([sys.executable,str(root/'tools/hero_look_add.py'),str(folder/'gear'/name),'--name',name],cwd=root,text=True,capture_output=True);out=r.stdout+r.stderr;require(r.returncode==0 and f'{name}: added ('in out and'NOT ADDED'not in out,f'Importer rejected {name}: {out}');logs[name]=out.strip()
  r=subprocess.run([sys.executable,str(root/'tools/hero_look_add.py'),'--check'],cwd=root,text=True,capture_output=True);require(r.returncode==0,'Whole importer check failed: '+r.stdout+r.stderr);logs['--check']=r.stdout.strip()
 return logs

def proofs(folder):
 folder=Path(folder);out=folder/'proofs';out.mkdir(exist_ok=True);normal=Image.open(folder/'hero.png').convert('RGBA');base=Image.open(folder/'hero-beltless.png').convert('RGBA');layers={n:Image.open(folder/'gear'/n/'overlay.png').convert('RGBA')for n in art.LOOKS};order=['cyber-pants','cyber-boots','cyber-chest','cyber-belt','cyber-gloves','neon-helm']
 for name in ['cyber-pants','cyber-boots','full-set']:
  im=(base if name=='full-set'else normal).copy()
  for n in (order if name=='full-set'else [name]):im.alpha_composite(layers[n])
  side=im.crop((0,256,1280,768));side.save(out/f'{name}-sides-256.png',optimize=True);side.resize((420,168),Image.Resampling.LANCZOS).save(out/f'{name}-sides-84.png',optimize=True)
  if name=='full-set':
   for r,direction in [(1,'left'),(2,'right')]:
    frames=[im.crop((c*256,r*256,(c+1)*256,(r+1)*256)).resize((84,84),Image.Resampling.LANCZOS)for c in range(1,5)];frames[0].save(out/f'{direction}-outfit-walk.gif',save_all=True,append_images=frames[1:],duration=250,loop=0,disposal=2)
 frames=[normal.crop((c*256,256,(c+1)*256,512)).resize((84,84),Image.Resampling.LANCZOS)for c in range(1,5)];frames[0].save(out/'left-hero-walk.gif',save_all=True,append_images=frames[1:],duration=250,loop=0,disposal=2)
 compare=Image.new('RGBA',(1280,512),(43,48,60,255));compare.alpha_composite(art.image('assets/characters/hero/hero.png').crop((0,256,1280,512)),(0,0));compare.alpha_composite(normal.crop((0,256,1280,512)),(0,256));compare.save(out/'left-walk-before-after-256.png',optimize=True)
 helmets=[n for n,(_,s)in art.LOOKS.items()if s=='helmet'];sheet=Image.new('RGBA',(1536,256),(43,48,60,255));draw=ImageDraw.Draw(sheet)
 for i,name in enumerate(helmets):
  im=base.copy()
  for n in order[:-1]+[name]:im.alpha_composite(layers[n])
  sheet.alpha_composite(im.crop((1024,256,1280,512)),(i*256,0));draw.text((i*256+2,2),name,fill='white')
 sheet.save(out/'passing-B-all-helms-256.png',optimize=True);sheet.resize((504,84),Image.Resampling.LANCZOS).save(out/'passing-B-all-helms-84.png',optimize=True)

if __name__=='__main__':
 import sys
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('folder',type=Path);a=p.parse_args();r=validate(a.folder);r['importer']=import_fixture(a.folder);proofs(a.folder);(a.folder/'validation.json').write_text(json.dumps(r,indent=2)+'\n');print(json.dumps(r,indent=2))
