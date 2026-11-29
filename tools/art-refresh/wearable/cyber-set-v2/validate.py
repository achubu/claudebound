#!/usr/bin/env python3
"""Check every equipment combination, identity, finger foreground and clothing coverage."""
from pathlib import Path
import argparse,hashlib,itertools,json
import numpy as np
from PIL import Image
from compose import compose,BASE,BASE_HASH,ORDER,HERE

def validate(fitted, write=True):
    fitted=Path(fitted)
    base=np.array(Image.open(BASE).convert('RGBA'))
    master=BASE.parent
    face=np.array(Image.open(master/'layers/head.png'))[:,:,3]>0
    hands=np.array(Image.open(master/'layers/hands.png'))[:,:,3]>0
    glove=np.array(Image.open(fitted/'glove-domain.png'))>0
    overlays={slot:np.array(Image.open(fitted/slot/'overlay.png').convert('RGBA')) for slot in ORDER}
    for slot,a in overlays.items():
        assert a.shape==base.shape,f'{slot}: wrong grid'
        for r in range(4):
            for c in range(9):
                assert (a[r*256:(r+1)*256,c*256:(c+1)*256,3]>0).any(),f'{slot}: missing pose {r},{c}'
        forbidden=hands & ~glove if slot=='gloves' else hands
        assert not (a[:,:,3][forbidden]>0).any(),f'{slot}: finger/hand foreground painted'
        if slot!='helmet':
            assert not (a[:,:,3][face]>0).any(),f'{slot}: face or neck painted'
    for slot in ['pants','boots','shirt']:
        domain=np.array(Image.open(fitted/f'{slot}-coverage.png'))>0
        assert (overlays[slot][:,:,3][domain]==255).all(),f'{slot}: underlayer leak'
    assert not (overlays['gloves'][:,:,3][~glove]>0).any(),'Glove left original palm domain'
    combos=0
    for bits in itertools.product([False,True],repeat=6):
        slots=[slot for slot,on in zip(ORDER,bits) if on]
        a=np.array(compose(fitted,slots))
        if 'helmet' not in slots:
            assert np.array_equal(a[face],base[face]),f'{slots}: original face/neck drift'
        finger=hands & (~glove if 'gloves' in slots else np.ones_like(glove))
        assert np.array_equal(a[finger],base[finger]),f'{slots}: original finger foreground drift'
        assert (a[:,:,3][base[:,:,3]>200]>0).all(),f'{slots}: transparent hole in body'
        combos+=1
    # Independent rig-based occupancy through all moving joints, not just atlas rectangles.
    rig=json.loads((master/'rig.json').read_text())
    full=np.array(compose(fitted,ORDER));samples=0
    for frame in rig['frames']:
        r,c=frame['row'],frame['frame'];points=[]
        for arm in frame['arms'].values():
            points.extend(arm[k] for k in ['shoulder','cuff','elbow','wrist'])
        for leg in frame['legs']:points.extend(leg[k] for k in ['hip','knee','ankle'])
        # Neck is a separate articulated interface between locked head and chest.
        hd=frame['head_delta'];nx,ny=[(128,73),(132,66),(130,67),(128,71)][r]
        points.append([nx+hd[0],ny+hd[1]])
        for x,y in points:
            x=int(round(x))+c*256;y=int(round(y))+r*256
            assert full[y,x,3]>100,f'Joint gap at {r},{c}: {x%256},{y%256}'
            samples+=1
    hashes={s:hashlib.sha256((fitted/s/'overlay.png').read_bytes()).hexdigest() for s in ORDER}
    reviewed=json.loads((HERE/'VISUAL-REVIEW.json').read_text())
    visual_matches=reviewed['base_sha256']==BASE_HASH and reviewed['overlay_sha256']==hashes
    report={'base_sha256':BASE_HASH,'frames':36,'slots':6,'equipment_combinations_checked':combos,
            'joint_anchor_samples':samples,'covered_cloth_pixels':{s:int((np.array(Image.open(fitted/f'{s}-coverage.png'))>0).sum()) for s in ['pants','boots','shirt']},
            'non_helmet_face_neck_changes':0,'uncovered_underlayer_pixels':0,'unpainted_finger_changes':0,
            'visual_review_matches_art':visual_matches,
            'visual_review':reviewed['checks'] if visual_matches else 'PENDING: changed art must be looked at; numeric validation is not visual approval.',
            'game_tested':False,'overlay_sha256':hashes}
    if write:(fitted/'validation.json').write_text(json.dumps(report,indent=2)+'\n')
    return report

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('fitted',nargs='?',type=Path,default=HERE/'fitted');a=p.parse_args()
    print(json.dumps(validate(a.fitted),indent=2))
