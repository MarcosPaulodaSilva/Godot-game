"""Draw the current Projeto R pixel assets from original shapes.

Run from the project root with Python and Pillow. No input images are used.
"""
from pathlib import Path

from grunwald_layout import (CAMP, DECOR, FARM_BEDS, PLAZA, PLAZA_APRONS, ROUTES, RUIN, STORY_PROPS,
                             STRUCTURES, TARN_BANK, TARN_WATER, trees)
import math
import random
import re

from PIL import Image, ImageDraw

ASSETS = Path("assets/vadronia")
INK = "#272536"
SHADE = "#373345"
CREAM = "#e7bc86"
GOLD = "#fdcb76"
WOOD = "#765245"
STEM = "#527c62"
MOSS = "#72966b"
FOLIAGE = "#427567"
STONE = "#787982"


def palette(*colors):
    return colors


def surface(w, h):
    im = Image.new("RGBA", (w, h))
    return im, ImageDraw.Draw(im)


def save(im, path):
    file = ASSETS / path
    file.parent.mkdir(parents=True, exist_ok=True)
    im.save(file, optimize=True)


# Each cast member shares the 24x28 grid and the baseline at y=25.
# Role markers remain attached to the same anatomical side when the actor turns.
CAST = {
    "player": ("#c98960", "#5c3d37", "#456a8d", "#7fb4b5", "traveler"),
    "konrad": ("#be8569", "#36313e", "#54727c", "#e0b163", "guard"),
    "gerda": ("#bc805e", "#e0bd97", "#69784e", "#bfc97d", "shawl"),
    "elsbeth": ("#c48a65", "#4e3c4a", "#796387", "#e8b5d0", "medic"),
    "eliza": ("#b77752", "#734637", "#63885d", "#edc875", "farm"),
    "marta": ("#c78b63", "#814737", "#487d77", "#9bc895", "herbs"),
    "henning": ("#af755a", "#b89977", "#7a4b41", "#dc9b6e", "smith"),
    "brunna": ("#be8266", "#733b48", "#805065", "#dc9f5f", "guild"),
    "bran": ("#a56d58", "#4b3b47", "#4c6263", "#84b2a1", "hood"),
    "lukas": ("#c48558", "#643d31", "#966b49", "#e1a763", "driver"),
    "helga": ("#bd7e5a", "#553b3b", "#9d5b53", "#f2d39a", "inn"),
    "otto": ("#ae7558", "#4d363b", "#6e547f", "#d8a46a", "merchant"),
    "nicasia": ("#dc9f78", "#582e3e", "#575e8b", "#ebc582", "guild"),
    "bandit": ("#ac705e", "#442e3d", "#914d56", "#e5836f", "raider"),
    "captain": ("#9e696d", "#432d45", "#98515e", "#ddad79", "captain"),
    "guardian": ("#9694a6", "#3f3b55", "#544975", "#aba8ed", "guardian"),
    "shade": ("#666991", "#39384f", "#54466f", "#bf9cd8", "shade"),
}


