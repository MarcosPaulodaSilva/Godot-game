"""Draw the capital paving, Morigan architecture, and the two royal interiors."""
from pathlib import Path
import random

from PIL import Image, ImageDraw

from draw_cast import BASE, CAST, VIEWS, figure

OUT = BASE / "capital"
OUT.mkdir(parents=True, exist_ok=True)
RNG = random.Random(127)


def tiles(draw, bounds, colors, tile=(11, 6)):
    left, top, right, bottom = bounds
    w, h = tile
    for row, y in enumerate(range(top, bottom, h)):
        for x in range(left - (w // 2) * (row % 2), right, w):
            start = max(x, left)
            end = min(x + w - 2, right - 1)
            if start > end:
                continue
            color = RNG.choice(colors)
            draw.rectangle((start, y, end, min(y + h - 2, bottom - 1)), fill=color)


def banner(d, x, y, scale=1):
    def points(pairs):
        return [(x + u * scale, y + v * scale) for u, v in pairs]
    d.polygon(points([(0,0),(14,0),(14,22),(7,27),(0,22)]), fill="#203b63", outline="#a7a1a2")
    d.line(points([(2,19),(6,13),(8,16),(10,14),(12,19)]), fill="#c5cfda", width=scale)
    d.line(points([(4,7),(5,10),(10,10),(11,7),(9,8),(7,5),(6,8),(4,7)]), fill="#e0d8be", width=scale)
    d.line(points([(7,11),(7,14)]), fill="#e8d9b0", width=scale)
    d.line(points([(6,12),(8,12)]), fill="#e8d9b0", width=scale)


def capital():
    from draw_capital_ground import draw_ground
    image = draw_ground()
    image.save(OUT / "cidade.png")
    image.resize((320,180), Image.Resampling.NEAREST).save(OUT / "mapa.png")


def furniture():
    for asset in ("mesa","arquivo_estante","janela","alcova"):
        im=Image.new("RGBA",(64,40))
        d=ImageDraw.Draw(im)
        if asset=="mesa":
            d.ellipse((2,27,61,38),fill="#27223575")
            d.rectangle((7,8,57,33),fill="#503636",outline="#282432",width=2)
            d.rectangle((4,7,60,22),fill="#745446",outline="#302735",width=2)
            d.line((8,10,56,10),fill="#a27d56")
            d.rectangle((20,13,32,18),fill="#bca482",outline="#51443e")
            d.polygon([(39,14),(46,12),(51,16),(50,19),(43,18)],fill="#e4d3a5",outline="#675444")
            d.line((41,15,48,16),fill="#a79370")
            d.rectangle((11,13,13,18),fill="#deb88a")
            d.point((12,12),fill="#f5be6c")
        elif asset=="arquivo_estante":
            d.rectangle((4,2,61,36),fill="#644539",outline="#302634",width=2)
            for y in (6,17,28):
                d.rectangle((7,y,58,y+7),fill="#382d34")
                for x in range(9,56,5):
                    d.rectangle((x,y+(x+y)%3,x+2,y+6),fill=RNG.choice(["#ad8a55","#84777a","#99795d","#5c777c","#876354"]))
                d.line((7,y+8,58,y+8),fill="#9e7853")
        elif asset=="janela":
            d.rounded_rectangle((16,1,46,36),radius=9,fill="#303746",outline="#b0a0a0",width=2)
            d.rounded_rectangle((20,4,42,32),radius=6,fill="#355b77",outline="#252c41")
            d.polygon([(23,10),(29,9),(37,26),(34,29)],fill="#5d8399")
            d.line((31,6,31,30),fill="#97858b",width=2)
            d.line((22,18,40,18),fill="#8f7f8a",width=2)
        else:
            im=Image.new("RGBA",(64,68))
            d=ImageDraw.Draw(im)
            d.rounded_rectangle((7,1,57,66),radius=12,fill="#4d4c5b",outline="#a39797",width=3)
            d.rounded_rectangle((13,6,51,64),radius=10,fill="#272834")
            d.rounded_rectangle((16,10,48,63),radius=8,fill="#573f39",outline="#322836",width=2)
            d.line((31,14,31,62), fill="#8a6b55")
        im.save(OUT / f"{asset}.png")


def castle():
    im = Image.new("RGBA", (225,115))
    d = ImageDraw.Draw(im)
    stone = ["#83808a","#99939a","#948990","#716e7f","#a6a0a3"]
    d.ellipse((4,89,223,114), fill="#2a273868")
    d.rectangle((35,47,195,105), fill="#574f62", outline="#303040", width=3)
    tiles(d, (38,51,193,103), stone, (12,6))
    for x,y,w,h in [(15,29,36,66),(48,13,32,76),(149,12,32,77),(184,27,34,67),(96,8,40,91)]:
        d.rectangle((x,y+14,x+w,y+h), fill="#514d63", outline="#2c2b40", width=2)
        tiles(d,(x+2,y+16,x+w-1,y+h-1),stone,(9,5))
        d.polygon([(x-4,y+16),(x+w//2,y-7),(x+w+4,y+16)], fill="#293e63", outline="#1c2a43")
        for level in range(y+1,y+15,4):
            half = round((level-y+7)/23*(w//2+3))
            d.line((x+w//2-half,level,x+w//2+half,level), fill="#456386")
        d.rectangle((x+w//2-2,y+28,x+w//2+2,y+38), fill="#212c41")
        d.line((x+w//2,y+30,x+w//2,y+36), fill="#d8bd8d")
    for x in (53,157):
        banner(d,x,62)
    for x in (77,146):
        d.rounded_rectangle((x,73,x+7,90), radius=3, fill="#343248", outline="#b1a496")
        d.line((x+3,77,x+3,86), fill="#e5c17f")
    d.rounded_rectangle((92,59,135,109), radius=13, fill="#282536", outline="#b4a5a1", width=3)
    d.rounded_rectangle((98,65,129,108), radius=10, fill="#564439", outline="#282536", width=2)
    for x in range(103,127,5):
        d.line((x,82,x,103), fill="#786050")
    for y in (103,107,111):
        d.rectangle((88,y,139,y+2), fill="#8d8689")
        d.line((88,y,139,y), fill="#b4a69d")
    im.save(OUT / "castelo.png")


def interiors():
    for room in ("salao","arquivo"):
        im = Image.new("RGB",(640,360),"#1b2130")
        d = ImageDraw.Draw(im)
        d.rectangle((156,79,483,260), fill="#555160", outline="#a2a2a4", width=3)
        tiles(d,(160,89,480,257),["#83818a","#8b8790","#89858c","#807e87"],(8,6))
        d.rectangle((163,107,476,251),outline="#b5a99a")
        d.rectangle((165,109,474,249),outline="#676775")
        d.rectangle((158,80,481,103), fill="#3c4354", outline="#a5a1a0", width=2)
        tiles(d,(162,83,478,100),["#565667","#626274","#707080"],(11,5))
        for x in range(173,476,43):
            d.rectangle((x,81,x+5,107), fill="#a69d9f", outline="#55505b")
            d.rectangle((x-2,103,x+7,109), fill="#6c656c")
        for x in (184,442):
            banner(d,x,83,1)
        d.rectangle((298,255,342,264), fill="#a1998d", outline="#514c54")
        if room == "salao":
            d.rectangle((297,101,343,248), fill="#253d68", outline="#c0b18c", width=2)
            for y in range(119,245,17):
                d.polygon([(320,y-6),(326,y),(320,y+6),(314,y)], outline="#9c9baf")
            for x in (301,339):
                d.line((x,105,x,245),fill="#716f84")
            for x in range(299,343,3):
                d.line((x,248,x,250),fill="#c0b18c")
            for x in (253,318,385):
                d.rounded_rectangle((x-8,87,x+8,118), radius=3, fill="#4f3239", outline="#b6956a", width=2)
                d.rectangle((x-6,103,x+6,113), fill="#384e6d", outline="#a8a4a1")
        else:
            d.rectangle((207,154,433,221), fill="#263a54", outline="#b3a688", width=2)
            for x in range(224,432,28):
                d.rectangle((x,168,x+12,209), outline="#786f7c")
        # Discreet pale corner motifs frame the room, leaving the walkways clear.
        for x,y,sx,sy in ((168,112,1,1),(472,112,-1,1),(168,246,1,-1),(472,246,-1,-1)):
            d.line((x,y,x+11*sx,y,x+11*sx,y+7*sy),fill="#b2a692")
            d.line((x,y,x,y+11*sy,x+7*sx,y+11*sy),fill="#b2a692")
        im.save(OUT / f"{room}.png")


CAST.update({
    "beatrice": ("#f5e0da","#6f514b","#344c79","#c7cad5","knot","dress","sash"),
    "henry": ("#f6e0d6","#694838","#405775","#c1c5d2","swept","coat","sash"),
    "julian": ("#f5ded5","#57403a","#45647a","#c3cdd9","scruff","plate","guard"),
    "kian": ("#f6e1d9","#61463f","#69748c","#cdd0db","bob","tunic","shawl"),
    "adal": ("#ead2c6","#4d4140","#3e5c75","#d1d5dd","helm","plate","guard"),
    "mathilde": ("#f7d9cb","#a26947","#996550","#eed1a7","bun","apron","merchant"),
    "rikard": ("#edccb8","#79523c","#53735b","#d9c495","beard","coat","porter"),
    "signe": ("#eedad5","#735157","#59747f","#d6c9b4","braid","dress","sash"),
    "wolfram": ("#ead2ca","#42383b","#855c52","#dbc19a","cap","apron","smith"),
    "frida": ("#f4e0d9","#957360","#835b70","#d5aaac","wrap","dress","inn"),
    "ilmara": ("#ead3ca","#554241","#6e6982","#c7c5d0","ponytail","coat","herbs"),
    "otto_urbano": ("#efd5c9","#605057","#8b785e","#e5c9a6","beret","tunic","merchant"),
})


def cast():
    keys = ("beatrice","henry","julian","kian","adal","mathilde","rikard","signe","wolfram","frida","ilmara","otto_urbano")
    for key in keys:
        sheet = Image.new("RGBA",(96,32))
        for i, view in enumerate(VIEWS):
            frame, _, _ = figure(key,view)
            if key == "beatrice" and view != "back":
                Draw = ImageDraw.Draw(frame)
                Draw.line((8,5,15,5), fill="#c2c7d4")
                Draw.point((10,4), fill="#dfdce4")
                Draw.point((13,4), fill="#dfdce4")
            sheet.alpha_composite(frame,(i*24,0))
        sheet.save(BASE / "actors" / f"{key}.png")
        portrait = Image.new("RGBA",(56,64),"#35414f")
        portrait.alpha_composite(sheet.crop((4,0,20,19)).resize((48,57),Image.Resampling.NEAREST),(4,4))
        portrait.save(BASE / "portraits" / f"{key}.png")


if __name__ == "__main__":
    capital()
    castle()
    from draw_buildings import castle as new_castle
    new_castle().save(OUT / "castelo.png", optimize=True)
    furniture()
    interiors()
    cast()
