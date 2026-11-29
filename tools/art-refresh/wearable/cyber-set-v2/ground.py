"""Shared per-frame foot contact calibration; ankle and all higher anchors stay fixed."""
from pathlib import Path
import json
import numpy as np
from PIL import Image
HERE=Path(__file__).resolve().parent
REFERENCE=json.loads((HERE/'ground-reference.json').read_text())

def limit_floor(image,row,frame):
    a=np.array(image);floor=REFERENCE['frames'][row*9+frame]['original_ground_y']
    # A partial base alpha plus a partial boot alpha can become opaque when layered.
    # Keep the calibrated contact line as a common clipping boundary for every layer.
    a[floor+1:]=0
    return Image.fromarray(a)

def warp_cell(image,row,frame):
    ref=REFERENCE['frames'][row*9+frame];hinge=ref['ankle_hinge_y'];old=ref['source_ground_y'];new=ref['original_ground_y']
    if old==new:return limit_floor(image,row,frame)
    if min(old,new)<=hinge:raise ValueError('Invalid ground/ankle constraint')
    scale=(new-hinge)/(old-hinge)
    warped=image.transform((256,256),Image.Transform.AFFINE,(1,0,0,0,1/scale,hinge-hinge/scale),Image.Resampling.BICUBIC)
    a=np.array(warped);source=np.array(image);yy=np.arange(256)[:,None];a[yy[:,0]<=hinge]=source[yy[:,0]<=hinge]
    return limit_floor(Image.fromarray(a),row,frame)

def warp_sheet(image):
    out=Image.new('RGBA',image.size)
    for r in range(4):
        for c in range(9):out.paste(warp_cell(image.crop((c*256,r*256,(c+1)*256,(r+1)*256)),r,c),(c*256,r*256))
    return out
