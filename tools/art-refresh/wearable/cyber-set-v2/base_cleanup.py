"""Remove detached, unprotected head fringe; source art and identity pixels stay intact."""
from pathlib import Path
from functools import lru_cache
import argparse,hashlib,io,json
import numpy as np
from PIL import Image
from scipy.ndimage import label,binary_dilation

HERE=Path(__file__).resolve().parent
MASTER=HERE.parent/'layered-master/assembled-base'
SOURCE=MASTER/'hero-underlayer.png'
SOURCE_HASH='ce4669535fb2ac50cf56bb59fdde34181ff94accebf35f846aa67d9b5b8f2280'
BASE_HASH='ce827c98945cea40762e4d17863ba8c8f936e471d78a60d8bf59ffeb487a0480'

def clean_pixels(source,head,identity):
    result=source.copy();mask=np.zeros(source.shape[:2],bool);cores=0
    for r in range(4):
        for c in range(9):
            sl=(slice(r*256,(r+1)*256),slice(c*256,(c+1)*256))
            a=source[sl];labs,n=label(a[:,:,3]>32,structure=np.ones((3,3)))
            size=np.bincount(labs.ravel());size[0]=0;main=labs==size.argmax()
            # Only source head noise is eligible. Original facial AA is protected.
            seeds=(labs>0)&~main&~identity[sl]&(head[sl][:,:,3]>0)
            cores+=int(seeds.sum())
            # Keep a full 8-neighbour antialiasing ring; remove even faint distant ghosts.
            region=~binary_dilation(main,structure=np.ones((3,3)),iterations=1)
            region&=~identity[sl]&(head[sl][:,:,3]>0)
            mask[sl]=region
    result[mask]=0
    if not np.array_equal(result[identity],source[identity]):raise AssertionError('Protected original identity changed')
    return result,mask,{'detached_core_pixels_removed':cores,'head_fringe_pixels_removed':int(mask.sum()),'protected_pixel_changes':0}

@lru_cache(maxsize=1)
def prepared():
    if hashlib.sha256(SOURCE.read_bytes()).hexdigest()!=SOURCE_HASH:raise ValueError('Wrong source base')
    source=np.array(Image.open(SOURCE).convert('RGBA'))
    head=np.array(Image.open(MASTER/'layers/head.png').convert('RGBA'))
    identity=np.array(Image.open(MASTER/'identity-lock-mask.png'))>128
    cleaned,mask,report=clean_pixels(source,head,identity)
    from ground import warp_sheet,REFERENCE
    cleaned=np.array(warp_sheet(Image.fromarray(cleaned)))
    if not np.array_equal(cleaned[identity],source[identity]):raise AssertionError('Ground preparation changed identity')
    report['ground_adjusted_frames']=sum(f['original_ground_y']!=f['source_ground_y']for f in REFERENCE['frames'])
    f=io.BytesIO();Image.fromarray(cleaned).save(f,format='PNG',optimize=True)
    report.update({'source_base_sha256':SOURCE_HASH,'base_sha256':hashlib.sha256(f.getvalue()).hexdigest()})
    return f.getvalue(),mask,report

def load_base(path=SOURCE):
    path=Path(path);digest=hashlib.sha256(path.read_bytes()).hexdigest()
    if digest==BASE_HASH:return Image.open(path).convert('RGBA')
    if digest!=SOURCE_HASH:raise ValueError('Wrong hero base; expected pinned source or cleaned render base')
    data,_,report=prepared()
    if report['base_sha256']!=BASE_HASH:raise ValueError('Cleaned base differs from approved pixels')
    return Image.open(io.BytesIO(data)).convert('RGBA')

def write_base(folder):
    folder=Path(folder);folder.mkdir(parents=True,exist_ok=True)
    data,mask,report=prepared()
    if report['base_sha256']!=BASE_HASH:raise ValueError('Cleaned base differs from approved pixels')
    (folder/'hero-base.png').write_bytes(data)
    Image.fromarray((mask*255).astype('uint8')).save(folder/'base-fringe-mask.png',optimize=True)
    im=Image.open(io.BytesIO(data));rows={}
    im.resize((756,336),Image.Resampling.LANCZOS).save(folder/'base-review-84.png',optimize=True)
    for r,name in enumerate(['down','left','right','up']):
        f=folder/f'base-{name}.png';im.crop((0,r*256,2304,(r+1)*256)).save(f,optimize=True)
        rows[name]=hashlib.sha256(f.read_bytes()).hexdigest()
    report={**report,'row_sha256':rows}
    (folder/'base-cleanup.json').write_text(json.dumps(report,indent=2)+'\n')
    return report

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('output_folder',type=Path)
    a=p.parse_args();root=HERE.parents[3];out=a.output_folder.resolve()
    if out==root/'assets' or root/'assets' in out.parents:raise ValueError('Cannot write runtime assets')
    print(json.dumps(write_base(out),indent=2))
