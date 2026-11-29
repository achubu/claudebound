#!/usr/bin/env python3
"""Compose the delivered planes and raw identity locks without the original actor/source art."""
from pathlib import Path
import argparse,hashlib
import numpy as np
from PIL import Image
EXPECTED='ce4669535fb2ac50cf56bb59fdde34181ff94accebf35f846aa67d9b5b8f2280'
def compose(folder,output):
 folder=Path(folder);canvas=Image.new('RGBA',(2304,1024))
 for name in ['feet','legs','far-arms','hips','torso','near-arms','head','hands']:
  with Image.open(folder/'layers'/(name+'.png'))as im:
   if im.size!=(2304,1024):raise ValueError('Wrong plane size: '+name)
   canvas.alpha_composite(im.convert('RGBA'))
 a=np.array(canvas);identity=np.array(Image.open(folder/'identity-lock-mask.png'))>128;raw=np.array(Image.open(folder/'identity-lock.png').convert('RGBA'));a[identity]=raw[identity]
 empty=a[:,:,3]==0;edge=np.zeros_like(empty);edge[1:]|=empty[:-1];edge[:-1]|=empty[1:];edge[:,1:]|=empty[:,:-1];edge[:,:-1]|=empty[:,1:]
 fringe=edge&(a[:,:,3]>0)&(a[:,:,0]>100)&(a[:,:,2]<a[:,:,0]*.12)&~identity;a[fringe]=0;Image.fromarray(a).save(output);sha=hashlib.sha256(Path(output).read_bytes()).hexdigest()
 if sha!=EXPECTED:raise ValueError('Composition differs from the delivered PNG: '+sha)
 return sha
if __name__=='__main__':
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('folder');p.add_argument('output');a=p.parse_args();print(compose(a.folder,a.output))
