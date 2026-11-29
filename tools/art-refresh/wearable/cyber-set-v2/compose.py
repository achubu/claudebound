#!/usr/bin/env python3
"""Compose art fixtures; Claude owns adapting runtime equipment integration."""
from pathlib import Path
import argparse, hashlib
from PIL import Image
from base_cleanup import BASE_HASH,load_base

HERE=Path(__file__).resolve().parent
BASE=HERE.parent/'layered-master/assembled-base/hero-underlayer.png'
ORDER=['pants','boots','shirt','belt','gloves','helmet']

def compose(fitted, slots, base=BASE):
    unknown=set(slots)-set(ORDER)
    if unknown:raise ValueError(f'Unknown slots: {sorted(unknown)}')
    im=load_base(base)
    for slot in ORDER:
        if slot in slots:
            overlay=Image.open(Path(fitted)/slot/'overlay.png').convert('RGBA')
            if overlay.size!=im.size:raise ValueError('Overlay grid differs from base')
            im.alpha_composite(overlay)
    return im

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
