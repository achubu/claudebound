#!/usr/bin/env python3
"""Art-only compiler for the pinned layered hero. Never writes runtime assets."""
from pathlib import Path
import argparse, hashlib, importlib.util, itertools, json
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import binary_dilation, distance_transform_edt, label, map_coordinates

HERE = Path(__file__).resolve().parent
MASTER = HERE.parent / 'layered-master'
BASE = MASTER / 'assembled-base'
BASE_HASH = 'ce4669535fb2ac50cf56bb59fdde34181ff94accebf35f846aa67d9b5b8f2280'
spec = importlib.util.spec_from_file_location('actor', MASTER / 'assemble_actor.py')
actor = importlib.util.module_from_spec(spec)
spec.loader.exec_module(actor)
P = actor.P
YY, XX = np.indices((256, 256))
SIZE = (2304, 1024)
SLOTS = ['pants', 'boots', 'shirt', 'belt', 'gloves', 'helmet']
ITEMS = {'pants':['galeweavePants','mossweavePants'], 'boots':['boots','cloudstepBoots'],
         'shirt':['sunwovenShirt','timewornShirt'], 'belt':['scarabBelt','stormglassBelt','hourglassBelt'],
         'gloves':['ember','thornhideGloves','tempestGloves'], 'helmet':['neonVisor']}

def blank():
    return Image.new('RGBA', (256,256))

def covered(part, target, grow=0):
    """Extend artwork's nearest solid edge over an underlayer seam; no cloth repaint."""
    a = np.array(part)
    solid = a[:,:,3] > 180
    if not solid.any():
        raise ValueError('Empty fitted part')
    target = np.asarray(target).astype(bool)
    if grow:
        target = binary_dilation(target, iterations=grow)
    missing = target & (a[:,:,3] < 255)
    _, indices = distance_transform_edt(~solid, return_indices=True)
    a[missing,:3] = a[indices[0][missing], indices[1][missing], :3]
    a[missing,3] = 255
    return Image.fromarray(a)

def clip(part, mask):
    a = np.array(part)
    a[mask] = 0
    return Image.fromarray(a)

def translated(im, delta):
    out = blank()
    out.alpha_composite(im, (round(delta[0]),round(delta[1])))
    return out

def warp_body(body, hd, wd):
    f = np.clip((YY-65)/65,0,1)
    sx = XX-hd[0]*(1-f)-wd[0]*f
    sy = YY-hd[1]*(1-f)-wd[1]*f
    a = np.array(body)
    q = np.stack([map_coordinates(a[:,:,k].astype(float),[sy,sx],order=1,mode='constant') for k in range(4)],2)
    return Image.fromarray(q.clip(0,255).astype('uint8'))

def parts(name, rows, cols):
    path = HERE/'sources'/f'{name}-atlas.png'
    if path.exists():
        return actor.cells(path,rows,cols)
    return [actor.cells(HERE/'sources'/f'{name}-row-{r}.png',1,cols)[0] for r in range(rows)]