def actor(key, side):
    skin, hair, cloth, trim, role = CAST[key]
    im, d = surface(24, 28)
    p, r, ln = d.polygon, d.rectangle, d.line
    upright = side in ("front", "back")
    s = 1 if side == "right" else -1
    robe = role in ("shawl", "medic", "herbs", "inn", "guild", "shade", "guardian")
    plate = role in ("guard", "captain", "guardian")
    # Boots share their endpoint and height; stance is fixed in all four views.
    if upright:
        p([(7, 19),(16,19),(17,24),(18,26),(13,26),(12,24),(11,24),(10,26),(5,26),(6,23)], fill=INK)
        r((7,23,9,24),fill=WOOD);r((14,23,16,24),fill=WOOD)
        r((7,25,9,25),fill="#9d7155");r((14,25,16,25),fill="#9d7155")
        p([(8,9),(15,9),(19,12),(20,17),(17,18),(18 if robe else 16,23 if robe else 21),
           (6 if robe else 7,23 if robe else 21),(7,18),(4,18),(4,14)], fill=INK)
        p([(8,11),(15,11),(18,13),(18,16),(16,16),(16,19),(17 if robe else 15,22 if robe else 20),
           (7 if robe else 8,22 if robe else 20),(8,16),(5,17),(5,14)],fill=cloth)
        ln([(7,13),(9,11),(14,11),(17,13)],fill=trim,width=1)
        ln([(15,15),(15,18),(16,20)],fill=SHADE,width=1)
        r((5,16,6,17),fill=skin);r((17,16,18,17),fill=skin)
        if robe:
            ln([(9,17),(8,21),(14,21)],fill=trim,width=1)
        if side == "front":
            ln([(8,17),(15,17)],fill=INK,width=1)
            r((11,17,12,18),fill=trim)
            if role in ("medic","inn","smith"):
                p([(9,13),(14,13),(14,19),(15,22),(8,22),(9,18)],fill=trim)
                ln([(10,14),(10,20)],fill=CREAM,width=1)
            elif role in ("travel","traveler","guard","captain","guild"):
                ln([(8,12),(14,18)],fill=trim,width=1)
        else:
            p([(7,13),(15,12),(16,19),(14,21),(8,20)],fill=cloth)
            ln([(8,14),(10,17),(10,20)],fill=trim,width=1)
            if role in ("traveler","guard","driver","herbs","hood"):
                r((8,14,14,19),fill=INK);r((9,14,13,18),fill=WOOD)
                ln([(9,15),(13,15),(13,17)],fill=trim,width=1)
        p([(8,2),(14,2),(17,5),(17,9),(15,11),(8,11),(6,9),(6,5)],fill=INK)
        p([(8,3),(14,3),(16,5),(16,8),(14,10),(9,10),(7,8),(7,5)],fill=skin if side=="front" else hair)
        if side == "front":
            p([(7,5),(9,3),(14,3),(16,5),(16,6),(13,5),(11,7),(10,5),(8,6)],fill=hair)
            d.point((9,7),fill=INK);d.point((14,7),fill=INK)
            ln([(10,9),(12,9)],fill=CREAM,width=1)
        else:
            ln([(8,5),(9,4),(13,4)],fill=trim if plate else cloth,width=1)
    else:
        # Anatomical side view, with separate outline, nose and near shoulder.
        x=lambda v: 12+(v-12)*s
        def poly(coords,c):
            p([(x(a),b) for a,b in coords],fill=c)
        def box(a,y,b,z,c):
            r((min(x(a),x(b)),y,max(x(a),x(b)),z),fill=c)
        poly([(8,20),(14,20),(15,24),(17,25),(17,26),(8,26),(7,25)],INK)
        box(9,23,12,25,WOOD);box(13,25,16,25,"#9d7155")
        poly([(9,9),(14,10),(16,13),(17,17),(16,20),(16,23),(7,23),(8,18),(6,16),(7,12)],INK)
        poly([(9,11),(13,11),(15,13),(16,16),(14,18),(15,22 if robe else 20),(8,22 if robe else 20),(8,16),(7,15)],cloth)
        box(9,13,12,16,trim);box(12,16,14,17,skin)
        poly([(9,2),(14,3),(16,5),(16,7),(18,8),(16,9),(15,11),(9,11),(7,8),(7,4)],INK)
        poly([(9,3),(14,4),(15,5),(15,7),(16,8),(14,10),(10,10),(8,8),(8,4)],skin)
        poly([(9,3),(13,3),(15,5),(12,6),(10,9),(8,8),(8,5)],hair)
        d.point((x(14),7),fill=INK)
    # Trade, rank or faction markers visible even at normal exploration zoom.
    if plate:
        p([(5,6),(7,2),(15,2),(18,6),(17,8),(14,6),(8,6),(6,8)],fill=INK)
        p([(7,5),(9,3),(14,3),(16,5),(13,5),(12,6)],fill=trim)
        r((7,13,8,15),fill=trim);r((15,13,16,15),fill=trim)
    if role == "guard":
        p([(6,6),(7,3),(9,1),(14,1),(17,3),(18,6),(15,7),(8,7)],fill=INK)
        p([(7,5),(9,2),(14,2),(16,4),(16,6),(8,6)],fill=cloth)
        ln([(9,3),(13,2),(15,4)],fill="#88a9a8")
        ln([(7,6),(16,6)],fill=trim)
        if side == "front":
            r((11,6,12,8),fill=trim)
        else:
            d.point((15 if side=="right" else 7,7),fill=trim)
    if role == "driver":
        p([(5,5),(8,2),(13,1),(16,2),(17,4),(19,5),(18,6),(5,6)],fill=INK)
        p([(7,4),(9,2),(13,2),(16,4),(16,5),(7,5)],fill="#99624e")
        ln([(9,3),(14,3)],fill=trim)
    if role == "farm":
        p([(4,6),(6,4),(8,4),(9,1),(14,1),(16,4),(18,5),(19,7),(4,7)],fill=INK)
        p([(5,6),(9,4),(10,2),(14,2),(15,4),(18,6)],fill=trim)
        ln([(9,4),(15,4)],fill=WOOD,width=1)
    if role in ("hood","shade"):
        p([(5,7),(7,3),(11,1),(16,3),(18,8),(16,11),(8,11)],fill=INK)
        p([(7,7),(9,4),(12,2),(15,4),(17,8),(16,10),(8,10)],fill=cloth)
        if side != "back":
            ln([(9,8),(14,8)],fill=INK,width=2)
            d.point((10,8),fill=trim);d.point((13,8),fill=trim)
    if role in ("captain","guardian"):
        p([(7,4),(6,0),(10,3),(12,0),(14,3),(18,0),(17,5)],fill=trim)
    prop_side = 1 if side in ("front","right") else -1
    px = 17 if prop_side > 0 else 4
    if role == "smith":
        if side == "front":
            p([(7,8),(10,9),(13,9),(16,8),(15,11),(12,13),(9,11)],fill=hair)
            ln([(10,10),(13,10)],fill="#dec3a1")
        ln([(px,14),(px+prop_side*2,21)],fill=WOOD,width=2)
        r((px-2,12,px+3,14),fill=INK);ln([(px-1,12),(px+2,12)],fill="#a9a6a0")
    if role in ("farm","herbs","merchant","driver"):
        r((px-2,16,px+2,20),fill=INK);r((px-1,17,px+1,19),fill=WOOD)
        d.point((px,16),fill=trim)
    if role == "raider":
        if side != "back":
            ln([(8,9),(15,9)],fill=SHADE,width=2)
        ln([(7,9),(17,11)],fill=trim,width=2)
    if role == "shawl":
        p([(6,7),(7,4),(9,2),(15,2),(17,4),(17,7),(15,6),(9,6)],fill="#d7ba89")
        ln([(9,4),(13,3),(16,5)],fill="#f0d8a7")
    if role in ("herbs","medic"):
        braid = 16 if side in ("right","front") else 7
        ln([(braid,5),(braid,9),(braid-1,12),(braid,14)],fill=hair,width=2)
        d.point((braid,13),fill=trim)
    if role == "merchant":
        p([(6,4),(8,2),(16,2),(18,5),(16,6),(7,6)],fill=INK)
        p([(7,4),(9,2),(15,3),(17,5),(8,5)],fill=cloth)
    if role == "medic":
        r((4,14,7,17),fill=INK);r((5,13,6,16),fill="#eab9db")
    if role == "inn":
        r((17,15,21,18),fill=INK);r((18,15,20,17),fill=GOLD)
    if role in ("guild","guard"):
        d.point((12,13),fill=GOLD)
    return im


def cast_assets():
    rows = tuple(CAST)
    preview = Image.new("RGB",(4*27+62,len(rows)*30+17),"#202532")
    labels = ImageDraw.Draw(preview)
    for i,direction in enumerate(("frente","direita","costas","esquerda")):
        labels.text((62+i*27,2),str(i+1),fill=CREAM)
    for line,key in enumerate(rows):
        sheet = Image.new("RGBA",(96,28))
        for col,direction in enumerate(("front","right","back","left")):
            frame = actor(key,direction)
            sheet.alpha_composite(frame,(24*col,0))
            preview.paste(frame,(62+27*col,15+30*line),frame)
        labels.text((4,23+30*line),key,fill=CREAM)
        save(sheet,f"actors/{key}.png")
        portrait, d = surface(52,56)
        d.rounded_rectangle((1,1,50,54),radius=6,fill="#313943",outline="#a98261")
        d.line((7,47,45,47),fill="#58505a")
        portrait.alpha_composite(actor(key,"front").resize((48,56),Image.Resampling.NEAREST),(2,-2))
        save(portrait,f"portraits/{key}.png")
    return preview.resize((preview.width*3,preview.height*3),Image.Resampling.NEAREST)


