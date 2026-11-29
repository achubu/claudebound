#!/usr/bin/env python3
"""Compose art fixtures; Claude owns adapting runtime equipment integration."""
from pathlib import Path
import argparse, hashlib
from PIL import Image

HERE=Path(__file__).resolve().parent
BASE=HERE.parent/'layered-master/assembled-base/hero-underlayer.png'
BASE_HASH='ce4669535fb2ac50cf56bb59fdde34181ff94accebf35f846aa67d9b5b8f2280'
ORDER=['pants','boots','shirt','belt','gloves','helmet']

def compose(fitted, slots, base=BASE):
    base=Path(base)
    if hashlib.sha256(base.read_bytes()).hexdigest()!=BASE_HASH:
        raise ValueError('Wrong hero base: legacy equipment patches are incompatible')
    unknown=set(slots)-set(ORDER)
    if unknown:raise ValueError(f'Unknown slots: {sorted(unknown)}')
    im=Image.open(base).convert('RGBA')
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