def render(output):
    output = Path(output).resolve()
    root = HERE.parents[3]
    if output == root/'assets' or root/'assets' in output.parents:
        raise ValueError('Art compiler cannot write runtime assets')
    if hashlib.sha256((BASE/'hero-underlayer.png').read_bytes()).hexdigest()!=BASE_HASH:
        raise ValueError('Base changed; refit and review required')
    pinned=json.loads((HERE/'source-art.json').read_text())
    for name,meta in pinned['files'].items():
        if hashlib.sha256((HERE/name).read_bytes()).hexdigest()!=meta['sha256']:
            raise ValueError('Source changed; refit and review required: '+name)
    output.mkdir(parents=True,exist_ok=True)
    rig = json.loads((BASE/'rig.json').read_text())
    fm = json.loads((HERE/'foot-calibration.json').read_text())
    base = Image.open(BASE/'hero-underlayer.png').convert('RGBA')
    planes = {n:Image.open(BASE/'layers'/f'{n}.png').convert('RGBA') for n in ['feet','legs','hips','far-arms','torso','near-arms','head','hands']}
    chest = [[p] for p in parts('chest',1,4)[0]]
    oldshirt = [[p] for p in actor.cells(MASTER/'sources/torso-turnaround.png',1,4)[0]]
    pants = parts('pants',4,3)
    boots = parts('boots',4,4)
    belts = parts('belt',1,4)[0]
    helmets2 = parts('helmet',2,2)
    helmets = [helmets2[0][0],helmets2[0][1],helmets2[1][0],helmets2[1][1]]
    gloves2 = parts('gloves',2,2)
    gloves = [gloves2[0][0],gloves2[0][1],gloves2[1][0],gloves2[1][1]]
    palm_template = HERE/'palm-template.png'
    oldgloves = Image.open(palm_template if palm_template.exists() else HERE.parent/'cyber-gloves/overlay.png').convert('RGBA')
    sheets = {s:Image.new('RGBA',SIZE) for s in SLOTS}
    target_sheets = {s:Image.new('L',SIZE) for s in ['pants','boots','shirt']}
    hand_masks = Image.new('L',SIZE)
    for pose in rig['frames']:
        r,c = pose['row'],pose['frame']
        box=(c*256,r*256,(c+1)*256,(r+1)*256)
        layers = {n:np.array(im.crop(box)) for n,im in planes.items()}
        hd = np.array(pose['head_delta']); wd = np.array(pose['waist_delta'])
        opaque = {n:a[:,:,3]>32 for n,a in layers.items()}
        hand = layers['hands'][:,:,3]>0; head = layers['head'][:,:,3]>0
        arms = opaque['near-arms']|opaque['far-arms']
        # Continuous hip-knee-ankle mesh uses exactly the base's three control points.
        trouser = blank()
        for leg in pose['legs']:
            i=leg['track']
            trouser.alpha_composite(actor.mesh_strip(pants[r][i+1],[leg[k] for k in ['hip','knee','ankle']],mid=.52,width=.96))
        hip = pants[r][0]
        pw,ph=P['pelvis_size'][r]; centre=np.array(P['pelvis_waist_centres'][r])+wd
        trouser.alpha_composite(hip.resize((pw+2,ph),Image.Resampling.LANCZOS),(round(centre[0]-(pw+2)/2),round(centre[1]-2)))
        pants_target=(opaque['legs']|opaque['hips']) & ~(arms|hand|opaque['torso']|head)
        trouser=covered(trouser,opaque['legs']|opaque['hips'])
        trouser=clip(trouser,arms|hand|opaque['torso']|head)
        sheets['pants'].alpha_composite(trouser,(c*256,r*256))
        # Short boots share the pinned sole/ankle poses, never a mirrored walk strip.
        shoe=blank()
        for i in sorted(range(2), key=lambda i:fm['ankles'][r][c][i][1]):
            shoe.alpha_composite(actor.foot_part(boots,fm,r,c,i))
        shoe=covered(shoe,opaque['feet'])
        sheets['boots'].alpha_composite(shoe,(c*256,r*256))
        # Torso, far sleeve caps, near sleeve caps are individually attached.
        body,caps=actor.shirt_sources(chest,r)
        _,original_caps=actor.shirt_sources(oldshirt,r)
        body=covered(warp_body(body,hd,wd),opaque['torso'])
        far=blank(); near=blank(); sleeve_target=np.zeros((256,256),bool)
        for role, arm in pose['arms'].items():
            shoulder=np.array(arm['shoulder']); cuff=np.array(arm['cuff'])
            name=('right' if role=='L' else 'left') if r==0 else ('left' if role=='L' else 'right') if r==3 else 'profile_left' if r==1 else 'profile_right'
            sr=('L' if r==1 else 'R') if r in (1,2) else role
            cap=actor.affine(caps[name],P['shoulders'][r][sr],P['cap_source_cuffs'][sr][r],shoulder,cuff)
            oldcap=actor.affine(original_caps[name],P['shoulders'][r][sr],P['cap_source_cuffs'][sr][r],shoulder,cuff)
            target=np.array(oldcap)[:,:,3]>32
            cap=covered(cap,target,1)
            (near if arm['near'] else far).alpha_composite(cap)
            if arm['near']:sleeve_target|=target
        far=clip(far,opaque['torso']|opaque['near-arms']|head|hand)
        shirt=blank();shirt.alpha_composite(far);shirt.alpha_composite(body);shirt.alpha_composite(near)
        shirt=clip(shirt,head|hand)
        # Bare forearms must remain in front of the body when crossing its silhouette.
        near_skin=opaque['near-arms'] & ~binary_dilation(sleeve_target,iterations=2)
        shirt=clip(shirt,near_skin)
        sheets['shirt'].alpha_composite(shirt,(c*256,r*256))
        shirt_target=(opaque['torso']|sleeve_target)&~(head|hand|near_skin)
        # Belt sits on the waistband, with independent front/profile/rear artwork.
        belt=blank();bw=[62,44,42,64][r];bh=[15,15,15,15][r]
        belt.alpha_composite(belts[r].resize((bw,bh),Image.Resampling.LANCZOS),(round(centre[0]-bw/2),round(centre[1]-5)))
        belt=clip(belt,arms|hand|head)
        sheets['belt'].alpha_composite(belt,(c*256,r*256))
        # Existing original-palm regions provide the exact fingerless glove boundaries.
        ga=np.array(oldgloves.crop(box)); mask=(ga[:,:,3]>80)&hand
        # The original left device obscured one hand in the legacy glove mask.
        # Derive any missing palm from this actor's wrist direction; leave distal fingers bare.
        visible_arms=[a for a in pose['arms'].values() if not a.get('occluded_hand')]
        distances=np.stack([(XX-a['wrist'][0])**2+(YY-a['wrist'][1])**2 for a in visible_arms])
        for ai,arm in enumerate(visible_arms):
            region=hand & (distances.argmin(0)==ai)
            if (mask & region).sum()>=8:continue
            wrist=np.array(arm['wrist']);axis=wrist-np.array(arm['elbow']);axis/=max(.1,np.linalg.norm(axis))
            along=(XX-wrist[0])*axis[0]+(YY-wrist[1])*axis[1]
            length=np.percentile(along[region],90)
            mask|=region & (along<=max(4,length*.58))
        labs,n=label(mask);glove=blank();protected=np.zeros((256,256),bool)
        for k in range(1,n+1):
            gy,gx=np.where(labs==k)
            if len(gx)<5:continue
            x0,y0,x1,y1=gx.min(),gy.min(),gx.max()+1,gy.max()+1
            idx=0 if r in (0,3) else 2 if r==1 else 3
            part=gloves[idx].resize((x1-x0,y1-y0),Image.Resampling.LANCZOS)
            q=blank();q.alpha_composite(part,(x0,y0));q=covered(q,labs==k);q=clip(q,labs!=k)
            glove.alpha_composite(q);protected|=labs==k
        sheets['gloves'].alpha_composite(glove,(c*256,r*256))
        hand_masks.paste(Image.fromarray((protected*255).astype('uint8')),(c*256,r*256))
        # Helm is fitted to the bald head only; its own chin guard outline is retained.
        head_core=layers['head'][:,:,3]>16
        hs=helmets[r];hb=np.where(head_core & (YY<70+hd[1]))
        x0,x1=hb[1].min(),hb[1].max()+1;y0,y1=hb[0].min(),hb[0].max()+1
        hw=x1-x0+10;hh=y1-y0+12
        helm=blank();helm.alpha_composite(hs.resize((hw,hh),Image.Resampling.LANCZOS),(x0-5,y0-3))
        headtarget=head_core & (YY<68+hd[1])
        helm=covered(helm,headtarget)
        sheets['helmet'].alpha_composite(helm,(c*256,r*256))
        for slot,t in [('pants',pants_target),('boots',opaque['feet']),('shirt',shirt_target)]:
            target_sheets[slot].paste(Image.fromarray((t*255).astype('uint8')),(c*256,r*256))
    for slot,im in sheets.items():
        p=output/slot;p.mkdir(exist_ok=True);im.save(p/'overlay.png',optimize=True)
        (p/'manifest.json').write_text(json.dumps({'look':'cyber-set-v2-'+slot,'slot':slot,'items':ITEMS[slot],'base_sha256':BASE_HASH,'cleaned':False,'integration':'layered-base-v2; do not import against legacy actor'},indent=2)+'\n')
        Image.alpha_composite(base,im).resize((756,336),Image.Resampling.LANCZOS).save(p/'review-84.png',optimize=True)
    for slot,im in target_sheets.items():im.save(output/f'{slot}-coverage.png',optimize=True)
    hand_masks.save(output/'glove-domain.png',optimize=True)
    full=base.copy()
    for slot in SLOTS:full.alpha_composite(sheets[slot])
    full.save(output/'full-set.png',optimize=True)
    full.resize((756,336),Image.Resampling.LANCZOS).save(output/'full-set-84.png',optimize=True)
    unhelmed=base.copy()
    for slot in SLOTS[:-1]:unhelmed.alpha_composite(sheets[slot])
    unhelmed.save(output/'full-set-no-helmet.png',optimize=True)
    unhelmed.resize((756,336),Image.Resampling.LANCZOS).save(output/'no-helmet-84.png',optimize=True)
    # Every pose in full resolution, and all slots independently on the same four idle views.
    for r,name in enumerate(['down','left','right','up']):
        strip=full.crop((0,r*256,2304,(r+1)*256));strip.save(output/f'{name}-256.png',optimize=True)
        frames=[strip.crop((c*256,0,(c+1)*256,256)).resize((168,168),Image.Resampling.LANCZOS) for c in range(1,9)]
        frames[0].save(output/f'{name}-walk.gif',save_all=True,append_images=frames[1:],duration=125,loop=0,disposal=2)
    proof=Image.new('RGBA',(7*256,4*256),(63,65,72,255));draw=ImageDraw.Draw(proof)
    for i,slot in enumerate(['base']+SLOTS):
        im=base.copy()
        if slot!='base':im.alpha_composite(sheets[slot])
        for r in range(4):proof.alpha_composite(im.crop((0,r*256,256,(r+1)*256)),(i*256,r*256));draw.text((i*256+6,r*256+6),slot,fill='white')
    proof.save(output/'individual-slots-256.png',optimize=True)
    return sheets

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('output',nargs='?',default=HERE/'fitted');args=p.parse_args();render(args.output)
