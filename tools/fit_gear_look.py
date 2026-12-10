"""Render a 36-frame wearable and its review images from saved art and a fit profile."""
import argparse
import hashlib
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageOps
from scipy import ndimage

from hero_look_add import CELL, COLS, ROWS, HERO, W, H


def load_view(path, mirror):
    image = Image.open(path).convert("RGBA")
    if mirror:
        image = ImageOps.mirror(image)
    bounds = image.getchannel("A").getbbox()
    if not bounds:
        raise ValueError(f"Empty master: {path}")
    image = image.crop(bounds)
    pixels = np.asarray(image)
    # Extend edge colours for texture sampling. Only the fitted silhouette sets final opacity.
    interior = ndimage.binary_erosion(pixels[:, :, 3] >= 160, iterations=4)
    if not interior.any():
        interior = pixels[:, :, 3] >= 100
    _, nearest = ndimage.distance_transform_edt(~interior, return_indices=True)
    colours = pixels[nearest[0], nearest[1], :3].copy()
    solid = pixels[:, :, 3] >= 128
    colours[solid] = pixels[solid, :3]
    return colours.astype(float)


def render_part(texture, angle, part):
    y, x = np.where(part)
    theta = np.deg2rad(angle)
    u = x * np.cos(theta) + y * np.sin(theta)
    v = y * np.cos(theta) - x * np.sin(theta)
    height, width = texture.shape[:2]
    sx = (u - u.min()) * (width - 1) / max(1, np.ptp(u))
    sy = (v - v.min()) * (height - 1) / max(1, np.ptp(v))
    # A single transform per part preserves straight laces, buckle edges and tread grooves.
    antialias = (max(0, height / max(1, np.ptp(v)) / 2 - .4),
                 max(0, width / max(1, np.ptp(u)) / 2 - .4), 0)
    smooth = ndimage.gaussian_filter(texture, antialias)
    return np.stack([ndimage.map_coordinates(smooth[:, :, k], [sy, sx], order=1, mode="nearest")
                     for k in range(3)], axis=1).round().astype(np.uint8)


def build(profile, art):
    config = json.loads((profile / "fit.json").read_text())
    if hashlib.sha256(Path(HERO).read_bytes()).hexdigest() != config["hero_sha256"]:
        raise ValueError("Hero sheet changed. Review the pose masks against the new sheet.")
    parts = Image.open(profile / "parts.png")
    if parts.mode != "LA" or parts.size != (W, H) or len(config["frames"]) != ROWS * COLS:
        raise ValueError("Expected an LA part mask and one part list per hero frame.")
    mask = np.asarray(parts)
    out = np.zeros((H, W, 4), dtype=np.uint8)
    out[:, :, 3] = mask[:, :, 1]
    cache = {}
    for frame, records in enumerate(config["frames"]):
        row, col = divmod(frame, COLS)
        region = np.s_[row*CELL:(row+1)*CELL, col*CELL:(col+1)*CELL]
        ids, alpha = mask[region].transpose(2, 0, 1)
        if np.any((alpha > 0) != (ids > 0)) or set(np.unique(ids)) != set(range(len(records)+1)):
            raise ValueError(f"Frame {frame+1}: mask labels disagree with the part list.")
        for index, record in enumerate(records, 1):
            key = (record["view"], record.get("mirror", False))
            if key not in cache:
                cache[key] = load_view(art / (key[0]+".png"), key[1])
            part = ids == index
            out[region][:, :, :3][part] = render_part(cache[key], record["degrees"], part)
    return Image.fromarray(out)


def review(hero, overlay, folder, loot):
    dressed = Image.alpha_composite(hero, overlay)
    boxes = [overlay.crop((c*CELL, r*CELL, (c+1)*CELL, (r+1)*CELL)).getbbox()
             for r in range(ROWS) for c in range(COLS)]
    l = max(0, min(b[0] for b in boxes)-5)
    t = max(0, min(b[1] for b in boxes)-5)
    right = min(CELL, max(b[2] for b in boxes)+5)
    bottom = min(CELL, max(b[3] for b in boxes)+5)
    width, height = right-l, bottom-t
    motion = [Image.new("RGB", (width*ROWS, height), "#696975") for _ in range(COLS-1)]
    for r, name in enumerate(("front", "left", "right", "back")):
        sheet = Image.new("RGB", (width*3, (height*2+16)*3), "#696975")
        draw = ImageDraw.Draw(sheet)
        for c in range(COLS):
            box = (c*CELL+l, r*CELL+t, c*CELL+right, r*CELL+bottom)
            x, y = (c%3)*width, (c//3)*(height*2+16)
            draw.text((x+2,y+1), str(r*COLS+c+1), fill="white")
            for k, source in enumerate((hero, dressed)):
                tile = source.crop(box)
                sheet.paste(tile,(x,y+16+k*height),tile)
            if c:
                motion[c-1].paste(tile,(r*width,0),tile)
        sheet.resize((sheet.width*4,sheet.height*4), Image.Resampling.NEAREST).save(folder/(name+"-4x.webp"),lossless=True)
    motion[0].save(folder/"walk.webp",save_all=True,append_images=motion[1:],duration=135,loop=0,lossless=True)
    if loot:
        board = Image.new("RGB",(5*120,130),"#696975")
        for k, source in enumerate([Image.open(loot).convert("RGBA")] + [
                overlay.crop((0,r*CELL,CELL,(r+1)*CELL)) for r in range(ROWS)]):
            source = source.crop(source.getbbox())
            source.thumbnail((110,105),Image.Resampling.LANCZOS)
            board.paste(source,(120*k+(120-source.width)//2,16),source)
            ImageDraw.Draw(board).text((120*k+4,0),("Loot","Front","Left","Right","Back")[k],fill="white")
        board.save(folder/"reference.png")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ("profile","art","out"):
        parser.add_argument(name,type=Path)
    parser.add_argument("--loot",type=Path)
    args = parser.parse_args()
    hero = Image.open(HERO).convert("RGBA")
    overlay = build(args.profile,args.art)
    args.out.mkdir(parents=True,exist_ok=True)
    overlay.save(args.out/"overlay.png")
    review(hero,overlay,args.out,args.loot)


if __name__ == "__main__":
    main()
