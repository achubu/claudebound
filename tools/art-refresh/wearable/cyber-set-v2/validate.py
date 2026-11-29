#!/usr/bin/env python3
"""Validate gear itself against pinned anatomy; visual review is a required gate."""
from pathlib import Path
import argparse,hashlib,itertools,json
import numpy as np
from PIL import Image
from scipy.ndimage import label
from compose import compose_loaded,BASE,BASE_HASH,ORDER,HERE
import contract
from base_cleanup import SOURCE_HASH,load_base,prepared
from ground import REFERENCE

def require(ok,message):
    if not ok:raise AssertionError(message)

def validate(fitted,write=True,allow_unreviewed=False,review_file=None):
    fitted=Path(fitted);base=np.array(load_base())
    require(hashlib.sha256(BASE.read_bytes()).hexdigest()==SOURCE_HASH,'Wrong source base')
    for name,meta in json.loads((HERE/'source-art.json').read_text())['files'].items():
        require(hashlib.sha256((HERE/name).read_bytes()).hexdigest()==meta['sha256'],'Pinned input changed: '+name)
    master=BASE.parent
    face=np.array(Image.open(master/'layers/head.png'))[:,:,3]>0
    hands=np.array(Image.open(master/'layers/hands.png'))[:,:,3]>0
    identity=np.array(Image.open(master/'identity-lock-mask.png'))>128
    raw=np.array(Image.open(BASE).convert('RGBA'))
    require(np.array_equal(base[identity],raw[identity]),'Base cleanup changed protected identity')
    if (fitted/'hero-base.png').exists():require(hashlib.sha256((fitted/'hero-base.png').read_bytes()).hexdigest()==BASE_HASH,'Generated runtime base mismatch')
    overlays={s:np.array(Image.open(fitted/s/'overlay.png').convert('RGBA')) for s in ORDER}
    overlay_images={s:Image.fromarray(a)for s,a in overlays.items()};base_image=Image.fromarray(base)
    for s,a in overlays.items():require(a.shape==base.shape,f'{s}: wrong grid')
    expected={s:np.zeros(base.shape[:2],bool) for s in ORDER};joint_samples=0
    normalized_helms={};helm_sizes={}
    for pose,layers,req,palms in contract.frames():
        r,c=pose['row'],pose['frame'];sl=(slice(r*256,(r+1)*256),slice(c*256,(c+1)*256))
        for s,mask in req.items():
            expected[s][sl]=mask
            a=overlays[s][sl][:,:,3]
            require(mask.any(),f'{s}: missing anatomy target {r},{c}')
            require((a[mask]==255).all(),f'{s}: underlayer leak / missing gear at {r},{c}: {int((a[mask]<255).sum())} required pixels')
        helm=overlays['helmet'][sl]
        labs,n=label(helm[:,:,3]>32,structure=np.ones((3,3)))
        require(n==1,f'helmet: detached outline pixels at {r},{c}')
        y,x=np.where(helm[:,:,3]>32);size=[int(x.max()-x.min()+1),int(y.max()-y.min()+1)]
        helm_sizes.setdefault(r,[]).append(size)
        local=Image.new('RGBA',(256,256));local.paste(Image.fromarray(helm),tuple(-round(v) for v in pose['head_delta']))
        norm=np.array(local)
        if r not in normalized_helms:normalized_helms[r]=norm
        require(np.array_equal(norm,normalized_helms[r]),f'helmet: size/registration drift at {r},{c}')
        # Check gear at its contacts; underlying base opacity cannot satisfy these.
        contacts=[]
        for arm in pose['arms'].values():contacts.extend(('shirt',arm[k]) for k in ['shoulder','cuff'])
        for leg in pose['legs']:
            contacts.extend(('pants',leg[k]) for k in ['hip','knee','ankle']);contacts.append(('boots',leg['ankle']))
        for _,arm,mask in palms:
            y,x=np.where(mask);w=np.array(arm['wrist']);i=np.argmin((x-w[0])**2+(y-w[1])**2)
            contacts.append(('gloves',[x[i],y[i]]))
        hd=pose['head_delta'];contacts.append(('helmet',[128+hd[0],60+hd[1]]))
        for slot,point in contacts:
            x,y=map(lambda v:int(round(v)),point)
            domain=np.zeros((256,256),bool);domain[max(0,y-2):min(256,y+3),max(0,x-2):min(256,x+3)]=True;domain&=req[slot]
            if domain.any():
                require((overlays[slot][sl][:,:,3][domain]==255).all(),f'{slot}: gear joint/contact gap {r},{c}')
                joint_samples+=int(domain.sum())
    glove=expected['gloves']
    for slot,a in overlays.items():
        forbidden=hands&~glove if slot=='gloves' else hands
        require(not (a[:,:,3][forbidden]>0).any(),f'{slot}: finger/hand foreground painted')
        if slot!='helmet':require(not (a[:,:,3][face]>0).any(),f'{slot}: face or neck painted')
    require(not (overlays['gloves'][:,:,3][~glove]>0).any(),'Glove left original palm domain')
    # Exported masks are diagnostics only; changing them cannot weaken any check above.
    combos=0;composite_checks=0
    for bits in itertools.product([False,True],repeat=6):
        slots=[s for s,on in zip(ORDER,bits) if on];a=np.array(compose_loaded(base_image,overlay_images,slots))
        if 'helmet' not in slots:require(np.array_equal(a[face],base[face]),f'{slots}: face/neck drift')
        fingers=hands&(~glove if 'gloves' in slots else np.ones_like(glove))
        require(np.array_equal(a[fingers],base[fingers]),f'{slots}: original finger foreground drift')
        for r in range(4):
            for c in range(9):
                sl=(slice(r*256,(r+1)*256),slice(c*256,(c+1)*256))
                labs,n=label(a[sl][:,:,3]>32,structure=np.ones((3,3)))
                counts=np.bincount(labs.ravel());counts[0]=0;main=counts.argmax()
                stray=(labs>0)&(labs!=main)&~identity[sl]
                require(not stray.any(),f'Composite: unprotected detached pixels at {r},{c}, slots={slots}')
                floor=int(np.where(a[sl][:,:,3]>128)[0].max())
                require(floor==REFERENCE['frames'][r*9+c]['original_ground_y'],f'Composite: ground contact drift at {r},{c}, slots={slots}')
                composite_checks+=1
        combos+=1
    hashes={s:hashlib.sha256((fitted/s/'overlay.png').read_bytes()).hexdigest() for s in ORDER}
    review=json.loads((Path(review_file)if review_file else HERE/'VISUAL-REVIEW.json').read_text())
    visual=(review.get('status')=='approved-for-integration-fixture' and review['base_sha256']==BASE_HASH and review['overlay_sha256']==hashes)
    if not allow_unreviewed:require(visual,'Visual review pending: changed or unapproved art cannot pass the handoff gate')
    report={'base_sha256':BASE_HASH,'source_base_sha256':SOURCE_HASH,'base_cleanup':prepared()[2],
            'frames':36,'slots':6,'equipment_combinations_checked':combos,'composite_frame_checks':composite_checks,'unprotected_composite_stray_pixels':0,'maximum_ground_difference_px':0,
            'coverage_source':'Pinned base planes, palm matte and rig; no fitted masks trusted',
            'required_pixels':{s:int(m.sum()) for s,m in expected.items()},'gear_joint_contact_pixels_checked':joint_samples,
            'helmet_dimensions_by_row':helm_sizes,'helmet_normalized_registration_equal':True,'detached_helmet_components':0,
            'non_helmet_face_neck_changes':0,'uncovered_underlayer_pixels':0,'exposed_finger_changes':0,
            'visual_review_matches_art':visual,'visual_review':review['checks'] if visual else 'PENDING',
            'handoff_ready':visual,'release_scope':'isolated integration fixture; garment-volume differences are recorded in proportions.json',
            'anatomical_proportions_certified':False,'game_tested':False,'overlay_sha256':hashes}
    if write:(fitted/'validation.json').write_text(json.dumps(report,indent=2)+'\n')
    return report

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('fitted',nargs='?',type=Path,default=HERE/'fitted')
    p.add_argument('--allow-unreviewed',action='store_true',help='Art preparation only; report handoff_ready=false until visual approval')
    a=p.parse_args();print(json.dumps(validate(a.fitted,allow_unreviewed=a.allow_unreviewed),indent=2))
