"""Manifest-driven gear candidates and deterministic integration bundles. Art tools only."""
from pathlib import Path
import argparse,hashlib,json,os,shutil,tempfile,zipfile
from PIL import Image
from atlas import inspect,LAYOUTS
from compose import HERE,ORDER
from base_cleanup import BASE_HASH,prepared

def digest(path):return hashlib.sha256(Path(path).read_bytes()).hexdigest()
def profile_signature():
    paths=[HERE/n for n in ['pipeline.py','build_set.py','contract.py','atlas.py','ground.py','base_cleanup.py','proportions.py','compose.py','validate.py','ground-reference.json','foot-calibration.json']]+[HERE.parent/'layered-master/assembled-base/rig.json',HERE.parent/'layered-master/assemble_actor.py']
    return hashlib.sha256(''.join(digest(p)for p in paths).encode()).hexdigest()
def safe_output(path):
    path=Path(path).resolve();root=HERE.parents[3]
    if path==root/'assets'or root/'assets'in path.parents:raise ValueError('No runtime assets writes')
    return path
def read_item(path):
    path=Path(path).resolve();item=json.loads(path.read_text())
    if item.get('schema_version')!=1:raise ValueError('Unsupported item schema')
    if item.get('slot')not in LAYOUTS:raise ValueError('Unknown slot')
    if not isinstance(item.get('look'),str)or not item['look']or any(x not in 'abcdefghijklmnopqrstuvwxyz0123456789-_'for x in item['look']):raise ValueError('Invalid look ID')
    if not isinstance(item.get('items'),list)or not item['items']or not all(isinstance(x,str)and x for x in item['items']):raise ValueError('Expected item IDs')
    source=(path.parent/item['atlas']).resolve()
    if digest(source)!=item['atlas_sha256']:raise ValueError('Atlas changed; inspect/register the new source first')
    name,rows,cols=LAYOUTS[item['slot']];_,metadata=inspect(source,rows,cols)
    if item.get('view_layout')!=[rows,cols]:raise ValueError('Declared layout differs from slot contract')
    if item.get('fit_profile_sha256')!=profile_signature():raise ValueError('Rig/fitting profile changed; register a new candidate version')
    return item,source,metadata

def scaffold(slot,atlas,look,items,output):
    output=safe_output(output)
    if output.exists():raise ValueError('Candidate folder already exists; use a new version')
    _,rows,cols=LAYOUTS[slot];_,metadata=inspect(atlas,rows,cols)
    item={'schema_version':1,'look':look,'slot':slot,'items':items,'atlas':'source.png','atlas_sha256':digest(atlas),'view_layout':[rows,cols],'base_sha256':BASE_HASH,'fit_profile_sha256':profile_signature(),'review_status':'unreviewed'}
    if not look or any(x not in 'abcdefghijklmnopqrstuvwxyz0123456789-_'for x in look):raise ValueError('Invalid look ID')
    if not items or not all(isinstance(x,str)and x for x in items):raise ValueError('Expected item IDs')
    output.mkdir(parents=True);shutil.copyfile(atlas,output/'source.png')
    (output/'item.json').write_text(json.dumps(item,indent=2)+'\n');(output/'source-slices.json').write_text(json.dumps(metadata,indent=2)+'\n')
    return output/'item.json'

def frame_metadata():
    rig=json.loads((HERE.parent/'layered-master/assembled-base/rig.json').read_text());frames={}
    for pose in rig['frames']:
        r,c=pose['row'],pose['frame'];name=['down','left','right','up'][r]+'/'+('idle'if c==0 else f'walk-{c}')
        frames[name]={'frame':{'x':c*256,'y':r*256,'w':256,'h':256},'rotated':False,'trimmed':False,'spriteSourceSize':{'x':0,'y':0,'w':256,'h':256},'sourceSize':{'w':256,'h':256},'duration':125,
                      'sockets':{'head_translation':pose['head_delta'],'waist_translation':pose['waist_delta'],'arms':pose['arms'],'legs':pose['legs']}}
    animations={}
    for view in ['down','left','right','up']:
        animations[view+'-idle']=[view+'/idle'];animations[view+'-walk']=[view+f'/walk-{c}'for c in range(1,9)]
    return {'schema_version':1,'frames':frames,'animations':animations,'meta':{'size':{'w':2304,'h':1024},'cell':[256,256],'rows':['down','left','right','up'],'draw_order':ORDER,'base_sha256':BASE_HASH,'fit_profile_sha256':profile_signature(),'trim_frames':False}}

