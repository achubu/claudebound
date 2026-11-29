#!/usr/bin/env python3
"""Build a deterministic standalone layer/rig archive from the committed handoff."""
from pathlib import Path
import argparse,hashlib,json,zipfile
HERE=Path(__file__).parent
NAMES=['hero-underlayer.png','rig.json','validation.json','rebuild-validation.json','identity-lock.png','identity-lock-mask.png','compose_layers.py','README.md','review-84.png','down-walk.gif','left-walk.gif','right-walk.gif','up-walk.gif']
def build(output):
 base=HERE/'assembled-base';files=[base/n for n in NAMES]+sorted((base/'layers').glob('*.png'))
 if len(list((base/'layers').glob('*.png')))!=8:raise ValueError('Expected all eight planes')
 if any(not p.is_file()for p in files):raise ValueError('Missing package file')
 manifest={'files':{str(p.relative_to(base)):{'bytes':p.stat().st_size,'sha256':hashlib.sha256(p.read_bytes()).hexdigest()}for p in files}}
 def write(z,name,data):
  i=zipfile.ZipInfo(name,date_time=(1980,1,1,0,0,0));i.compress_type=zipfile.ZIP_DEFLATED;i.external_attr=0o100644<<16;z.writestr(i,data)
 output=Path(output);output.parent.mkdir(parents=True,exist_ok=True)
 with zipfile.ZipFile(output,'w')as z:
  for p in files:write(z,str(p.relative_to(base)),p.read_bytes())
  write(z,'manifest.json',(json.dumps(manifest,indent=2)+'\n').encode())
 with zipfile.ZipFile(output)as z:
  for n,m in manifest['files'].items():
   data=z.read(n);assert len(data)==m['bytes']and hashlib.sha256(data).hexdigest()==m['sha256']
 print(json.dumps({'file':str(output.resolve()),'files':len(files),'bytes':output.stat().st_size,'sha256':hashlib.sha256(output.read_bytes()).hexdigest()}))
if __name__=='__main__':
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('output');a=p.parse_args();build(a.output)
