#!/usr/bin/env python3
"""Compose art fixtures; Claude owns adapting runtime equipment integration."""
from pathlib import Path
import argparse, hashlib
from PIL import Image
from base_cleanup import BASE_HASH,load_base

HERE=Path(__file__).resolve().parent
BASE=HERE.parent/'layered-master/assembled-base/hero-underlayer.png'
ORDER=['pants','boots','shirt','belt','gloves','helmet']

def compose_loaded(base_image,overlay_images,slots):
    unknown=set(slots)-set(ORDER)
    if unknown:raise ValueError(f'Unknown slots: {sorted(unknown)}')
    im=base_image.copy()
    for slot in ORDER:
        if slot in slots:
            overlay=overlay_images[slot]
            if overlay.size!=im.size:raise ValueError('Overlay grid differs from base')
            im.alpha_composite(overlay)
    return im

def compose(fitted,slots,base=BASE):
    return compose_loaded(load_base(base),{s:Image.open(Path(fitted)/s/'overlay.png').convert('RGBA')for s in ORDER if s in slots},slots)

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('output',type=Path)
    p.add_argument('--fitted',type=Path,default=HERE/'fitted')
    p.add_argument('--slots',nargs='*',choices=ORDER,default=ORDER)
    a=p.parse_args()
    root=HERE.parents[3];out=a.output.resolve()
    if out==root/'assets' or root/'assets' in out.parents:raise ValueError('Cannot write runtime assets')
    out.parent.mkdir(parents=True,exist_ok=True)
    compose(a.fitted,a.slots).save(out,optimize=True)
