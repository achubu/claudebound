"""Fit one new drawn atlas; export one overlay and a one-line manifest."""
from pathlib import Path
import argparse,json,re,shutil,tempfile
from PIL import Image
from fit_gear import fit,HERE
from validate_gear import validate

def prepare(atlas,slot,look,items,output):
 atlas=Path(atlas).resolve();output=Path(output).resolve()
 if not re.fullmatch(r'[a-z0-9][a-z0-9-]*',look):raise ValueError('Use a lowercase look name')
 if not items:raise ValueError('At least one item id is required')
 root=HERE.parents[3]
 if output==root/'assets'or root/'assets'in output.parents:raise ValueError('No runtime writes')
 source=Image.open(atlas)
 if source.mode!='RGBA'or source.getextrema()[3][0]!=0:raise ValueError('Source must have true transparent RGBA background')
 output.mkdir(parents=True,exist_ok=True)
 with tempfile.TemporaryDirectory()as work:
  fit(work,{slot:atlas});validate(work);folder=Path(work)/('neon-helm'if slot=='helmet'else slot)
  for name in ['overlay.png','review-84.png']:shutil.copyfile(folder/name,output/name)
 (output/'manifest.json').write_text(json.dumps(dict(look=look,slot=slot,items=items),separators=(',',':'))+'\n')
 return output

if __name__=='__main__':
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('atlas',type=Path);p.add_argument('--slot',required=True,choices=['shirt','pants','boots','belt','gloves','helmet']);p.add_argument('--look',required=True);p.add_argument('--items',nargs='+',required=True);p.add_argument('--output',type=Path,required=True)
 a=p.parse_args();print(prepare(a.atlas,a.slot,a.look,a.items,a.output))
