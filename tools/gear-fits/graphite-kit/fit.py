"""Render three independent wearables from directional masters and the Round 696 hero."""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
BASE = Image.open(ROOT / 'assets/characters/protagonist-walk9-simple.png').convert('RGBA')
MASTERS = Image.open(HERE / 'masters.png')
NAMES = ('cuirass', 'shoes', 'belt')
LAYERS = [Image.new('RGBA', BASE.size) for name in NAMES]

# Near sleeve hem centres in the two profile rows, relative to the torso crop.
SLEEVES = (
    [(74,53),(76,55),(63,55),(74,51),(74,54),(81,54),(78,55),(75,52),(82,53)],
    [(45,53),(44,54),(54,55),(44,52),(43,55),(43,55),(43,56),(44,53),(40,54)],
)
# Two shoe centres per pose, measured in the 150x78 foot crop.
FEET = (
 [(55,60,92,60),(60,37,80,61),(63,31,80,61),(85,29,63,61),(64,43,78,56),(63,61,84,28),(63,31,82,61),(65,39,79,61),(83,35,64,57)],
 [(55,62,78,63),(24,57,117,56),(36,62,117,57),(71,63,105,47),(49,43,85,63),(24,57,121,55),(34,63,123,54),(62,63,102,41),(49,33,106,63)],
 [(82,59,64,62),(36,55,126,58),(32,56,114,62),(49,49,77,63),(66,63,101,43),(26,57,124,58),(30,56,114,62),(48,45,82,63),(46,62,99,33)],
 [(54,60,101,60),(64,29,86,61),(65,34,87,61),(70,61,93,43),(75,61,91,11),(70,29,87,61),(66,34,87,61),(66,42,84,61),(73,61,91,22)]
)

def master(slot, direction):
    x, y = direction * 160, slot * 160
    im = MASTERS.crop((x,y,x+160,y+160))
    return im.crop(im.getbbox())

def frame(r, c):
    return BASE.crop((256*c,256*r,256*c+256,256*r+256))

def body_parts(im, r, c):
    a = np.array(im.crop((68,48,188,148)))
    red,green,blue,alpha = a.astype(float).transpose(2,0,1)
    navy = (blue>red+4) & (alpha>90)
    yy,xx = np.indices(navy.shape)
    # Find the trouser transition column by column, through gaps made by forearms.
    fabric = (red>green+9)&(green>blue+12)&(red<green*1.44)&(red<219)&(alpha>80)
    seams=[]
    for x in range(20,102):
        hits=np.where(navy[45:94,x])[0]+45
        if len(hits) and np.any(fabric[min(99,hits[-1]+1):min(100,hits[-1]+6),x]):
            seams.append((x,hits[-1]))
    xs,ys=np.array(seams).T
    valid=np.abs(ys-np.median(ys))<7
    xs,ys=xs[valid],ys[valid]
    slope=np.clip(np.polyfit(xs,ys,1)[0],-.17,.17)
    mid=(xs.min()+xs.max())/2
    hem=np.median(ys-slope*(xs-mid))
    top=np.where(navy[:40].sum(axis=1)>=10)[0][0]+2
    centre=np.median(np.where(navy[int(top)+8])[0])
    width=(57 if r in (0,3) else 43)
    # Keep the breastplate centred on the ribcage even when one hand crosses the waist.
    mid=np.clip(mid,centre-5,centre+5)
    if r in (1,2):
        side_waists = (
            [(55,78),(58,80),(60,80),(66,79),(57,80),(61,80),(60,81),(65,81),(68,79)],
            [(61,78),(63,80),(59,80),(55,79),(61,79),(62,80),(61,80),(58,80),(52,78)],
        )
        mid,hem=side_waists[r-1][c]
    waistwidth=width-(4 if r in (0,3) else 3)
    cloth=Image.new('RGBA',(120,100));belt=Image.new('RGBA',(120,100))
    for slot,dst in [(0,cloth),(2,belt)]:
        h=round(hem-top) if slot==0 else 8
        w=width if slot==0 else waistwidth
        part=master(slot,r).resize((w,h),Image.Resampling.LANCZOS)
        for x in range(w):
            left=round(mid-w/2)
            delta=slope*(x-w/2)
            y=round(top+delta*.4 if slot==0 else hem-2+delta)
            dst.paste(part.crop((x,0,x+1,h)),(left+x,y))
    chest=np.array(cloth);strap=np.array(belt)
    allowed=navy.copy()
    if r in (1,2):
        sx,sy=SLEEVES[r-1][c]
        # Carry the shoulder opening into the near sleeve and let the swinging arm cross the flank.
        shoulder=centre+(4 if r==1 else -4)
        sleeve=Image.new('L',(120,100))
        d=ImageDraw.Draw(sleeve)
        d.polygon([(shoulder-6,top+9),(shoulder+6,top+9),(sx+10,sy-1),(sx+8,sy+2),(sx-9,sy+2)],fill=255)
        allowed &= ~np.asarray(sleeve).astype(bool)
    chest[:,:,3]*=allowed
    strap[:,:,3]*=((navy|fabric)&(alpha>100))
    return Image.fromarray(chest), Image.fromarray(strap)

