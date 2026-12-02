from pathlib import Path
from PIL import Image,ImageOps
import numpy as np
from scipy import ndimage as D
import sys
sys.path.insert(0,'tools')
import armor_frames as af
p=Path(__file__).resolve().parent
design=Image.open(p/'design.png').convert('RGBA').resize((1774,887))
front=design.crop((148,406,277,540)).resize((15,15),Image.Resampling.LANCZOS)
side=design.crop((783,403,863,540)).resize((10,15),Image.Resampling.LANCZOS)
# Knee centers relative to x64,y119 on original 256px cells; back has soft joints.
knees=[[(48,70),(79,70)],[(49,60),(70,69)],[(52,59),(73,70)],[(49,68),(73,56)],[(49,63),(70,53)],[(50,68),(73,56)],[(52,55),(72,68)],[(54,54),(72,66)],[(51,55),(72,63)],
[(51,66),(78,68)],[(46,62),(84,63)],[(51,63),(77,57)],[(64,63),(72,63)],[(48,61),(91,63)],[(44,63),(87,63)],[(53,61),(77,55)],[(55,62),(70,58)],[(46,63),(90,62)],
[(60,63),(70,64)],[(43,63),(83,63)],[(42,64),(81,64)],[(58,66),(72,62)],[(52,64),(95,37)],[(40,64),(80,63)],[(39,62),(83,62)],[(61,62),(75,58)],[(45,64),(94,34)]]
hero=af.hero().astype('uint8');Y,X=np.indices((256,256))
for n in range(36):
 t=af.cell(hero,n+1);R,G,B,A=t.astype(float).transpose(2,0,1)
 core=(Y>114)&(A>50)&(R>40)&(G>.716*R)&(G<.94*R)&(B>.43*R)&(B<.84*G)&(R>G+8)
 # remove tiny warm reflections from the belt, hands, and leather shoes
 l,k=D.label(core);sz=np.bincount(l.ravel());core &= sz[l]>100
 dist,idx=D.distance_transform_edt(~core,return_indices=True)
 loose=(A>0)&(G>.625*R)&(B>.355*R)&(R<210)&(R>G)&(G>B)&(Y>114)
 m=D.binary_propagation(core,mask=loose|core)
 m=D.binary_fill_holes(m)
 m |= (D.distance_transform_edt(~m)<1.5)&(A>0)&(R<70)&(G>.54*R)
 m &= (A>0)
 # neutral graphite fabric uses original cloth folds as lighting, preserving the exact bent-leg silhouette.
 lum=np.clip((R*.3+G*.6+B*.1)*.42,12,105)
 rgb=np.stack([lum*.87,lum*.94,lum*1.06],2);v=np.dstack((rgb,255*m)).astype('uint8');v[~m]=0
 im=Image.fromarray(v)
 if n<27:
  for i,(x,y) in enumerate(knees[n]):
   part=front if n<9 else side if n<18 else ImageOps.mirror(side)
   if n<9 and i:part=ImageOps.mirror(part)
   layer=Image.new('RGBA',(256,256));layer.paste(part,(x+64-part.width//2,y+119-part.height//2))
   arr=np.array(layer);arr[...,3]*=m.astype('uint8');im.alpha_composite(Image.fromarray(arr))
 im.save(p/f'frame-{n+1:02}.png')
af.overlay('cyber-pants').save(p/'overlay.png');af.preview('cyber-pants',str(p/'proofs'))
for r,name in enumerate(('down','left','right','up')):
 sheet=Image.open(p/'proofs/sheet.png');o=Image.new('RGB',(9*144,280),'#515763')
 for c in range(9):
  box=(c*256+56,r*256+112,c*256+200,r*256+252)
  for i,src in enumerate((Image.fromarray(hero),sheet)):
   crop=src.crop(box);o.paste(crop,(c*144,i*140),crop)
 o.save(p/'proofs'/('legs-'+name+'.webp'),lossless=True)