def fit(item_path,output,original=None):
    from build_set import render
    from validate import validate
    item,source,metadata=read_item(item_path);output=safe_output(output)
    original=Path(original)if original else HERE.parents[3]/'assets/characters/protagonist-walk9.png'
    if not original.exists():raise ValueError('Original sprite missing; supply --original for the reference audit')
    if item.get('base_sha256')!=BASE_HASH:raise ValueError('Candidate targets a different prepared base')
    fingerprint=hashlib.sha256(json.dumps(item,sort_keys=True).encode()).hexdigest()
    if output.exists():
        record=output/'candidate.json'
        if record.exists():
            previous=json.loads(record.read_text())
            if previous.get('fingerprint')==fingerprint and all((output/n).exists()and digest(output/n)==h for n,h in previous.get('artifact_sha256',{}).items())and previous.get('artifact_sha256'):return output
        raise ValueError('Output exists with different or modified assets; use a new candidate version')
    root=HERE.parents[3]
    if output==root/'assets'or root/'assets'in output.parents:raise ValueError('No runtime assets writes')
    output.parent.mkdir(parents=True,exist_ok=True)
    # Atomic promotion only after a complete build and numerical verification.
    with tempfile.TemporaryDirectory(dir=output.parent)as tmp:
        work=Path(tmp)/'fitted';name=LAYOUTS[item['slot']][0]
        render(work,source_overrides={name:source});report=validate(work,write=False,allow_unreviewed=True)
        slot=work/item['slot'];manifest=json.loads((slot/'manifest.json').read_text());manifest.update({'look':item['look'],'items':item['items'],'source_sha256':item['atlas_sha256'],'review_status':'unreviewed'})
        (slot/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
        from proportions import compare
        compare(original,work/'proportions',fitted=work)
        (work/'frames.json').write_text(json.dumps(frame_metadata(),indent=2)+'\n')
        shutil.copyfile(source,work/'source.png')
        artifacts={str(p.relative_to(work)):digest(p)for p in work.rglob('*')if p.is_file()}
        (work/'candidate.json').write_text(json.dumps({'item':item,'fingerprint':fingerprint,'artifact_sha256':artifacts,'source_slices':metadata,'numerical_checks_passed':True,'handoff_ready':False,'approval_required':'Review candidate overlay, joints, all poses and original-proportion comparison; do not publish automatically','overlay_sha256':digest(slot/'overlay.png')},indent=2)+'\n')
        os.replace(work,output)
    return output

def approve(candidate,note):
    from validate import validate
    candidate=safe_output(candidate);info=json.loads((candidate/'candidate.json').read_text())
    if info['item'].get('fit_profile_sha256')!=profile_signature():raise ValueError('Candidate fitting profile is stale')
    if digest(candidate/'source.png')!=info['item']['atlas_sha256']:raise ValueError('Candidate source changed')
    validate(candidate,write=False,allow_unreviewed=True)
    reference=json.loads((candidate/'proportions/proportions.json').read_text())
    if reference['base_sha256']!=BASE_HASH or reference['overlay_sha256']!={s:digest(candidate/s/'overlay.png')for s in ORDER}:raise ValueError('Original reference evidence is stale')
    if not note.strip():raise ValueError('A review note is required')
    review={'status':'approved-for-integration-fixture','base_sha256':BASE_HASH,'overlay_sha256':{s:digest(candidate/s/'overlay.png')for s in ORDER},'checks':[note],'game_tested':False,'item':info['item']}
    (candidate/'review.json').write_text(json.dumps(review,indent=2)+'\n')
    return candidate/'review.json'

def bundle(output,candidate=None):
    from validate import validate
    fitted=Path(candidate)if candidate else HERE/'fitted'
    if candidate:
        info=json.loads((fitted/'candidate.json').read_text())
        if info['item'].get('fit_profile_sha256')!=profile_signature():raise ValueError('Candidate fitting profile is stale')
    review=fitted/'review.json'if candidate else HERE/'VISUAL-REVIEW.json'
    if not review.exists():raise ValueError('Visual approval missing; inspect the candidate before approval/export')
    report=validate(fitted,write=False,review_file=review)
    files={'hero-base.png':prepared()[0],'frames.json':(json.dumps(frame_metadata(),indent=2)+'\n').encode(),'validation.json':(json.dumps(report,indent=2)+'\n').encode()}
    for s in ORDER:
        for n in ['overlay.png','manifest.json']:files[f'{s}/{n}']=(fitted/s/n).read_bytes()
    files['README.md']=('Prepared 36-frame gear integration fixture\n\nLoad hero-base.png for every equipment state. Composite equipped overlays in this order: '+', '.join(ORDER)+'.\nUse frames.json for fixed rectangles, animation names and anatomical sockets. Item IDs are in each slot manifest. Do not apply legacy cleanup patches. Read proportions.json: the underlayer garment silhouette differs from the original, and hidden anatomy is not certified. Integration/live testing remains required.\n').encode()
    # The reference comparison is evidence, not a claim of identical shirt volume.
    reference=fitted/'proportions/proportions.json'if candidate else HERE/'review/proportions/proportions.json'
    if not reference.exists():raise ValueError('Original-proportion audit missing; run proportions.py before export')
    proportion=json.loads(reference.read_text())
    if proportion.get('base_sha256')!=BASE_HASH or proportion.get('protected_feature_changes')!=0:raise ValueError('Stale/failed original-proportion comparison')
    if proportion.get('overlay_sha256')!=report['overlay_sha256']:raise ValueError('Proportion evidence does not match delivered overlays')
    files['proportions.json']=reference.read_bytes()
    files['integration.json']=(json.dumps({'schema_version':1,'base':'hero-base.png','base_sha256':BASE_HASH,'draw_order':ORDER,'frames':'frames.json','reference_scope':proportion['scope'],'original_clothing_volume_matches':False,'anatomical_proportions_certified':False,'game_tested':False},indent=2)+'\n').encode()
    files['checksums.json']=(json.dumps({n:hashlib.sha256(v).hexdigest()for n,v in sorted(files.items())},indent=2)+'\n').encode()
    output=safe_output(output)
    if output.exists():raise ValueError('Bundle already exists; use a versioned filename')
    output.parent.mkdir(parents=True,exist_ok=True)
    with zipfile.ZipFile(output,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=9)as z:
        for n,data in sorted(files.items()):
            info=zipfile.ZipInfo(n,(2020,1,1,0,0,0));info.compress_type=zipfile.ZIP_DEFLATED;z.writestr(info,data)
    return output

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);s=p.add_subparsers(dest='command',required=True)
    c=s.add_parser('new');c.add_argument('--slot',choices=ORDER,required=True);c.add_argument('--atlas',type=Path,required=True);c.add_argument('--look',required=True);c.add_argument('--items',nargs='+',required=True);c.add_argument('--out',type=Path,required=True)
    c=s.add_parser('fit');c.add_argument('item',type=Path);c.add_argument('--out',type=Path,required=True);c.add_argument('--original',type=Path)
    c=s.add_parser('approve');c.add_argument('candidate',type=Path);c.add_argument('--reviewed',action='store_true',required=True);c.add_argument('--note',required=True)
    c=s.add_parser('bundle');c.add_argument('output',type=Path);c.add_argument('--candidate',type=Path)
    a=p.parse_args()
    if a.command=='new':print(scaffold(a.slot,a.atlas,a.look,a.items,a.out))
    elif a.command=='fit':print(fit(a.item,a.out,a.original))
    elif a.command=='approve':print(approve(a.candidate,a.note))
    else:print(bundle(a.output,a.candidate))
