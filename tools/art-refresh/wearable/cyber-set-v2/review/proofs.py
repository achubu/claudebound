"""Generate anatomy-normalized review views on alternating light/dark backgrounds."""
from pathlib import Path
import argparse,json,sys
from PIL import Image,ImageDraw
HERE=Path(__file__).resolve().parent.parent
sys.path.insert(0,str(HERE))
from compose import compose,ORDER

def make(fitted,output):
    output.mkdir(parents=True,exist_ok=True)
    rig=json.loads((HERE.parent/'layered-master/assembled-base/rig.json').read_text())['frames']
    full=compose(fitted,ORDER)
    heads=Image.new('RGB',(1440,704),'white');d=ImageDraw.Draw(heads)
    wrists=Image.new('RGB',(1620,464),'#55585e');wd=ImageDraw.Draw(wrists)
    necks=Image.new('RGB',(1728,576),'#eeeeee');nd=ImageDraw.Draw(necks)
    for pose in rig:
        r,c=pose['row'],pose['frame'];dx,dy=pose['head_delta'];bg='#eeeeee' if c%2==0 else '#252832'
        q=full.crop((round(c*256+87+dx),round(r*256+8+dy),round(c*256+167+dx),round(r*256+88+dy))).resize((160,160),Image.Resampling.NEAREST)
        tile=Image.new('RGBA',q.size,bg);tile.alpha_composite(q);heads.paste(tile.convert('RGB'),(c*160,r*176+16));d.text((c*160+4,r*176+2),f'{r},{c}',fill='black')
        x=round(c*256+96+dx);y=round(r*256+56+dy)
        q=full.crop((x,y,x+64,y+42)).resize((192,126),Image.Resampling.NEAREST)
        tile=Image.new('RGBA',q.size,'#eeeeee');tile.alpha_composite(q);necks.paste(tile.convert('RGB'),(c*192,r*144+18));nd.text((c*192+5,r*144+2),f'{r},{c}',fill='black')
        for i,role in enumerate(['L','R']):
            arm=pose['arms'].get(role)
            wd.text((c*180+i*90+2,r*116+1),f'{r},{c} {role}',fill='white')
            if not arm or arm.get('occluded_hand'):continue
            x,y=arm['wrist'];q=full.crop((round(c*256+x-18),round(r*256+y-14),round(c*256+x+18),round(r*256+y+22))).resize((90,90),Image.Resampling.NEAREST)
            tile=Image.new('RGBA',q.size,bg);tile.alpha_composite(q);wrists.paste(tile.convert('RGB'),(c*180+i*90,r*116+16))
    heads.save(output/'helmet-motion.png',optimize=True);wrists.save(output/'wrist-closeups.png',optimize=True)
    necks.save(output/'neck-closeups.png',optimize=True)

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--fitted',type=Path,default=HERE/'fitted');p.add_argument('--output',type=Path,default=HERE/'review/after')
    a=p.parse_args();make(a.fitted,a.output)
