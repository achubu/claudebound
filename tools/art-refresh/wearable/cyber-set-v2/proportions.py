"""Independent original-sprite comparison; garment width is not a bone measurement."""
from pathlib import Path
import argparse,hashlib,json
import numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import label
from compose import HERE,compose,ORDER
from base_cleanup import load_base,MASTER,BASE_HASH

ORIGINAL_HASH='5c0e6e4f834f317f193e33202700ae7dbb94e0570a5c2924d48c0a079400fb42'

def shirt_mask(a):
    r,g,b=[a[:,:,k].astype(float)for k in range(3)];yy=np.arange(256)[:,None]
    mask=(b>r*1.12)&(b>g*1.05)&(g<120)&(b<160)&(a[:,:,3]>128)&(yy>63)&(yy<140)
    labs,n=label(mask)
    if not n:return mask
    counts=np.bincount(labs.ravel());counts[0]=0
    return labs==counts.argmax()

def pants_mask(a):
    rgb=a[:,:,:3].astype(float)
    distance=lambda color:np.sum((rgb-np.array(color))**2,axis=2)
    tan=distance([152,119,81])
    return (tan<distance([95,50,28]))&(tan<distance([223,155,108]))&(tan<distance([40,50,70]))&(a[:,:,3]>128)

def cross_width(mask,point,radius=18):
    x,y=map(lambda v:int(round(v)),point);lo=max(0,x-radius);hi=min(256,x+radius+1)
    selected=mask[max(0,y-1):min(256,y+2),lo:hi].any(0);labs,n=label(selected)
    if not n:return None
    ids=np.where(selected)[0];near=ids[np.argmin(abs(ids+lo-x))];xs=np.where(labs==labs[near])[0]
    return int(xs.max()-xs.min()+1)

