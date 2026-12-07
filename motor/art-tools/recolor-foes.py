"""Foes that shared a painted figure get their own colours (0.10.76). The veteran stops
looking like any road bandit: dark iron hood and a blood-red cloak. The husk (casca) of
the crypt stops being a blue shadow: an ash-grey husk with ember eyes. Run from motor/:
    python3 art-tools/recolor-foes.py
"""
import colorsys
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parent.parent / "assets" / "new-world" / "actor"

def recolor(source, target, rule):
    image = Image.open(root / source).convert("RGBA")
    px = image.load()
    for y in range(image.height):
        for x in range(image.width):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
            changed = rule(h * 360, s, v, y / image.height, x / image.width)
            if changed:
                nr, ng, nb = colorsys.hsv_to_rgb(changed[0] / 360 % 1, max(0, min(1, changed[1])), max(0, min(1, changed[2])))
                px[x, y] = (round(nr * 255), round(ng * 255), round(nb * 255), a)
    image.save(root / target)

def veteran(h, s, v, fy, fx):
    # Rust cloak and scarf turn blood red; the brown hood an iron grey.
    if (h <= 28 or h >= 350) and s > .5 and v > .2:
        return (354, s * 1.05, v * .82)
    if fy < .3 and 15 <= h <= 50 and s <= .5 and .15 < v < .55:
        return (215, s * .25, v * .95)
    # Leather goes darker, like old soldier's kit.
    if fy >= .3 and 15 <= h <= 45 and s > .25 and v < .6:
        return (h, s * .8, v * .78)
    return None

def husk(h, s, v, fy, fx):
    # The blue shadow becomes ash and old bone; the cyan eyes burn like embers.
    if 170 <= h <= 260:
        if s > .35 and v > .7:
            return (28, .95, min(1, v * 1.05))
        return (32, s * .3, min(1, v * 1.35 + .05))
    return None

recolor("outlaw.png", "veteran.png", veteran)
recolor("shade.png", "husk.png", husk)
print("veteran e husk gerados em assets/new-world/actor/")
