"""Texturas de chão de pedra do editor de cenários (0.10.80), com o mesmo relevo e luz do
chão novo da cripta e de Vadronia (stone_kit.py). Cada textura tem 128 x 128 pixels,
cobre 32 x 32 unidades e repete sem emenda. Os outros chãos (grama, terra, água...)
continuam em art-tools/scene-tiles.mjs, que pula os tipos marcados com kit:true em
game/data/scene-pieces.js.
Rode a partir de motor/:  python3 art-tools/stone-tiles.py
"""
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
import stone_kit as sk  # noqa: E402

P = 128
out = Path(__file__).resolve().parent.parent / "assets" / "cenario" / "chao"


def tile(rects, repeat, palette, grout, seed_rng, *, corner=4, bevel=4, warp=2.0, warp_cell=32,
         relief=1.4, light=1.3, grout_width=1.4):
    noise = sk.periodic_noise(P)
    n = 3 * P
    lab, dist, height = sk.stone_field(n, n, rects, seed_rng, warp=warp, corner=corner, bevel=bevel,
                                       warp_cell=warp_cell, noise=noise, repeat=repeat)
    albedo = sk.palette_albedo(lab, palette, seed_rng, .06)
    stain = noise(n, n, 64, seed_rng, 3)
    albedo *= (.88 + .24 * stain)[..., None]
    img = sk.compose(albedo, dist, height * relief, grout, seed_rng, grain=.07, light=light,
                     ao_width=3, grout_width=grout_width, noise=noise)
    return img, dist, noise


def center(img):
    return img[P:2 * P, P:2 * P]


def moss(img, dist, noise, rng, color, amount):
    n = img.shape[0]
    patch = noise(n, n, 48, rng, 3)
    seam = np.clip(1 - dist / 5, 0, 1)
    m = np.clip((patch - (1 - amount)) * 3, 0, 1) * (seam + .25)
    m = np.clip(m, 0, .9)
    fine = noise(n, n, 3, rng, 2)
    c = np.array(color, np.float32) * (.75 + .5 * fine[..., None])
    return img * (1 - m[..., None]) + c * m[..., None]


def flag(seed, palette, grout, cell=16):
    rng = np.random.default_rng(seed)
    base = sk.torus_flagstones(P, cell, rng, sizes=((2, 2), (3, 2), (2, 3), (2, 1), (1, 2), (3, 3)),
                               weights=(5, 3, 3, 2, 2, 2))
    return tile(base, len(base) // 9, palette, grout, rng) + (rng,)


crypt_violet = [(82, 76, 92), (78, 72, 88), (86, 79, 96), (76, 70, 86), (84, 78, 92)]
crypt_blue = [(76, 86, 92), (72, 82, 88), (80, 90, 95), (70, 79, 86), (78, 87, 90)]
crypt_earth = [(96, 88, 80), (92, 84, 78), (100, 91, 82), (88, 81, 76), (95, 87, 79)]
textures = {}

img, dist, noise, rng = flag(51, crypt_violet, (26, 22, 32))
textures["cripta"] = img
img, dist, noise, rng = flag(52, crypt_violet, (26, 22, 32))
textures["musgo"] = moss(img, dist, noise, rng, (70, 96, 52), .75)
img, dist, noise, rng = flag(53, crypt_blue, (24, 29, 33))
textures["cripta-umida"] = moss(img, dist, noise, rng, (56, 80, 66), .4)
img, dist, noise, rng = flag(54, crypt_earth, (34, 29, 27))
textures["cripta-terra"] = moss(img, dist, noise, rng, (92, 76, 54), .5)
img, dist, noise, rng = flag(55, [(158, 144, 116), (148, 135, 110), (164, 150, 121), (140, 129, 106), (153, 141, 117)], (52, 46, 38))
textures["lajes"] = img
rng = np.random.default_rng(56)
base = sk.torus_courses(P, 8, rng, slab=(18, 30))
img, dist, noise = tile(base, len(base) // 15, [(156, 148, 130), (146, 139, 123), (162, 153, 134), (138, 132, 118), (151, 144, 128)],
                        (52, 46, 38), rng, corner=3, bevel=2.6, warp=1.0, warp_cell=16, relief=1.3, grout_width=1.6)
textures["calcada"] = moss(img, dist, noise, rng, (86, 104, 48), .25)

for name, img in textures.items():
    sk.save(center(img), out / f"{name}.png")
print(f"{len(textures)} texturas de pedra em assets/cenario/chao/")
