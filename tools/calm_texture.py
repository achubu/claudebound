"""Round 679: tone down a loud two-colour texture (the Chronospire's brass-and-slate road checkerboard).

Usage: python3 tools/calm_texture.py src.webp strength lift out.webp
The brass (warm, saturated) parts keep their detail but take a dark bronze hue at about `lift` times the
brightness of the dark parts, so the pattern stays (and still tiles) without the loud contrast.
The Chronospire's road: strength 1, lift 1.35, from unused assets/.../road/brass-plates-loud.webp.
"""
import sys, numpy as np
from PIL import Image, ImageFilter
def calm(src, k, lift=1.25):
    im=Image.open(src).convert('RGB'); a=np.asarray(im).astype(float)/255
    r,g,b=a[...,0],a[...,1],a[...,2]
    mx=a.max(-1); mn=a.min(-1); sat=(mx-mn)/(mx+1e-6)
    warm=np.clip((r-b-0.12)/0.25,0,1)*np.clip((sat-0.25)/0.3,0,1)
    # smooth the mask so a panel is treated as a whole (keeps rivets/edges consistent)
    m=Image.fromarray((warm*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2)); warm=np.asarray(m)/255.
    lum=0.3*r+0.59*g+0.11*b
    dark=lum[warm<0.1].mean(); brass=lum[warm>0.6].mean()
    hue=np.array([1.0,0.82,0.62]); hue=hue/ (0.3*hue[0]+0.59*hue[1]+0.11*hue[2])
    tlum=lum*(dark*lift/brass)            # same detail, slate-like brightness
    tgt=tlum[...,None]*hue
    w=(warm*k)[...,None]
    out=a*(1-w)+tgt*w
    return Image.fromarray((np.clip(out,0,1)*255).astype(np.uint8))
if __name__=='__main__':
    calm(sys.argv[1], float(sys.argv[2]), float(sys.argv[3])).save(sys.argv[4], quality=92)