def compare(original,output,fitted=None):
    original=Path(original);output=Path(output);output.mkdir(parents=True,exist_ok=True)
    if hashlib.sha256(original.read_bytes()).hexdigest()!=ORIGINAL_HASH:raise ValueError('Wrong original reference sprite')
    fitted=Path(fitted)if fitted else HERE/'fitted'
    ref=Image.open(original).convert('RGBA');base=load_base();full=compose(fitted,ORDER)
    orig=np.array(ref);current=np.array(base);equipped=np.array(full);lock=np.array(Image.open(MASTER/'identity-lock-mask.png'))>128
    hands=np.array(Image.open(MASTER/'layers/hands.png'))[:,:,3]>0
    rig=json.loads((MASTER/'rig.json').read_text())['frames'];rows=[]
    for pose in rig:
        r,c=pose['row'],pose['frame'];sl=(slice(r*256,(r+1)*256),slice(c*256,(c+1)*256));a,b=orig[sl],current[sl]
        masks=[shirt_mask(q)for q in [a,b]];measurements={}
        for name,y in [('shoulder_line',90),('upper_chest',100),('lower_chest',110),('waist',120)]:
            t=np.clip((y-65)/65,0,1);offset=pose['head_delta'][1]*(1-t)+pose['waist_delta'][1]*t;y=round(y+offset);widths=[]
            for m in masks:
                xs=np.where(m[max(0,y-1):min(256,y+2)].any(0))[0];widths.append(int(xs.max()-xs.min()+1)if len(xs)else None)
            measurements[name]={'original_px':widths[0],'base_px':widths[1],'change_percent':round(100*(widths[1]/widths[0]-1),1)if all(widths)else None}
        ground=[int(np.where(q[:,:,3]>128)[0].max())for q in [a,b,equipped[sl]]]
        leg_sections=[];pant_masks=[pants_mask(q)for q in [a,b]]
        for leg in pose['legs']:
            hip,knee,ankle=[np.array(leg[k])for k in ['hip','knee','ankle']]
            points={'upper_thigh':hip*.65+knee*.35,'calf':knee*.5+ankle*.5}
            leg_sections.append({'track':leg['track'],'sections':{n:{'position':point.tolist(),'original_cloth_width':cross_width(pant_masks[0],point),'base_cloth_width':cross_width(pant_masks[1],point)}for n,point in points.items()}})
        arm_sections=[]
        for role,arm in pose['arms'].items():
            elbow,wrist=[np.array(arm[k])for k in ['elbow','wrist']];point=(elbow+wrist)/2
            widths=[]
            for q in [a,b]:
                rr,g,bb=[q[:,:,k].astype(float)for k in range(3)];skin=(rr-g>45)&(rr>150)&(g>85)&(bb>55)&(q[:,:,3]>128)
                widths.append(cross_width(skin,point,radius=14))
            arm_sections.append({'role':role,'forearm_midpoint':point.tolist(),'original_visible_skin_width':widths[0],'base_visible_skin_width':widths[1],'occluded_hand':arm.get('occluded_hand',False)})
        def bounds(q):
            y,x=np.where(q[:,:,3]>128);return [int(x.min()),int(y.min()),int(x.max()+1),int(y.max()+1)]
        rows.append({'row':r,'frame':c,'protected_rgba_changes':int(np.any(a[lock[sl]]!=b[lock[sl]],axis=1).sum()),
                     'hand_rgba_changes':int(np.any(a[hands[sl]]!=b[hands[sl]],axis=1).sum()),'ground_y_original':ground[0],'ground_y_base':ground[1],'ground_y_equipped':ground[2],
                     'garment_cross_sections':measurements,'leg_garment_sections':leg_sections,'visible_arm_sections':arm_sections,'opaque_bounds_original':bounds(a),'opaque_bounds_base':bounds(b)})
    report={'reference_sha256':ORIGINAL_HASH,'base_sha256':BASE_HASH,'overlay_sha256':{s:hashlib.sha256((fitted/s/'overlay.png').read_bytes()).hexdigest()for s in ORDER},'frames':rows,'protected_feature_changes':sum(r['protected_rgba_changes']for r in rows),
            'hand_pixel_changes':sum(r['hand_rgba_changes']for r in rows),'maximum_ground_difference_px':max(abs(r['ground_y_base']-r['ground_y_original'])for r in rows),
            'maximum_equipped_ground_difference_px':max(abs(r['ground_y_equipped']-r['ground_y_original'])for r in rows),
            'scope':'Protected face/neck features and hands are exact. Hair, belt/pouch, wrist devices and shoes were intentionally removed. Shirt, trouser and visible-skin cross-sections are image-space proxies; clothing, shading, devices and limb overlap prevent certification of hidden bone lengths or anatomy. Visible bounds include intentional accessory/hair changes.',
            'appearance_finding':'The new underlayer shirt is slimmer than the original loose polo, especially front and left views. It is not an exact original clothing-silhouette replacement; review the comparisons before treating body-volume matching as complete.',
            'anatomical_proportions_certified':False}
    (output/'proportions.json').write_text(json.dumps(report,indent=2)+'\n')
    proof=Image.new('RGBA',(768,1120),(75,78,85,255));d=ImageDraw.Draw(proof)
    for r in range(4):
        for j,(im,name)in enumerate([(ref,'Original'),(base,'Prepared underlayer'),(full,'Equipped')]):
            proof.alpha_composite(im.crop((0,r*256,256,(r+1)*256)),(j*256,r*280+24));d.text((j*256+6,r*280+4),name,fill='white')
        strip=Image.new('RGBA',(756,252),(75,78,85,255))
        for j,im in enumerate([ref,base,full]):strip.alpha_composite(im.crop((0,r*256,2304,(r+1)*256)).resize((756,84),Image.Resampling.LANCZOS),(0,j*84))
        strip.save(output/(['down','left','right','up'][r]+'-comparison.png'),optimize=True)
    proof.save(output/'idle-comparison.png',optimize=True)
    return report

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--original',type=Path,default=HERE.parents[3]/'assets/characters/protagonist-walk9.png');p.add_argument('--output',type=Path,default=HERE/'review/proportions')
    p.add_argument('--fitted',type=Path,default=HERE/'fitted')
    a=p.parse_args();r=compare(a.original,a.output,a.fitted);print(json.dumps({k:v for k,v in r.items()if k!='frames'},indent=2))
