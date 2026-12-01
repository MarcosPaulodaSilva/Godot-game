"""Slice the ImageGen nature atlas into game-sized cells without repainting it.

The source stays intact. Low-alpha atlas padding is clipped by the world shader.
Run this from world_assets(), after generating the editable legacy assets.
"""
from pathlib import Path
from PIL import Image

SOURCE = Path("assets/vadronia/sources/nature-atlas.png")


def import_nature():
    if not SOURCE.exists():
        return
    atlas = Image.open(SOURCE).convert("RGBA")
    cell_w, cell_h = atlas.width // 3, atlas.height // 2
    entries = (("oak",0,0,40), ("birch",1,0,32), ("pine",2,0,36),
               ("shrubs",0,1,38), ("ruin",1,1,92), ("fountain",2,1,48))
    for key,col,row,width in entries:
        cell = atlas.crop((col*cell_w,row*cell_h,(col+1)*cell_w,(row+1)*cell_h))
        bounds = cell.getchannel("A").point(lambda a: 255 if a >= 128 else 0).getbbox()
        if bounds is None:
            raise ValueError(f"Empty atlas cell: {key}")
        art = cell.crop(bounds)
        height = round(art.height * width / art.width)
        art.resize((width,height),Image.Resampling.NEAREST).save(
            Path("assets/vadronia/world") / f"{key}.png", optimize=True)
