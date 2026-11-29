"""Anatomy requirements derived from pinned inputs, never from fitted output masks."""
from pathlib import Path
import json
import numpy as np
from PIL import Image
from scipy.ndimage import label
from ground import warp_cell,REFERENCE

HERE=Path(__file__).resolve().parent
BASE=HERE.parent/'layered-master/assembled-base'
YY,XX=np.indices((256,256))
# One fixed source placement per independent view. Only head translation varies.
HELM_BOXES=[(101,20,155,79),(95,15,149,79),(104,20,156,79),(102,21,154,79)]
HEAD_END=[72,65,65,67]
BELT_WIDTH=[62,44,42,64]

def largest(mask):
    labs,n=label(mask,structure=np.ones((3,3)))
    if not n:raise ValueError('Empty anatomy mask')
    size=np.bincount(labs.ravel());size[0]=0
    return labs==size.argmax()

def palm_regions(pose,hand,template):
    arms=[(role,arm) for role,arm in pose['arms'].items() if not arm.get('occluded_hand')]
    distances=np.stack([(XX-a['wrist'][0])**2+(YY-a['wrist'][1])**2 for _,a in arms])
    nearest=distances.argmin(0);mask=(template[:,:,3]>80)&hand
    for i,(_,arm) in enumerate(arms):
        region=hand & (nearest==i)
        if not region.any():raise ValueError('Visible wrist has no original hand')
        if (mask&region).sum()<8:
            wrist=np.array(arm['wrist']);axis=wrist-np.array(arm['elbow']);axis/=np.linalg.norm(axis)
            along=(XX-wrist[0])*axis[0]+(YY-wrist[1])*axis[1]
            mask|=region & (along<=max(4,np.percentile(along[region],90)*.58))
    # Retain the original domain, excluding isolated fragments just as in the old fit.
    labs,n=label(mask);size=np.bincount(labs.ravel());keep=size>=5;keep[0]=False;mask=keep[labs]
    return [(role,arm,mask&(nearest==i)) for i,(role,arm) in enumerate(arms) if (mask&(nearest==i)).any()]

def required(pose,layers,template):
    r=pose['row'];hd=np.array(pose['head_delta']);wd=np.array(pose['waist_delta'])
    a={k:v[:,:,3]>32 for k,v in layers.items()}
    hand=layers['hands'][:,:,3]>0;head=layers['head'][:,:,3]>0
    arms=a['near-arms']|a['far-arms']
    pants=(a['legs']|a['hips'])&~(arms|hand|a['torso']|head)
    # The original sleeve cloth is navy. Skin and dark outline are not shirt coverage.
    sleeve=np.zeros((256,256),bool)
    for name in ['near-arms','far-arms']:
        q=layers[name];rgb=q[:,:,:3].astype(float)
        sleeve|=(q[:,:,3]>64)&(rgb[:,:,2]>rgb[:,:,0]*1.2)&(rgb[:,:,2]>rgb[:,:,1]*1.05)
    # Far sleeve cloth can be hidden by the torso or foreground arm in the base.
    far=layers['far-arms'];rgb=far[:,:,:3].astype(float)
    farcloth=(far[:,:,3]>64)&(rgb[:,:,2]>rgb[:,:,0]*1.2)&(rgb[:,:,2]>rgb[:,:,1]*1.05)
    sleeve&=~(farcloth&(a['torso']|a['near-arms']))
    shirt=(a['torso']|sleeve)&~(head|hand)
    # Bare foreground skin deliberately passes over the torso and waist.
    near=layers['near-arms'];rgb=near[:,:,:3].astype(float)
    skin=(near[:,:,3]>32)&(rgb[:,:,0]>rgb[:,:,1]*1.2)&(rgb[:,:,1]>rgb[:,:,2]*1.1)
    shirt&=~skin
    helm=largest((layers['head'][:,:,3]>32)&(YY<HEAD_END[r]+hd[1]))
    centre=np.array([(128,128),(132,126),(128,126),(128,127)][r])+wd
    belt=(abs(XX-centre[0])<BELT_WIDTH[r]/2-5)&(YY>=round(centre[1]-1))&(YY<round(centre[1]+5))&~(arms|hand|head)
    palms=palm_regions(pose,hand,template)
    gloves=np.zeros((256,256),bool)
    for _,_,m in palms:gloves|=m
    feet=a['feet']&(YY<=REFERENCE['frames'][r*9+pose['frame']]['original_ground_y'])
    return {'pants':pants,'boots':feet,'shirt':shirt,'belt':belt,'gloves':gloves,'helmet':helm},palms

def frames():
    rig=json.loads((BASE/'rig.json').read_text())['frames']
    planes={n:Image.open(BASE/'layers'/f'{n}.png').convert('RGBA') for n in ['feet','legs','hips','far-arms','torso','near-arms','head','hands']}
    template=Image.open(HERE/'palm-template.png').convert('RGBA')
    for pose in rig:
        r,c=pose['row'],pose['frame'];box=(c*256,r*256,(c+1)*256,(r+1)*256)
        layers={n:np.array(warp_cell(im.crop(box),r,c)) for n,im in planes.items()}
        req,palms=required(pose,layers,np.array(template.crop(box)))
        yield pose,layers,req,palms
