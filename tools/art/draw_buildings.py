"""Distinct, readable buildings for Grünwald and Vadronia, plus a larger Morigan castle.

Run from the project root AFTER draw_grunwald.py / draw_vadronia.py:
    python tools/art/draw_buildings.py
It rewrites only world/{cottage,forge,inn,guild,hall,store,farm}.png and capital/castelo.png.
Every house keeps the 64x91 canvas, the door centre (x=33) and the door sill (y=83),
so the layout, collision footprints and interaction points do not move.
"""
from pathlib import Path
import random

from PIL import Image, ImageDraw

ASSETS = Path("assets/vadronia")
INK = "#272536"
WOOD = "#765245"
GOLD = "#fdcb76"
CREAM = "#e7bc86"

# roof shadow, slope, light, edge
ROOFS = {
    "forge": ("#3a2f3e", "#5a3f48", "#7d5358", "#a06a62"),
    "farm": ("#4a4538", "#7a6a45", "#a8924f", "#d2bb74"),
    "inn": ("#37364f", "#585474", "#777097", "#9c90af"),
    "guild": ("#293f50", "#3d6074", "#527f89", "#80a5a4"),
    "hall": ("#25354f", "#35527a", "#4a6f9c", "#7ea0c4"),
    "cottage": ("#493f4c", "#81555b", "#a96a65", "#c78375"),
    "store": ("#36394b", "#4b5d71", "#677e85", "#8aa0a1"),
}
# front wall, side wall, stone foundation
WALLS = {
    "cottage": ("#c9aa86", "#957a70", "#7d7b84"),
    "forge": ("#8c8a92", "#686770", "#55555f"),
    "inn": ("#d3b88f", "#9d8174", "#7d7b84"),
    "guild": ("#aeb0b8", "#82838f", "#6e6f7a"),
    "hall": ("#bdbfc6", "#8b8d9a", "#70717d"),
    "store": ("#c8a98a", "#977d74", "#7d7b84"),
    "farm": ("#a5614f", "#7c4a42", "#6f6a6c"),
}


def surface(w, h):
    im = Image.new("RGBA", (w, h))
    return im, ImageDraw.Draw(im)