def tree(kind):
    im,d=surface(39,47)
    p,r,e=d.polygon,d.rectangle,d.ellipse
    e((4,36,35,45),fill=(26,38,42,88))
    p([(15,27),(24,26),(23,39),(28,43),(23,44),(19,42),(12,44),(14,40),(16,36)],fill=INK)
    p([(17,27),(22,26),(21,40),(24,42),(17,41),(15,42),(18,38)],fill=WOOD)
    r((18,34,19,40),fill="#aa7955")
    if kind=="pine":
        for tier,(top,left,right) in enumerate([(0,13,26),(7,9,30),(15,5,34),(23,2,37)]):
            p([(19,top),(right,top+15),(right-2,top+18),(left+2,top+18),(left,top+15)],fill="#213f44")
            p([(19,top+2),(right-2,top+15),(19,top+17),(left+2,top+15)],fill="#34615a")
            p([(19,top+3),(19,top+14),(left+3,top+15),(14,top+10)],fill="#508279")
            d.line((12,top+15,18,top+14),fill="#77a37f")
    else:
        tones = palette("#254e4d","#346b5e","#508879","#77a778","#a0b27d") if kind == "oak" else palette("#424b47","#62765b","#8b9762","#b5ae70","#d1be84")
        for i,(x,y,rad) in enumerate([(19,9,9),(11,16,10),(28,16,9),(8,24,7),(27,24,9),(19,26,11),(14,15,9),(23,12,8),(13,20,8),(21,21,8)]):
            d.polygon([(x-rad,y),(x-rad+2,y-rad+3),(x-2,y-rad),(x+rad-3,y-rad+2),(x+rad,y-2),
                       (x+rad-1,y+5),(x+2,y+rad-1),(x-rad+3,y+rad)],fill=tones[0 if i<6 else 1])
            p([(x-rad+2,y),(x-rad+4,y-rad+4),(x-1,y-rad+2),(x+rad-3,y-rad+3),(x+rad-2,y-2),
               (x+rad-5,y+4),(x-2,y+4)],fill=tones[1 if i<6 else 2])
            p([(x-rad+4,y-1),(x-3,y-rad+4),(x+2,y-rad+3),(x+4,y-3),(x,y)],fill=tones[2 if i<6 else 3])
            r((x-4,y-3,x-2,y-2),fill=tones[3 if i<6 else 4])
    return im


ROOFS = {
    "forge": ("#46344a","#6f454e","#a86161","#c97e6b"),
    "farm": ("#3d3c4b","#646453","#8e8356","#c2a971"),
    "inn": ("#37364f","#585474","#777097","#9c90af"),
    "guild": ("#293f50","#3d6074","#527f89","#80a5a4"),
    "hall": ("#293f50","#3d6074","#527f89","#80a5a4"),
    "cottage": ("#493f4c","#81555b","#a96a65","#c78375"),
    "store": ("#36394b","#4b5d71","#677e85","#8aa0a1"),
}