def shoes(im,r,c):
    crop=im.crop((53,176,203,254))
    a=np.array(crop);red,green,blue,alpha=a.astype(float).transpose(2,0,1)
    x1,y1,x2,y2=FEET[r][c]
    yy,xx=np.indices(alpha.shape)
    # The original shoe silhouettes already encode sole pitch and the far-foot occlusion.
    leather=(green<red*.73)|(red<46)|((red>185)&(green<red*.82))
    leather &= (alpha>32)
    labels=np.where(((xx-x1)/1.45)**2+(yy-y1)**2 < ((xx-x2)/1.45)**2+(yy-y2)**2,1,2)
    out=np.zeros_like(a)
    for lab,(cx,cy) in enumerate([(x1,y1),(x2,y2)],1):
        m=leather&(labels==lab)&(abs(xx-cx)<30)&(abs(yy-cy)<20)
        cc,n=ndimage.label(m);sizes=np.bincount(cc.ravel());sizes[0]=0
        if not sizes.max(): continue
        m=ndimage.binary_fill_holes(cc==sizes.argmax())
        # Discard the narrow trouser outlines connected to the shoe along the ankle.
        core=ndimage.binary_opening(m,iterations=2)
        if core.any():
            m &= ndimage.binary_dilation(core,iterations=2)
        else:
            continue
        if r==3:
            # Rear trouser hems cover the upper shoe and expose a shallow heel.
            cols=np.where(m.any(axis=0))[0]
            top=np.where(m,yy,999).min(axis=0)
            central=cols[len(cols)//3:max(len(cols)//3+1,2*len(cols)//3)]
            threshold=np.median(top[central])-4
            m &= yy>=threshold
        ys,xs=np.where(m);left,right=xs.min(),xs.max()
        width=right-left+1
        guide=master(1,r).resize((width,48),Image.Resampling.LANCZOS)
        for x in range(left,right+1):
            dest=np.where(m[:,x])[0]
            if not len(dest): continue
            strip=guide.crop((x-left,0,x-left+1,48));bounds=strip.getbbox()
            if not bounds:continue
            strip=strip.crop(bounds).resize((1,len(dest)),Image.Resampling.LANCZOS)
            out[dest,x]=np.array(strip)[:,0]
            out[dest,x,3]=np.minimum(alpha[dest,x],out[dest,x,3])
    return Image.fromarray(out)

for row in range(4):
    for col in range(9):
        im=frame(row,col)
        chest,belt=body_parts(im,row,col)
        for layer,part,(x,y) in zip(LAYERS,(chest,shoes(im,row,col),belt),((68,48),(53,176),(68,48))):
            layer.paste(part,(col*256+x,row*256+y))
for name,layer in zip(NAMES,LAYERS):
    path=ROOT/'assets/characters/looks'/('graphite-'+name)/'overlay.png'
    path.parent.mkdir(parents=True,exist_ok=True)
    layer.save(path)
