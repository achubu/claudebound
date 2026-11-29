#!/usr/bin/env python3
"""Independent review probes; delivered overlays are never modified."""
from pathlib import Path
import json,shutil,sys,tempfile
import numpy as np
from PIL import Image
from scipy.ndimage import label

HERE=Path(__file__).resolve().parent.parent
sys.path.insert(0,str(HERE))
from validate import validate

def main():
    master=HERE.parent/'layered-master/assembled-base'
    rig=json.loads((master/'rig.json').read_text())['frames']
    heads=Image.open(master/'layers/head.png')
    yy,xx=np.indices((256,256));widths=[]
    for r in range(4):
        row=[]
        for c in range(9):
            a=np.array(heads.crop((c*256,r*256,(c+1)*256,(r+1)*256)))
            hd=rig[r*9+c]['head_delta'];y,x=np.where((a[:,:,3]>16)&(yy<70+hd[1]))
            row.append(int(x.max()-x.min()+11))
        widths.append(row)
    a=np.array(Image.open(HERE/'fitted/helmet/overlay.png'))
    labs,_=label(a[:,:,3]>32,structure=np.ones((3,3)));sizes=np.bincount(labs.ravel())[1:]
    with tempfile.TemporaryDirectory() as tmp:
        fitted=Path(tmp)/'fitted';shutil.copytree(HERE/'fitted',fitted)
        sparse=np.zeros_like(a)
        for r in range(4):
            for c in range(9):
                y,x=np.argwhere(a[r*256:(r+1)*256,c*256:(c+1)*256,3]>200)[0]
                sparse[r*256+y,c*256+x]=a[r*256+y,c*256+x]
        Image.fromarray(sparse).save(fitted/'helmet/overlay.png')
        result=validate(fitted,write=False)
    print(json.dumps({'helmet_target_widths':widths,'detached_helmet_single_pixels':int((sizes==1).sum()),
                     'detached_helmet_two_pixel_components':int((sizes==2).sum()),
                     'one_pixel_per_frame_helmet_fixture':{k:result[k] for k in ['equipment_combinations_checked','joint_anchor_samples','uncovered_underlayer_pixels','visual_review_matches_art']}},indent=2))

if __name__=='__main__':main()