def house(kind):
    im,d=surface(64,69)
    p,r,l=d.polygon,d.rectangle,d.line
    roof, slope, light, edge=ROOFS[kind]
    p([(2,57),(43,52),(63,61),(55,66),(6,67)],fill=(26,37,43,87))
    p([(9,27),(49,26),(58,34),(58,58),(50,63),(8,63)],fill=INK)
    p([(10,31),(47,31),(48,58),(10,60)],fill="#c3a27f")
    p([(47,31),(56,36),(56,58),(48,60)],fill="#8f746b")
    r((10,54,47,61),fill="#787680")
    for row in range(2):
        for x in range(11+(row%2)*4,47,8):
            l([(x,55+row*3),(x+5,55+row*3)],fill="#aaa49c")
    for x in (11,21,36,46):
        r((x,35,x+1,55),fill=WOOD)
        l([(x,52),(x+7,43)],fill=WOOD,width=2)
    r((9,46,47,47),fill="#8f694e")
    for x in (15,37):
        r((x-1,39,x+7,47),fill=INK)
        r((x,40,x+6,45),fill=GOLD if kind in ("inn","guild","forge") else "#57737b")
        l([(x+3,40),(x+3,45)],fill=WOOD)
        l([(x,42),(x+6,42)],fill=WOOD)
        r((x-1,46,x+7,47),fill="#a47d5d")
    gate=26
    p([(gate-3,62),(gate-3,47),(gate,43),(gate+6,43),(gate+9,47),(gate+9,62)],fill=INK)
    p([(gate-1,61),(gate-1,47),(gate+1,45),(gate+6,45),(gate+7,48),(gate+7,61)],fill="#845944")
    l([(gate+1,47),(gate+1,61)],fill="#a97555")
    d.point((gate+5,54),fill=GOLD)
    r((gate-4,61,gate+10,62),fill="#a59481")
    if kind in ("guild","hall"):
        r((53,39,58,50),fill="#416c83")
        p([(53,50),(55,53),(58,50)],fill="#416c83")
        d.point((55,43),fill=GOLD);d.point((56,44),fill=GOLD)
    # One common roof vocabulary, with a gable and hand placed stair-stepped shingles.
    p([(4,30),(13,18),(27,8),(41,10),(51,17),(61,31),(57,36),(11,37),(3,34)],fill=INK)
    p([(5,31),(15,19),(27,10),(40,12),(51,19),(59,31),(56,33),(10,34)],fill=slope)
    p([(27,10),(39,12),(50,19),(59,31),(50,33),(39,26)],fill=roof)
    for y in (20,24,28,32):
        x0=max(6,27-(y-9));x1=min(52,39+(y-11)//2)
        l([(x0,y),(x1,y)],fill=roof)
        for x in range(x0+4+(y//4%2)*2,x1,6):
            l([(x,y-2),(x,y-1)],fill=light)
            d.point((x+1,y-2),fill=edge)
    l([(6,31),(27,9),(42,12)],fill=edge,width=1)
    l([(8,34),(48,34),(56,33)],fill=light,width=1)
    if kind in ("forge","inn","farm","store"):
        p([(40,18),(41,3),(49,3),(50,16),(48,20)],fill=INK)
        r((42,5,48,16),fill="#90868a")
        l([(42,8),(47,8)],fill="#565461")
        l([(42,12),(48,12)],fill="#565461")
        r((41,3,49,5),fill="#b5a49c")
    if kind in ("guild","hall"):
        p([(23,18),(23,10),(27,5),(33,10),(33,18)],fill=INK)
        p([(24,17),(24,11),(27,7),(31,11),(31,17)],fill=light)
        r((26,12,29,16),fill="#373449")
        d.point((27,14),fill=GOLD)
    if kind=="forge":
        r((51,48,57,56),fill=INK);r((53,50,56,55),fill="#b3514a")
        r((54,51,55,54),fill=GOLD);l([(51,57),(58,57)],fill="#b38c71")
    return im


def prop(key):
    im,d=surface(38,38)
    r,p,l,e=d.rectangle,d.polygon,d.line,d.ellipse
    if key == "pier":
        im,d=surface(31,38)
        p,r,l=d.polygon,d.rectangle,d.line
        p([(2,31),(2,2),(27,2),(28,36),(4,37)],fill=(34,44,47,140))
        r((4,1,25,35),fill=INK)
        r((6,2,23,34),fill="#a28262")
        for y in range(3,35,4):
            r((7,y,22,y+1),fill="#d0ad81")
            l([(7,y+2),(22,y+2)],fill="#70594f")
            d.point((8,y),fill="#594951");d.point((21,y),fill="#594951")
        for x,y in [(4,3),(24,3),(4,18),(24,18),(4,31),(24,31)]:
            r((x-2,y-1,x+2,y+6),fill=INK)
            r((x-1,y,x+1,y+4),fill="#8c6955")
            d.point((x,y),fill=GOLD)
        l([(4,5),(4,17),(4,30)],fill="#ccaa79")
        l([(24,5),(24,17),(24,30)],fill="#ccaa79")
    elif key == "reeds":
        for i,x in enumerate((5,9,13,17,23,27,33)):
            y=32-(i*7)%13
            l([(18,34),(x,31),(x,y)],fill="#4b7457",width=2)
            l([(x,y+3),(x+1,y)],fill="#98a975")
            if i%2==0:
                r((x-1,y-2,x+1,y+1),fill="#9e7655")
        l([(8,35),(15,34),(28,35)],fill="#a0ac72")
    elif key == "rope":
        e((3,19,35,34),fill="#544338")
        for c,box in [("#8c6a4c",(4,19,34,32)),("#d5ae78",(5,20,33,30)),("#98754e",(9,22,29,29)),("#e5be81",(12,23,26,27))]:
            e(box,outline=c,width=2)
        l([(19,23),(23,18),(28,17),(31,13)],fill="#d5ae78",width=2)
        d.point((31,13),fill="#f1ca88")
    elif key == "planter":
        p([(2,28),(35,28),(33,36),(5,36)],fill=INK)
        r((5,29,33,33),fill="#926453")
        l([(5,33),(33,33)],fill="#c48f6d")
        for i,x in enumerate(range(5,34,4)):
            y=24-i%3*3
            l([(x,28),(x,y)],fill="#6e9d67",width=2)
            e((x-1,y-2,x+1,y),fill=("#e2ab7c","#eccf92","#d28d86")[i%3])
            d.point((x,y-1),fill="#ffeead")
    elif key == "books":
        r((4,25,34,30),fill=INK)
        r((5,26,33,28),fill="#a17b5e")
        for i,col in enumerate(("#875763","#587578","#aa724e","#6f805d")):
            x=7+i*6
            r((x,15+i%2*4,x+5,25),fill=col,outline=INK)
            r((x+1,17+i%2*4,x+4,18+i%2*4),fill=CREAM)
    elif key in ("rocks","marker","ore"):
        e((1,28,37,36),fill=(29,38,44,85))
        p([(3,29),(6,21),(12,21),(14,10),(21,5),(25,12),(29,18),(33,21),(36,30),(24,34),(10,34)],fill=INK)
        p([(5,29),(8,23),(14,23),(16,11),(22,8),(26,15),(25,28),(17,32),(8,32)],fill=STONE)
        p([(17,11),(22,8),(24,16),(19,16),(15,24),(10,25)],fill="#ada3a0")
        p([(25,16),(29,21),(34,23),(34,29),(24,32),(23,28)],fill="#555965")
        l([(9,28),(13,27),(16,29),(19,27)],fill=MOSS,width=2)
        if key=="marker":
            l([(20,15),(18,18),(20,19),(19,23)],fill="#b7b4ef",width=2)
            l([(23,20),(24,22),(22,24)],fill="#9b91d2")
    elif key in ("flowers","plants","shrubs","lavender"):
        for x,y in [(8,25),(13,22),(20,24),(24,18),(29,26),(20,29)]:
            e((x-5,y-3,x+5,y+4),fill="#2b504d")
            p([(x-5,y),(x-1,y-5),(x+4,y-3),(x+5,y),(x+1,y+2)],fill=FOLIAGE)
            l([(x-2,y-1),(x,y-3),(x+2,y-2)],fill=MOSS,width=2)
            if key!="shrubs":
                d.point((x-1,y-5),fill="#f4d884" if key!="lavender" else "#ae95bf")
                d.point((x+1,y-6),fill=CREAM)
    elif key == "fence":
        r((2,25,35,27),fill="#39343f")
        r((2,29,35,31),fill="#39343f")
        l([(2,25),(35,25)],fill="#ab865e")
        l([(2,29),(35,29)],fill="#a78059")
        for x in (3,12,23,34):
            r((x-1,22,x+1,33),fill=INK)
            r((x,24,x,31),fill="#a9835c")
            d.point((x,23),fill="#cab082")
    elif key in ("bench","sign","bridge"):
        posts = (6,27)
        for x in posts:
            p([(x,18),(x+2,14),(x+4,18),(x+4,34),(x,35)],fill=INK)
            r((x+1,19,x+3,32),fill=WOOD)
        r((2,21,35,27),fill=INK);r((3,22,34,25),fill="#ae7954")
        l((4,23,33,23),fill=CREAM)
        if key=="bench":
            r((3,26,34,29),fill=WOOD);l((4,27,33,27),fill=GOLD)
        if key=="sign":
            r((3,11,35,25),fill=INK);r((5,13,33,23),fill="#d5ab77")
            for x in (7,16,25):
                r((x,14,x+6,21),fill="#efd19a")
                l([(x+1,17),(x+4,17)],fill=WOOD)
                l([(x+1,19),(x+3,19)],fill=WOOD)
    elif key in ("barrels","hay","produce","crate","chest"):
        if key in ("crate","produce","chest"):
            p([(4,24),(17,16),(34,21),(33,33),(18,37),(4,32)], fill=INK)
            p([(5,25),(17,19),(32,23),(33,32),(19,35),(6,31)],fill=WOOD)
            p([(6,24),(18,18),(32,22),(20,27)],fill="#b17e54")
            l([(18,28),(18,34)],fill=CREAM)
            l([(7,30),(16,33),(31,29)],fill="#9b6e51")
            if key=="produce":
                for x,y in [(11,24),(15,22),(18,24),(22,23),(25,22)]:
                    e((x-2,y-2,x+2,y+1),fill="#b95a54")
                    d.point((x-1,y-1),fill=GOLD)
            if key=="chest":
                l((6,27,18,31,32,26),fill=GOLD,width=2)
                r((16,28,20,32),fill=CREAM)
        else:
            for x,y,w in [(18,16,13),(6,21,13)]:
                p([(x,y+2),(x+3,y),(x+w-4,y),(x+w,y+3),(x+w-1,y+13),(x+3,y+16),(x,y+13)],fill=INK)
                r((x+2,y+3,x+w-2,y+12), fill="#ad8153" if key=="barrels" else "#c0a265")
                l((x+2,y+6,x+w-2,y+6),fill=SHADE)
                l((x+2,y+10,x+w-2,y+10),fill=CREAM)
    elif key=="cart":
        e((8,23,19,34),fill=INK);e((24,21,35,32),fill=INK)
        e((10,25,17,32),fill="#aa7856");e((26,23,33,30),fill="#aa7856")
        l((13,26,13,31),fill=INK);l((29,24,29,29),fill=INK)
        p([(4,18),(17,13),(35,15),(34,24),(16,28),(6,24)],fill=INK)
        p([(6,18),(18,15),(33,16),(32,21),(16,24),(7,22)],fill=WOOD)
        l((8,20,16,22,32,18),fill=CREAM)
        l((1,28,10,24),fill=WOOD,width=2)
        p([(11,16),(13,12),(26,11),(30,15),(19,18)],fill="#c8a86f")
    elif key in ("well","brazier","fire"):
        e((1,29,36,35),fill=(27,38,42,95))
        e((5,20,32,34),fill=INK)
        e((6,21,31,32),fill=STONE)
        e((9,21,28,29),fill="#263f4f" if key=="well" else "#512e3b")
        l((7,29,13,31,24,31,30,28),fill="#b3a5a0",width=2)
        if key=="well":
            l((10,25,15,24,22,25),fill="#7eb3ac")
            r((9,10,11,24),fill=WOOD);r((26,10,28,25),fill=WOOD)
            p([(5,12),(18,3),(32,12),(30,15),(8,15)],fill=INK)
            p([(8,12),(18,5),(28,12),(26,13),(10,13)],fill="#598294")
            l((11,11,18,6,24,10),fill="#84a2a3")
        else:
            p([(11,26),(12,21),(16,22),(19,13),(22,17),(23,22),(27,19),(28,24),(24,27)],fill="#dc7654")
            p([(16,25),(19,18),(20,22),(23,21),(24,26)],fill=GOLD)
            r((19,23,20,25),fill="#fff2ac")
    elif key=="tent":
        e((1,26,37,35),fill=(26,38,42,84))
        p([(2,30),(9,12),(24,7),(36,28),(28,32),(10,33)],fill=INK)
        p([(4,29),(10,13),(23,9),(20,29),(10,31)],fill="#ac795f")
        p([(24,9),(34,28),(28,30),(21,29)],fill="#775156")
        p([(24,13),(29,28),(21,29)],fill="#403342")
        l((6,27,11,14,22,10),fill="#e0ac7b")
        l((11,29,16,17,18,13),fill="#cf996e")
    elif key in ("lantern","milestone","dummy"):
        e((10,31,27,36),fill=(26,38,42,85))
        if key=="lantern":
            r((16,8,20,34),fill=INK);r((17,9,18,32),fill=WOOD)
            l((19,9,27,9,27,13),fill=INK,width=2)
            p([(21,16),(26,13),(31,15),(31,23),(22,24)],fill=INK)
            r((23,17,29,21),fill=GOLD);r((24,17,26,20),fill="#fff0ac")
        elif key=="dummy":
            r((15,9,20,34),fill=WOOD);r((7,13,27,18),fill=INK)
            r((9,14,25,16),fill="#a87853")
            e((12,5,23,14),fill="#d5a56c",outline=INK)
            p([(11,15),(24,15),(26,27),(11,27)],fill=INK)
            p([(12,16),(22,16),(24,26),(12,26)],fill="#a87455")
            r((15,19,21,23),fill="#dfad76")
        else:
            p([(11,29),(13,14),(18,9),(24,15),(25,31),(20,35)],fill=INK)
            p([(13,29),(15,15),(18,12),(22,15),(22,29),(19,33)],fill=STONE)
            l((15,18,20,18,18,21),fill="#c4bdac")
    elif key=="stall":
        e((1,27,37,36),fill=(27,38,42,85))
        r((6,10,9,34),fill=WOOD);r((28,10,31,34),fill=WOOD)
        p([(3,12),(8,6),(29,6),(35,12),(34,17),(4,17)],fill=INK)
        p([(5,12),(10,7),(28,7),(33,12),(32,15),(6,15)],fill="#d2ad83")
        for x in (9,19,29):
            p([(x,8),(x+3,8),(x+5,15),(x+1,15)],fill="#9c595f")
        r((5,25,33,31),fill=INK);r((6,25,32,29),fill=WOOD)
        for x,c in [(9,"#d07765"),(15,"#e4b774"),(22,"#84a670"),(27,"#d07765")]:
            r((x,22,x+3,25),fill=c)
    return im


# Routes are in game coordinates. Terrain is painted at one pixel per two world units.
def sanctuary():
    im,d=surface(92,75)
    p,r,l,e=d.polygon,d.rectangle,d.line,d.ellipse
    e((2,56,89,74),fill=(24,31,42,100))
    p([(3,58),(17,51),(71,49),(87,58),(81,66),(10,68)],fill=INK)
    p([(6,58),(18,52),(71,51),(84,58),(79,63),(11,64)],fill="#666772")
    for y in (57,61,65):
        l([(12,y),(81,y-2)],fill="#9c9189")
        l([(19,y+1),(74,y-1)],fill="#555762")
    # A standing arch whose open passage faces the cleared steps.
    p([(28,59),(28,23),(32,12),(39,5),(45,1),(51,4),(61,13),(65,23),(65,59),
       (54,59),(54,24),(49,16),(45,13),(40,17),(37,25),(37,59)],fill=INK)
    p([(29,57),(29,24),(34,13),(40,7),(45,4),(51,7),(59,14),(63,24),(63,57),
       (55,57),(55,24),(50,15),(45,11),(40,15),(36,24),(36,57)],fill="#87848e")
    p([(37,55),(37,25),(40,17),(45,13),(50,17),(54,25),(54,55)],fill="#442d59")
    p([(39,54),(39,25),(43,18),(46,17),(51,23),(52,53)],fill="#693f88")
    for points in [[(41,52),(49,46),(41,41),(48,35),(43,29),(47,22)],
                   [(49,54),(42,48),(48,43),(43,38),(47,33),(45,29)]]:
        l(points,fill="#b080cc",width=2)
    l([(42,51),(49,46),(44,43),(46,40),(49,37)],fill="#e0cafa")
    for x,y in [(46,21),(43,30),(48,43),(43,48),(49,52)]:
        d.point((x,y),fill="#faf0ff")
    for y in (25,33,42,51):
        l([(29,y),(35,y+1)],fill="#585766")
        l([(56,y+1),(62,y)],fill="#575866")
        d.point((31,y-2),fill="#beb1a5")
    l([(34,14),(39,17)],fill="#484957");l([(45,5),(45,11)],fill="#484957")
    l([(53,10),(50,16)],fill="#484957")
    l([(30,23),(35,13),(41,7)],fill="#b5a7a2")
    # Collapsed lateral walls and moss preserve a silhouette around the intact gate.
    for x,base in ((14,54),(64,55)):
        p([(x-5,base),(x-4,base-11),(x,base-15),(x+3,base-25),(x+10,base-21),
           (x+13,base-16),(x+17,base-14),(x+18,base)],fill=INK)
        p([(x-3,base-2),(x-3,base-10),(x+1,base-13),(x+4,base-22),
           (x+10,base-19),(x+13,base-14),(x+16,base-12),(x+16,base-2)],fill="#646872")
        for y,a in [(base-17,6),(base-11,2),(base-6,2)]:
            l([(x+a,y),(x+14,y+1)],fill="#96938e")
        l([(x-2,base-5),(x+3,base-7),(x+9,base-6)],fill=MOSS,width=2)
    for x,y in ((12,60),(23,65),(68,60),(80,65),(9,64)):
        p([(x-3,y),(x-2,y-4),(x+2,y-4),(x+4,y-1),(x+2,y+1)],fill="#454b54")
        l([(x-2,y-3),(x+2,y-3)],fill="#96938e")
    return im


def to_canvas(point):
    return (320+round(point[0]/2),180+round(point[1]/2))


def terrain():
    im=Image.new("RGB",(640,360))
    rng=random.Random(8429)
    gs=palette("#456a59","#4c725d","#527861","#537a61","#4b715e")
    dark=palette("#355c54","#3d6257","#426358")
    pix=im.load()
    for y in range(360):
        for x in range(640):
            value=math.sin(x*.041+y*.022)+.65*math.sin(y*.074-x*.022)+.35*math.cos(x*.033+y*.101)
            dx=((x-306)/320)**2; dy=((y-179)/181)**2
            forest=dx+dy>1.06+.16*math.sin(x*.03)
            t=(dark if forest else gs)
            pix[x,y]=tuple(bytes.fromhex(t[min(len(t)-1,max(0,int((value+2.01)*len(t)/4)))][1:]))
    d=ImageDraw.Draw(im)
    # Orchard and grove shadows, with sparse tufts that don't fight the characters.
    for i in range(5400):
        x=rng.randrange(640);y=rng.randrange(360)
        c=rng.choice(palette("#597d63","#598263","#638767","#79966e","#3d6558","#406a58"))
        if i%4==0:
            d.line([(x,y+1),(x+1,y),(x+2,y+1)],fill=c)
        else:
            d.point((x,y),fill=c)
    # Open bank, layered shallow water and leaf-sized reeds painted onto the shoreline.
    d.polygon([to_canvas(p) for p in TARN_BANK],fill="#7b9575")
    d.polygon([to_canvas(p) for p in TARN_WATER],fill="#69958c")
    d.polygon([to_canvas(p) for p in [(-588,-218),(-571,-248),(-524,-264),(-474,-245),(-452,-213),
        (-475,-187),(-525,-166),(-567,-180)]],fill="#4f7e84")
    d.polygon([to_canvas(p) for p in [(-575,-216),(-561,-239),(-520,-253),(-480,-234),
        (-467,-213),(-490,-192),(-532,-180),(-557,-188)]],fill="#426b79")
    for x,y,width in [(-563,-224,13),(-533,-261,10),(-501,-234,17),(-552,-187,14),(-484,-204,8),(-518,-173,10),
                      (-580,-213,9),(-558,-249,8),(-501,-192,11),(-468,-220,5),(-546,-178,7)]:
        x,y=to_canvas((x,y));d.line((x,y,x+width,y),fill="#76a69a")
        d.point((x+width-1,y-1),fill="#a6c7b1")
    for x,y in [(-573,-190),(-580,-195),(-563,-197),(-478,-225),(-469,-229),(-551,-254),(-540,-247)]:
        x,y=to_canvas((x,y))
        d.ellipse((x-2,y-1,x+2,y),fill="#8aa777")
        d.point((x+1,y-1),fill="#cfba91")
    # Road shoulders and paths share the same stone-free palette.
    shoulders=Image.new("L",im.size);path=Image.new("L",im.size)
    for line, width in ROUTES:
        v=[to_canvas(c) for c in line]
        for mask,breadth in ((shoulders,width//2+5),(path,width//2)):
            pen=ImageDraw.Draw(mask)
            pen.line(v,fill=255,width=breadth,joint="curve")
            half=breadth//2
            for x,y in v:
                pen.ellipse((x-half,y-half,x+half,y+half),fill=255)
    for img,rad in [(shoulders,33),(path,28)]:
        x,y=to_canvas(CAMP)
        ImageDraw.Draw(img).ellipse((x-rad,y-rad*3//4,x+rad,y+rad*3//4),fill=255)
    for img,margin in ((shoulders,3),(path,0)):
        x,y=to_canvas((524,-216))
        ImageDraw.Draw(img).rounded_rectangle((x-46-margin,y-20-margin,x+46+margin,y+12+margin),6,fill=255)
    shoulder=shoulders.load();road=path.load()
    for y in range(360):
        for x in range(640):
            if road[x,y]:
                c=rng.choice(palette("#a2906f","#a79170","#aa9574","#ad9978","#aa9574")) if rng.randrange(4)==0 else "#a99170"
                pix[x,y]=tuple(bytes.fromhex(c[1:]))
            elif shoulder[x,y] and rng.randrange(3):
                pix[x,y]=(123,126,93)
    for i in range(1400):
        x,y=rng.randrange(640),rng.randrange(360)
        if road[x,y] and i%2:
            d.line((x,y,x+1,y),fill=rng.choice(palette("#c4ab85","#998769","#b59d78")))
    # Stone plaza and the aprons around occupied buildings.
    plaza_mask=Image.new("L",im.size)
    md=ImageDraw.Draw(plaza_mask)
    for border in (PLAZA, *PLAZA_APRONS):
        md.polygon([to_canvas(p) for p in border],fill=255)
    rng_stone = random.Random(402)
    im.paste("#777471",(0,0),plaza_mask)
    for row,y in enumerate(range(0,360,6)):
        x = -8 + (row % 3) * 3
        while x < 640:
            width = rng_stone.choice((6,7,9,10))
            if x >= 0 and x+width<640 and plaza_mask.getpixel((x,y)) and plaza_mask.getpixel((x+width,min(359,y+5))):
                c=rng_stone.choice(("#96948a","#a19c8c","#a7a294","#908d83","#a49b8c","#9b988e"))
                d.rounded_rectangle((x,y,x+width-1,y+4),radius=1,fill=c)
                d.line((x+1,y,x+width-2,y),fill="#b3ab99")
                d.line((x+1,y+4,x+width-2,y+4),fill="#84817a")
                if rng_stone.randrange(4)==0:
                    d.point((x+width//2,y+2),fill="#bbb09a")
            x+=width+1
    border=[to_canvas(point) for point in PLAZA]
    d.line(border+[border[0]],fill="#b4a88d",width=2,joint="curve")
    x,y=to_canvas((12,12))
    d.ellipse((x-17,y-11,x+17,y+11),outline="#d1b78e",width=2)
    d.ellipse((x-15,y-9,x+15,y+9),outline="#817b70")
    # Four broad plots, with soil rows identifiable from the farm gate.
    for field,(x0,y0,w,h) in enumerate(FARM_BEDS):
        x,y=to_canvas((x0,y0))
        w,h=w//2,h//2
        d.rounded_rectangle((x-2,y-1,x+w+1,y+h+1),radius=3,fill="#413b3a")
        d.rounded_rectangle((x,y,x+w-1,y+h),radius=2,fill="#785743")
        produce=[("#a5bb72","#659270"),("#deb27d","#719669"),
                 ("#c37661","#659270"),("#ceb478","#9c9c62")][field]
        for yy in range(y+3,y+h-1,5):
            d.line((x+2,yy+2,x+w-3,yy+2),fill="#9a714f",width=1)
            for xx in range(x+4,x+w-3,5):
                d.point((xx,yy-1),fill=produce[1])
                d.ellipse((xx-1,yy,xx+1,yy+1),fill=produce[0])
    # Broken flagstones show the change from woodland path to sanctuary.
    for i,(x,y) in enumerate([(490,-227),(508,-224),(526,-223),(544,-226),(553,-217),
                              (478,-214),(499,-212),(518,-210),(536,-213),(550,-208),
                              (507,-201),(527,-203),(540,-202)]):
        x,y=to_canvas((x,y)); w=(4,6,5)[i%3]
        d.rounded_rectangle((x-w,y-2,x+w,y+2),radius=2,fill="#777174")
        d.line((x-w+2,y-1,x+w-2,y-1),fill="#afa197")
    return im

def item_assets():
    records=[]
    for file in Path("resources/items").glob("*.tres"):
        text=file.read_text(encoding="utf-8-sig")
        id_=re.search(r'^id = &"([^"]+)"',text,re.M)
        if not id_:
            continue
        def val(name):
            match=re.search(r"^"+name+r" = (\d+)",text,re.M)
            return int(match[1]) if match else 0
        records.append((id_[1],val("category"),val("weapon_type"),val("equip_slot"),val("rarity")))
    records.sort()
    atlas=Image.new("RGBA",(32*8,32*math.ceil((len(records)+1)/8)))
    for n,(id_,category,weapon,slot,rarity) in enumerate(records):
        img,d=surface(32,32)
        draw_icon(d,id_,category,weapon,slot,rarity)
        atlas.alpha_composite(img,((n%8)*32,(n//8)*32))
    placeholder,d=surface(32,32)
    draw_icon(d,"unknown",3,0,0,0)
    atlas.alpha_composite(placeholder,((len(records)%8)*32,(len(records)//8)*32))
    save(atlas,"items.png")
    index=ASSETS/"item_icon_index.gd"
    rows="\n".join('\t&"'+record[0]+'": '+str(i)+',' for i,record in enumerate(records))
    index.write_text('extends RefCounted\n\n# Generated by tools/art/draw_grunwald.py.\nconst FALLBACK: int = '+str(len(records))+'\nconst SLOTS: Dictionary = {\n'+rows+'\n}\n',encoding="utf-8",newline="\n")


def draw_icon(d,id_,category,weapon,slot,rarity):
    tones=[("#a1a5ae","#e3daaa"),("#8ab8a7","#d9e2aa"),("#829fc0","#d3def2"),("#b88cc5","#efd7ec"),("#d0a266","#fff0a9")]
    base,shine=tones[rarity]
    d.ellipse((4,24,27,29),fill=(29,34,45,72))
    j=sum(id_.encode())%7
    p,r,l,e=d.polygon,d.rectangle,d.line,d.ellipse
    if category==0:
        if weapon==4:
            p([(6,7),(17,5),(25,10),(28,17),(24,24),(16,26),(6,25),(9,23),(17,22),(23,17),(20,12),(15,9),(8,10)],fill=INK)
            l([(7,8),(16,7),(23,11),(25,17),(22,22),(16,24),(7,24)],fill=WOOD,width=2)
            l([(8,9),(9,23)],fill=shine,width=1);l([(14,15),(19,15)],fill=base,width=2)
        else:
            reach=7 if weapon==3 else (4 if weapon==1 else 1)
            flank=1+(j%3)+(1 if weapon==2 else 0)
            p([(27-reach,2+reach),(29-reach,4+reach),(26-reach,10+reach),(12,24),(8-flank,21),(22-reach,5+reach)],fill=INK)
            p([(27-reach,3+reach),(27-reach,6+reach),(12,22),(10-flank,20),(23-reach,6+reach)],fill=base)
            l([(27-reach,3+reach),(10,21)],fill=shine,width=1)
            l([(7-j%2,17),(15+j%2,25)],fill=INK,width=3)
            l([(8,18),(14,24)],fill="#c69662",width=2)
            l([(10,23),(5,28)],fill=WOOD,width=3);d.point((5,28),fill=GOLD)
    elif category==1:
        accent=["#b19070","#b98a75","#9799ad","#8cad9e","#b9ae8b","#b28a91","#8ea8bf"][j]
        if slot==1:
            p([(5,18),(7,11),(12,7),(21,7),(25,11),(27,20),(23,23),(9,23)],fill=INK)
            p([(7,17),(9,12),(13,8),(20,8),(24,12),(25,18),(21,18),(21,21),(9,21)],fill=base)
            l((11,12,15,10,21,11),fill=shine,width=2);r((16,17,24,19),fill="#414454")
            if j%2:d.point((16,8),fill=GOLD)
        elif slot==2:
            p([(4,11),(10,7),(14,9),(18,9),(21,7),(28,11),(25,19),(22,18),(23,26),(9,26),(10,18),(7,19)],fill=INK)
            p([(6,12),(10,9),(13,11),(19,11),(22,9),(26,12),(24,17),(21,16),(21,24),(11,24),(11,16),(8,17)],fill=base)
            l((10,12,14,15,21,12),fill=shine,width=2);l((12,22,20,22),fill=accent,width=2)
        elif slot in (3,4,5):
            dims={3:(9,19,7),4:(6,26,8),5:(10,25,7)}
            y0,y1,w=dims[slot]
            for x in (8,17):
                p([(x,y0),(x+w,y0),(x+w+1,y1-2),(x+w,y1+1),(x-2,y1+1),(x-1,y0+3)],fill=INK)
                p([(x+1,y0+1),(x+w-1,y0+1),(x+w-1,y1-2),(x-1,y1-1)],fill=base)
                l((x+1,y0+2,x+1,y1-3),fill=shine)
                l((x,y1-3,x+w-1,y1-3),fill=accent,width=2)
        else:
            cy=15 if slot==7 else 12
            e((8,cy-5,24,cy+12),fill=INK);e((9,cy-4,23,cy+10),fill=accent);e((12,cy-1,20,cy+7),fill="#282a38")
            p([(11,cy-4),(16,cy-8),(21,cy-4),(19,cy+1),(14,cy+1)],fill=base)
            l((13,cy-4,16,cy-6,19,cy-4),fill=shine)
    elif category==2:
        liquid=["#649dab","#a15970","#698f9b","#b56c84","#d29d59","#9379a4","#90ad77"][j]
        p([(12,7),(20,7),(20,14),(25,19),(25,26),(21,29),(11,29),(7,26),(7,19),(12,14)],fill=INK)
        p([(13,9),(19,9),(19,15),(24,20),(23,25),(20,27),(12,27),(9,24),(9,20),(13,15)],fill=liquid)
        l((11,19,11,23,14,25),fill=shine,width=2)
        r((12,7,20,9),fill=WOOD);l((12,7,18,7),fill=GOLD)
        d.point((16,20),fill="#eadcc4")
    else:
        if "leaf" in id_:
            l((9,27,21,8),fill="#b1b575",width=2)
            p([(16,20),(9,18),(6,11),(13,11),(18,15)],fill="#71a478")
            p([(18,17),(20,9),(26,6),(27,13)],fill="#a3bf87")
        else:
            p([(6,22),(9,13),(17,7),(24,9),(27,17),(24,25),(14,28)],fill=INK)
            p([(8,22),(11,14),(17,9),(23,10),(25,16),(23,23),(14,26)],fill=base)
            l((11,14,17,10,23,11),fill=shine,width=2)


def crypt_assets():
    im=Image.new("RGB",(110,80),"#393c48")
    d=ImageDraw.Draw(im);rng=random.Random(92)
    colors=palette("#51515d","#565563","#61606a","#575866","#626273")
    for row in range(10):
        for x in range(-6+(row%2)*6,110,12):
            y=row*8
            d.rounded_rectangle((x,y,x+10,y+6),radius=1,fill=rng.choice(colors))
            d.line((x+2,y,x+8,y),fill="#76727a")
            if rng.randrange(4)==0:d.point((x+4,y+3),fill="#454654")
    # Worn edging and darkened wall seams give the center arena a clear silhouette.
    for x,y in [(5,4),(104,4),(5,75),(104,75)]:
        d.rectangle((x-1,y-1,x+1,y+1),fill="#948178")
    for x,y,w,h in [(0,0,109,79),(2,2,107,77),(4,4,105,75)]:
        d.rectangle((x,y,w,h),outline=("#333643" if x!=4 else "#646171"))
    d.line((9,7,100,7),fill="#6e6871")
    d.line((9,72,100,72),fill="#565363")
    for x,y,w in [(22,15,8),(72,61,10),(90,29,6),(14,58,6),(41,55,7),(51,24,8)]:
        d.line([(x,y),(x+2,y+1),(x+4,y),(x+w,y+2)],fill="#3f404d")
    save(im,"world/crypt_floor.png")
    for key,color in [("crypt_sigil","#8c758e"),("crypt_seal","#9f8b73")]:
        mosaic,draw=surface(55,42)
        draw.ellipse((1,4,53,38), fill=(30,30,44,95), outline="#444351", width=2)
        draw.ellipse((4,6,50,35), outline=color)
        draw.ellipse((6,8,48,33), outline="#6c6470")
        draw.polygon([(27,8),(44,20),(27,32),(10,20)],outline=color)
        draw.polygon([(22,20),(27,15),(32,20),(27,25)],fill="#50505d",outline=color)
        for x,y in [(27,5),(27,36),(4,20),(50,20),(15,10),(39,10),(15,31),(39,31)]:
            draw.rectangle((x-1,y-1,x+1,y+1),fill=color)
        save(mosaic,f"world/{key}.png")
    wall=Image.new("RGB",(36,16),"#343640")
    d=ImageDraw.Draw(wall)
    for row in range(3):
        for x in range(-5+(row%2)*5,36,10):
            y=row*6
            d.rectangle((x,y,x+8,y+4),fill="#555461" if row else "#74707a")
            d.line((x,y,x+8,y),fill="#87818a" if row==0 else "#666571")
    save(wall,"world/crypt_wall.png")


def world_assets():
    for key in ROOFS:
        save(house(key),f"world/{key}.png")
    for key in ("oak","birch","pine"):
        save(tree(key),f"world/{key}.png")
    for key in ("barrels","bench","cart","hay","fence","flowers","plants","rocks","tent","lantern","produce","well","stall","sign",
                "fire","dummy","chest","brazier","milestone","crate","shrubs","lavender","bridge",
                "pier","reeds","rope","planter","books"):
        im=prop(key)
        box=im.getbbox()
        if box:
            save(im.crop(box),f"world/{key}.png")
    fence,d=surface(12,43)
    d.line(((4,40),(8,2)),fill=INK,width=6)
    d.line(((4,39),(8,3)),fill="#906d56",width=3)
    d.line(((3,38),(7,4)),fill="#bf9967")
    for x,y in ((3,39),(5,27),(6,15),(8,3)):
        d.rectangle((x-2,y-2,x+2,y+2),fill="#765245",outline=INK)
        d.line(((x-1,y-1),(x+1,y-1)),fill="#c19a67")
    save(fence,"world/fence_side.png")
    save(sanctuary(),"world/ruin.png")
    ground=terrain()
    save(ground,"world/grunwald_ground.png")
    save(ground.crop((180,108,212,140)),"world/grass.png")
    # Paint the title from the exact same authored world placements.
    things=[(key,x,y,w) for _,key,x,y,w,_ in STRUCTURES]
    things.extend((key,x,y,w) for _,key,x,y,w in trees())
    things.extend(DECOR)
    things.extend(STORY_PROPS)
    bg=ground.convert("RGBA")
    kit={}
    for key,x,y,w in sorted(things,key=lambda e:e[2]):
        if key not in kit:
            kit[key]=Image.open(ASSETS/f"world/{key}.png").convert("RGBA")
        art=kit[key]
        scale=w/2/art.width
        art=art.resize((round(w/2),(9 if key=="fence" else round(art.height*scale))),Image.Resampling.NEAREST)
        cx,cy=to_canvas((x,y))
        foot=(16 if key=="ruin" else 6 if key in ROOFS else 4)
        bg.alpha_composite(art,(cx-art.width//2,cy+foot-art.height))
    bg=bg.crop((0,0,640,360))
    glaze=Image.new("RGBA",bg.size)
    g=glaze.load()
    for y in range(bg.height):
        for x in range(bg.width):
            g[x,y]=(24,32,42,max(0,int(155-0.25*x)+int(abs(y-180)*.09)))
    save(Image.alpha_composite(bg,glaze).convert("RGB"),"title.png")
    # Diagram reflecting the same routes, farmland, buildings and trailheads.
    chart=ground.resize((500,281),Image.Resampling.NEAREST)
    chart=Image.blend(chart,Image.new("RGB",chart.size,"#314b44"),.24)
    d=ImageDraw.Draw(chart)
    def xy(p):return (250+round(p[0]*500/1280),140+round(p[1]*500/1280))
    for route,width in ROUTES:
        d.line([xy(point) for point in route],fill="#b69a75",width=max(4,round(width*.27)),joint="curve")
    d.polygon([xy(point) for point in PLAZA],fill="#a7a093",outline="#c5b898")
    for _,key,x,y,w,_ in STRUCTURES:
        if key in ROOFS:
            cx,cy=xy((x,y-16))
            d.rectangle((cx-w//9,cy-9,cx+w//9,cy+7),fill=ROOFS[key][2],outline="#303743",width=2)
    for point,c in [((12,14),"#9ad0c2"),(RUIN,"#ddbbff"),(CAMP,"#ffb983"),
                    ((295,251),"#dcb76f"),((-519,-215),"#86b9b8")]:
        x,y=xy(point)
        d.ellipse((x-6,y-6,x+6,y+6),fill=c,outline=INK,width=2)
    save(chart,"world/grunwald_map.png")


if __name__ == "__main__":
    import sys
    preview = cast_assets()
    world_assets()
    from write_grunwald_scene import write_scene
    write_scene()
    crypt_assets()
    item_assets()
    if len(sys.argv)>1:
        preview.save(sys.argv[1],optimize=True)
