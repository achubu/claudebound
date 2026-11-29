"""Color-independent atlas import with explicit source rectangles and pivots."""
from pathlib import Path
from PIL import Image

LAYOUTS={'shirt':('chest',1,4),'pants':('pants',4,3),'boots':('boots',4,4),'belt':('belt',1,4),'gloves':('gloves',2,2),'helmet':('helmet',2,2)}

def inspect(path,rows,cols):
    path=Path(path)
    with Image.open(path) as image:
        if 'A' not in image.getbands()and 'transparency'not in image.info:raise ValueError('Source needs real alpha/transparency, not a painted background')
        image=image.convert('RGBA')
        if image.width%cols or image.height%rows:raise ValueError('Atlas dimensions must divide exactly into the declared grid')
        if image.getchannel('A').getextrema()[0]==255:raise ValueError('Source background is fully opaque')
        parts=[];slices=[]
        for r in range(rows):
            row=[]
            for c in range(cols):
                x,y=c*image.width//cols,r*image.height//rows;w,h=image.width//cols,image.height//rows
                cell=image.crop((x,y,x+w,y+h));solid=cell.getchannel('A').point(lambda v:255 if v>32 else 0);box=solid.getbbox()
                if box is None:raise ValueError(f'Empty atlas cell {r},{c}')
                part=cell.crop(box)
                row.append(part)
                slices.append({'name':f'part-{r}-{c}','grid':[r,c],'source_rect':[x+box[0],y+box[1],box[2]-box[0],box[3]-box[1]],'pivot':[part.width/2,0]})
            parts.append(row)
        return parts,{'image':path.name,'size':[image.width,image.height],'grid':[rows,cols],'trim':'alpha-only; all colors retained','slices':slices}
