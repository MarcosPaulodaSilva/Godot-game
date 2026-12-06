"""Guests reuse painted figures of the cast with new colours. Chapter 4: Leif wears the
guard's armour with a grey Migriard tabard, Elara the traveller's clothes in the
Nachtwald black and wine. The envoys of the Great Houses (chapters 3 and 4) stop
borrowing Julian's, Henry's and Kian's figures: Maren (Falkenberg, defence) wears the
smith's apron dyed crimson with dark hair, Tobias (Eichenwald, oak and harvest) the
noble's cloak in forest green, and Adela (Silberhain, silver moon) the archivist's
robe in moonlit silver. Run from motor/:
    python3 art-tools/recolor-guests.py
"""
import colorsys
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parent.parent / "assets" / "new-world"

def recolor(source, target, rule, kind):
    image = Image.open(source).convert("RGBA")
    px = image.load()
    for y in range(image.height):
        for x in range(image.width):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
            changed = rule(h * 360, s, v, y / image.height, kind)
            if changed:
                nr, ng, nb = colorsys.hsv_to_rgb(changed[0] / 360 % 1, changed[1], changed[2])
                px[x, y] = (round(nr * 255), round(ng * 255), round(nb * 255), a)
    image.save(target)

def leif(h, s, v, fy, kind):
    # Blue tabard and scarf become a cold grey-green; gold trim turns to silver.
    if 195 <= h <= 250 and s > .2:
        return (180, s * .35, min(1, v * 1.05))
    if 35 <= h <= 60 and s > .45 and v > .45:
        return (210, .08, min(1, v * 1.08))
    return None

def elara(h, s, v, fy, kind):
    # Auburn hair becomes near black; the brown vest and straps a deep wine.
    if 5 <= h <= 42 and s > .42 and v < .82:
        if v < .5:
            return (330, s * .55, v * .55)
        return (345, min(1, s * 1.05), v * .62)
    return None

def maren(h, s, v, fy, kind):
    # Brown apron and hair share one hue: the hair (top of the figure) turns near black,
    # the apron a Falkenberg crimson. Very dark pixels (boots, outlines) stay.
    hair = .27 if kind == "actor" else .62
    if (h <= 18 or h >= 350) and s > .35 and v < .68:
        if fy < hair:
            return (18, s * .6, v * .55)
        if v > .22:
            return (352, min(1, s * 1.25), v * 1.05)
    return None

def tobias(h, s, v, fy, kind):
    # The violet cloak becomes Eichenwald green; gold trim and hair stay.
    if 285 <= h <= 355 and s > .15 and v < .7 and not (kind == "portrait" and fy < .3):
        return (128, min(1, s * 1.15), v * .95)
    return None

def adela(h, s, v, fy, kind):
    # The slate robe below the face turns pale silver.
    if 180 <= h <= 320 and s < .35 and v < .75 and fy > (.25 if kind == "actor" else .6):
        return (218, .1, min(.92, v * 1.55 + .08))
    return None

for kind in ("actor", "portrait"):
    recolor(root / kind / "guard.png", root / kind / "leif.png", leif, kind)
    recolor(root / kind / "carrier.png", root / kind / "elara.png", elara, kind)
    recolor(root / kind / "brunna.png", root / kind / "maren.png", maren, kind)
    recolor(root / kind / "noble.png", root / kind / "tobias.png", tobias, kind)
    recolor(root / kind / "signe-down.png", root / kind / "adela.png", adela, kind)
print("leif, elara, maren, tobias e adela gerados em actor/ e portrait/")