def roof(d, kind):
    p, r, l = d.polygon, d.rectangle, d.line
    dark, slope, light, edge = ROOFS[kind]
    p([(4,30),(13,18),(27,8),(41,10),(51,17),(61,31),(57,36),(11,37),(3,34)], fill=INK)
    p([(5,31),(15,19),(27,10),(40,12),(51,19),(59,31),(56,33),(10,34)], fill=slope)
    p([(27,10),(39,12),(50,19),(59,31),(50,33),(39,26)], fill=dark)
    for y in (20,24,28,32):
        x0 = max(6, 27-(y-9)); x1 = min(52, 39+(y-11)//2)
        l([(x0,y),(x1,y)], fill=dark)
        for x in range(x0+4+(y//4%2)*2, x1, 6):
            l([(x,y-2),(x,y-1)], fill=light)
            d.point((x+1,y-2), fill=edge)
    l([(6,31),(27,9),(42,12)], fill=edge)
    l([(8,34),(48,34),(56,33)], fill=light)
    if kind in ("forge", "inn", "farm", "store", "cottage"):
        # chimney: forge gets a tall stone stack, the rest a brick one
        top = 0 if kind == "forge" else 3
        col = "#6f6c75" if kind == "forge" else "#90868a"
        p([(40,19),(41,top),(50,top),(51,17),(48,21)], fill=INK)
        r((42,top+2,49,16), fill=col)
        l([(42,top+6),(48,top+6)], fill="#565461"); l([(42,top+11),(48,top+11)], fill="#565461")
        r((41,top,50,top+2), fill="#b5a4a0")
    if kind in ("guild", "hall"):
        p([(22,19),(22,9),(27,3),(34,9),(34,19)], fill=INK)
        p([(24,18),(24,10),(27,5),(32,10),(32,18)], fill=light)
        if kind == "hall":
            d.ellipse((24,9,31,16), fill="#e8ddc0", outline=INK)
            l([(27,12),(27,10)], fill=INK); l([(27,12),(29,12)], fill=INK)
            p([(25,5),(27,0),(30,5)], fill="#35527a", outline=INK)
        else:
            r((26,12,29,16), fill="#373449"); d.point((27,14), fill=GOLD)
    if kind == "farm":
        # hay-loft hatch in the roof
        p([(23,22),(23,17),(28,14),(33,17),(33,22)], fill=INK)
        r((24,18,32,22), fill="#7c4a42")
        for x in (25,28,31):
            l([(x,19),(x+1,22)], fill="#d9bd6a")
        l([(23,23),(33,23)], fill="#b5a28a", width=2)


def walls(d, kind):
    p, r, l = d.polygon, d.rectangle, d.line
    front, side, base = WALLS[kind]
    # silhouette
    r((8,38,48,86), fill=INK)
    p([(48,38),(58,39),(58,86),(48,86)], fill=INK)
    r((10,38,46,84), fill=front)
    p([(47,39),(57,40),(57,84),(47,84)], fill=side)
    # foundation
    r((10,76,46,85), fill=base)
    p([(47,76),(57,76),(57,85),(47,85)], fill="#5c5a63")
    for row in range(2):
        for x in range(11+(row%2)*4, 46, 8):
            l([(x,78+row*3),(x+5,78+row*3)], fill="#a9a39c")
    # eaves shadow
    l([(10,39),(46,39)], fill="#5e4b4b"); l([(10,40),(46,40)], fill="#7a645d")
    # door: centre x=33, sill y=83 (unchanged for every kind)
    door = {"guild": "#5c4240", "hall": "#4e3b44"}.get(kind, "#7d5544")
    d.rounded_rectangle((24,43,42,84), radius=6, fill=INK)
    d.rounded_rectangle((26,45,40,83), radius=5, fill=door)
    l([(29,48),(29,82)], fill="#a77757"); l([(36,48),(36,82)], fill="#523b36")
    d.point((38,65), fill=GOLD)
    r((22,83,44,85), fill="#a59481")
    return front, side


def window(d, x, y, w=9, h=10, glow=True, shutter=None, box=None):
    r, l = d.rectangle, d.line
    r((x-1,y-1,x+w,y+h), fill=INK)
    r((x,y,x+w-1,y+h-1), fill=GOLD if glow else "#57737b")
    l([(x+w//2,y),(x+w//2,y+h-1)], fill=WOOD); l([(x,y+h//2),(x+w-1,y+h//2)], fill=WOOD)
    if shutter:
        r((x-4,y-1,x-2,y+h), fill=shutter); r((x+w+1,y-1,x+w+3,y+h), fill=shutter)
    r((x-2,y+h,x+w+1,y+h+1), fill="#a47d5d")
    if box:
        r((x-2,y+h+1,x+w+1,y+h+4), fill="#7d5544")
        for i,c in enumerate(box):
            d.point((x-1+i*3,y+h), fill=c); d.point((x-1+i*3,y+h-1), fill="#6e9d67")


def side_window(d, glow=True):
    d.polygon([(50,48),(55,49),(55,58),(50,57)], fill=INK)
    d.polygon([(51,49),(54,50),(54,57),(51,56)], fill=GOLD if glow else "#57737b")


def decorate(d, kind):
    p, r, l, e = d.polygon, d.rectangle, d.line, d.ellipse
    if kind == "cottage":
        window(d, 13, 48, shutter="#4d7b72", box=("#e2ab7c","#eccf92","#d28d86"))
        side_window(d)
        # ivy on the left corner and firewood by the door
        for y in range(40,76,5):
            r((10,y,11,y+3), fill="#4e7a52"); d.point((12,y+1), fill="#76a46b")
        for i in range(3):
            r((43,79-i*3,47,81-i*3), fill=INK); r((44,80-i*3,46,80-i*3), fill="#b98a5b")
    elif kind == "forge":
        window(d, 13, 48, glow=True)
        # forge mouth on the side wall, hammer sign above the door
        p([(49,60),(56,61),(56,76),(49,75)], fill=INK)
        p([(50,64),(55,65),(55,75),(50,74)], fill="#b3514a"); r((51,68,54,74), fill=GOLD)
        l([(25,40),(41,40)], fill=INK, width=1)
        r((30,36,36,38), fill=INK)
        l([(29,40),(37,40)], fill="#4b4752")
        # anvil on a stump, coal sack
        r((12,77,18,83), fill="#6b5143"); p([(10,75),(20,75),(19,77),(11,77)], fill="#4c4a56")
        l([(10,75),(20,75)], fill="#8a8794")
        e((43,79,47,84), fill="#2c2b36")
    elif kind == "inn":
        window(d, 13, 48, shutter="#48756f", box=("#e2ab7c","#d28d86","#eccf92"))
        side_window(d)
        # timber framing
        for x in (10,22,45):
            r((x,41,x+1,75), fill="#5b4140")
        l([(10,41),(46,41)], fill="#5b4140")
        # hanging tankard sign + lantern
        l([(44,45),(56,45)], fill=INK, width=2); l([(52,46),(52,48)], fill=INK)
        r((48,48,56,55), fill=INK); r((49,49,55,54), fill="#d5ab77")
        r((51,50,53,53), fill="#b7864f"); d.point((52,50), fill="#f2e2b0")
        l([(21,52),(21,56)], fill=INK); r((19,56,23,61), fill=INK); r((20,57,22,60), fill=GOLD)
    elif kind == "guild":
        # banners instead of a window, emblem above the door, stone steps
        for x in (12,38):
            pass
        p([(12,42),(23,42),(23,62),(17,67),(12,62)], fill=INK)
        p([(13,43),(22,43),(22,61),(17,65),(13,61)], fill="#2f5d7e")
        l([(15,58),(17,52),(19,56),(21,51)], fill="#c8d4dc")
        l([(17,46),(17,50)], fill="#e8d9b0"); l([(15,48),(19,48)], fill="#e8d9b0")
        r((25,40,41,42), fill="#e0d8be"); d.point((33,41), fill=GOLD)
        p([(50,46),(55,47),(55,62),(52,66),(50,64)], fill="#2f5d7e", outline=INK)
        r((22,85,44,86), fill="#b9ae9d"); r((20,86,46,87), fill="#9d9488")
    elif kind == "hall":
        window(d, 13, 47, w=8, h=11, glow=True)
        window(d, 49, 47, w=6, h=11, glow=True)
        p([(50,48),(55,49),(55,60),(50,59)], fill=INK)
        r((24,40,42,42), fill="#e0d8be")
        for x in (12,43):
            r((x,62,x+2,76), fill="#a9abb4"); r((x,62,x+2,63), fill="#d2d3da")
        r((22,85,44,86), fill="#b9ae9d"); r((19,86,47,87), fill="#9d9488")
        # blue pennant banners
        p([(44,42),(47,42),(47,53),(45,55),(44,53)], fill="#2f5d7e")
    elif kind == "store":
        # striped awning, goods in front, painted sign
        for i,x in enumerate(range(10,46,6)):
            p([(x,41),(x+6,41),(x+7,50),(x+1,50)], fill="#b4524f" if i%2==0 else "#ecdcb8", outline=None)
        l([(10,50),(46,50)], fill=INK)
        window(d, 13, 53, w=9, h=8, glow=True)
        r((10,73,20,76), fill=INK); r((11,70,19,73), fill="#b98a5b")
        for x,c in ((12,"#cf6a5a"),(15,"#d8a95c"),(18,"#8aa86f")):
            e((x-1,68,x+2,71), fill=c)
        for x in (43,):
            r((x,76,46,83), fill=INK); r((x+1,77,45,82), fill="#9a7449")
        r((27,36,39,40), fill=INK); r((28,37,38,39), fill="#d5ab77"); d.point((33,38), fill="#a65b4e")
        side_window(d)
    elif kind == "farm":
        window(d, 13, 48, glow=False)
        # vertical planks
        for x in range(12,46,4):
            l([(x,42),(x,75)], fill="#8f4f45")
        # hay bales and pitchfork
        for x,y in ((11,76),(11,70),(17,76)):
            r((x,y,x+7,y+5), fill=INK); r((x+1,y+1,x+6,y+4), fill="#d7bb68"); l([(x+1,y+2),(x+6,y+2)], fill="#a98f4b")
        l([(46,66),(46,84)], fill=INK, width=2); l([(44,66),(48,66)], fill="#a59a99")
        side_window(d, glow=False)


def house(kind):
    im, d = surface(64, 91)
    d.polygon([(2,80),(43,76),(62,85),(55,89),(6,90)], fill=(26,37,43,87))
    walls(d, kind)
    roof(d, kind)
    decorate(d, kind)
    return im


# --------------------------------------------------------------------------- castle
def tiles(d, bounds, colors, tile, rng):
    left, top, right, bottom = bounds
    w, h = tile
    for row, y in enumerate(range(top, bottom, h)):
        for x in range(left - (w//2)*(row%2), right, w):
            s = max(x, left); e = min(x+w-2, right-1)
            if s <= e:
                d.rectangle((s,y,e,min(y+h-2,bottom-1)), fill=rng.choice(colors))


def castle():
    """240x93 art, drawn for 2x scale (480x186 on screen), same pixel size as the houses."""
    rng = random.Random(41)
    W, H = 240, 93
    im = Image.new("RGBA", (W, H)); d = ImageDraw.Draw(im)
    stone = ["#83808a", "#99939a", "#948990", "#716e7f", "#a6a0a3"]
    dark_stone = ["#6e6b79", "#7c7784", "#777080", "#615f70"]
    roof, roof_l, ink = "#2b4570", "#456a99", "#1c2a43"
    d.ellipse((6,80,234,92), fill=(42,39,56,104))

    def battlements(x0, x1, y):
        for x in range(x0, x1, 6):
            d.rectangle((x,y-4,x+3,y), fill="#8d8793", outline="#303040")

    # curtain walls with battlements
    for x0, x1 in ((6,92),(148,234)):
        d.rectangle((x0,50,x1,86), fill="#5a5266", outline="#303040", width=2)
        tiles(d,(x0+2,52,x1-1,85),stone,(10,5),rng)
        battlements(x0+2, x1-2, 50)
        d.rectangle((x0,50,x1,52), fill="#a39ca3")
    # corner towers
    def tower(x, w, top, cone_h):
        d.rectangle((x,top,x+w,86), fill="#514d63", outline="#2c2b40", width=2)
        tiles(d,(x+2,top+2,x+w-1,85),stone,(8,5),rng)
        d.polygon([(x-4,top+2),(x+w//2,top-cone_h),(x+w+4,top+2)], fill=roof, outline=ink)
        d.polygon([(x+w//2,top-cone_h),(x+w+4,top+2),(x+w//2+2,top+2)], fill=roof_l)
        d.line((x+w//2,top-cone_h,x+w//2,top-cone_h-7), fill="#c9c0b0")
        d.polygon([(x+w//2,top-cone_h-7),(x+w//2+8,top-cone_h-5),(x+w//2,top-cone_h-3)], fill="#2f5d9e")
        d.rectangle((x+w//2-2,top+14,x+w//2+2,top+24), fill="#212c41")
        d.line((x+w//2,top+16,x+w//2,top+22), fill="#d8bd8d")
    tower(0, 26, 34, 24)
    tower(214, 26, 34, 24)
    tower(60, 24, 30, 22)
    tower(156, 24, 30, 22)
    # central keep, tallest
    d.rectangle((92,22,148,86), fill="#574f62", outline="#2c2b40", width=2)
    tiles(d,(94,24,147,85),stone,(11,5),rng)
    for y in (38,52):
        d.line((94,y,147,y), fill="#403d52")
    d.rectangle((90,18,150,24), fill="#a39ca3", outline="#303040")
    battlements(92,148,18)
    d.polygon([(100,18),(120,8),(140,18)], fill=roof, outline=ink)
    d.polygon([(120,8),(140,18),(122,18)], fill=roof_l)
    d.line((120,8,120,1), fill="#c9c0b0")
    d.polygon([(120,1),(129,3),(120,6)], fill="#2f5d9e")
    # keep windows and banners
    for x in (103,133):
        d.rounded_rectangle((x,30,x+7,43), radius=3, fill="#212c41", outline="#b1a496")
        d.line((x+3,33,x+3,40), fill="#e5c17f")
    for x in (98,136):
        d.polygon([(x,48),(x+8,48),(x+8,66),(x+4,70),(x,66)], fill="#203b63", outline="#a7a1a2")
        d.line((x+2,62,x+4,56), fill="#c5cfda"); d.line((x+4,56,x+6,62), fill="#c5cfda")
        d.line((x+4,52,x+4,54), fill="#e8d9b0")
    # lower windows in the curtain walls
    for x in (20,44,66,168,192,214):
        d.rounded_rectangle((x,64,x+5,76), radius=2, fill="#343248", outline="#b1a496")
        d.line((x+2,67,x+2,73), fill="#e5c17f")
    # great gate with portcullis, steps in front
    d.rounded_rectangle((105,56,135,92), radius=11, fill="#282536", outline="#b4a5a1", width=2)
    d.rounded_rectangle((109,60,131,91), radius=8, fill="#564439", outline="#282536", width=2)
    for x in range(112,130,4):
        d.line((x,64,x,89), fill="#786050")
    for y in (70,78,86):
        d.line((111,y,129,y), fill="#3a2d2a")
    for y in (87,89,91):
        d.rectangle((100,y,140,y+1), fill="#8d8689"); d.line((100,y,140,y), fill="#b4a69d")
    return im


def main():
    (ASSETS / "world").mkdir(parents=True, exist_ok=True)
    (ASSETS / "capital").mkdir(parents=True, exist_ok=True)
    for kind in WALLS:
        house(kind).save(ASSETS / "world" / f"{kind}.png", optimize=True)
    castle().save(ASSETS / "capital" / "castelo.png", optimize=True)


if __name__ == "__main__":
    main()
