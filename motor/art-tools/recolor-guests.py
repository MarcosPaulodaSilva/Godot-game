"""Leif Haldren and Elara Nachtwald (chapter 4) reuse painted figures of the cast with
new colours: Leif wears the guard's armour with a grey Migriard tabard, Elara the
traveller's clothes in the Nachtwald black and wine. Run from motor/:
    python3 art-tools/recolor-guests.py
"""
import colorsys
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parent.parent / "assets" / "new-world"

def recolor(source, target, rule):
    image = Image.open(source).convert("RGBA")
    px = image.load()
    for y in range(image.height):
        for x in range(image.width):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
            changed = rule(h * 360, s, v)
            if changed:
                nr, ng, nb = colorsys.hsv_to_rgb(changed[0] / 360 % 1, changed[1], changed[2])
                px[x, y] = (round(nr * 255), round(ng * 255), round(nb * 255), a)
    image.save(target)

def leif(h, s, v):
    # Blue tabard and scarf become a cold grey-green; gold trim turns to silver.
    if 195 <= h <= 250 and s > .2:
        return (180, s * .35, min(1, v * 1.05))
    if 35 <= h <= 60 and s > .45 and v > .45:
        return (210, .08, min(1, v * 1.08))
    return None

def elara(h, s, v):
    # Auburn hair becomes near black; the brown vest and straps a deep wine.
    if 5 <= h <= 42 and s > .42 and v < .82:
        if v < .5:
            return (330, s * .55, v * .55)
        return (345, min(1, s * 1.05), v * .62)
    return None

for kind in ("actor", "portrait"):
    recolor(root / kind / "guard.png", root / kind / "leif.png", leif)
    recolor(root / kind / "carrier.png", root / kind / "elara.png", elara)
print("leif.png e elara.png gerados em actor/ e portrait/")
