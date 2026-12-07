"""Peças da cripta com volume (0.10.82): sarcófago, coluna quebrada, entulho, urna, ossos e
velas, no mesmo tamanho de recorte das antigas (art-tools/scene-props.mjs), para a largura no
mundo continuar a mesma. Cada peça é pintada 9x maior que a grade, com luz do noroeste sobre faces de
pedra de stone_kit.py, e reduzida com filtro; ganha contorno escuro e sombra no chão.
Rode a partir de motor/:  python3 art-tools/crypt-props.py
"""
import math
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

sys.path.insert(0, str(Path(__file__).resolve().parent))
import stone_kit as sk  # noqa: E402

out = Path(__file__).resolve().parent.parent / "assets" / "new-world" / "prop"
SS = 9   # pinta 9x a grade da peça e grava 3x, o tamanho das peças antigas
OUT = 3
STONE = [(118, 112, 126), (110, 104, 118), (124, 117, 130), (104, 99, 112)]


class Canvas:
    """RGBA em float, desenhado em escala SS e reduzido no fim."""

    def __init__(self, w, h, seed):
        self.w, self.h = w * SS, h * SS
        self.rgb = np.zeros((self.h, self.w, 3), np.float32)
        self.a = np.zeros((self.h, self.w), np.float32)
        self.rng = np.random.default_rng(seed)

    def mask(self, draw_fn):
        m = Image.new("L", (self.w, self.h), 0)
        draw_fn(ImageDraw.Draw(m), SS)
        return np.asarray(m, np.float32) / 255

    def put(self, mask, color):
        m = mask[..., None]
        self.rgb = self.rgb * (1 - m) + color * m
        self.a = np.maximum(self.a, mask)

    def stone(self, palette=STONE, cell=14, courses=None, relief=1.3, tone=1.0):
        """Textura de pedra do tamanho do canvas: lajes (cell) ou fiadas (courses)."""
        rng = self.rng
        if courses:
            rects = sk.lay_courses(self.w, self.h, rng, row=(courses * SS * .9, courses * SS * 1.1),
                                   slab=(courses * SS * 1.6, courses * SS * 3))
        else:
            rects = sk.lay_flagstones(self.w, self.h, cell * SS, rng)
        lab, dist, height = sk.stone_field(self.w, self.h, rects, rng, warp=1.5 * SS, corner=2 * SS,
                                           bevel=2.5 * SS, warp_cell=12 * SS)
        alb = sk.palette_albedo(lab, palette, rng, .06) * tone
        return sk.compose(alb, dist, height * relief, (38, 34, 44), rng, grain=.08, light=1.4,
                          ao_width=2 * SS, grout_width=1.2 * SS)

    def plain(self, palette=STONE, tone=1.0):
        n = sk.value_noise(self.h, self.w, 8 * SS, self.rng, 4)
        base = np.array(palette[0], np.float32) * tone
        return base * (.82 + .36 * n[..., None])

    def shadow(self, cx, cy, rx, ry, strength=.5):
        yy, xx = np.mgrid[0:self.h, 0:self.w].astype(np.float32)
        d = ((xx - cx * SS) / (rx * SS)) ** 2 + ((yy - cy * SS) / (ry * SS)) ** 2
        s = np.clip(1 - d, 0, 1) ** .8 * strength
        self.rgb = self.rgb * (1 - s[..., None]) + np.array([12, 10, 16], np.float32) * s[..., None]
        self.a = np.maximum(self.a, s)

    def finish(self, name, outline=True):
        img = np.dstack([np.clip(self.rgb, 0, 255), np.clip(self.a * 255, 0, 255)]).astype(np.uint8)
        im = Image.fromarray(img, "RGBA")
        if outline:
            solid = im.getchannel("A").point(lambda v: 255 if v > 200 else 0)
            ring = solid.filter(ImageFilter.MaxFilter(2 * SS + 1))
            line = Image.new("RGBA", im.size, (24, 20, 28, 255))
            line.putalpha(ring.point(lambda v: v))
            base = Image.new("RGBA", im.size, (0, 0, 0, 0))
            base.alpha_composite(line)
            # O contorno só onde não havia nada (nem a sombra suave).
            keep = Image.fromarray((self.a < .6).astype(np.uint8) * 255)
            line.putalpha(Image.fromarray(np.minimum(np.asarray(ring), np.asarray(keep))))
            im2 = Image.new("RGBA", im.size, (0, 0, 0, 0))
            im2.alpha_composite(im)
            im2.alpha_composite(line)
            im = im2
        im = im.resize((self.w * OUT // SS, self.h * OUT // SS), Image.LANCZOS)
        im.save(out / f"{name}.png", optimize=True)


def vertical(c, y0, y1, top=1.0, bottom=.6):
    g = np.ones(c.h, np.float32)
    a, b = int(y0 * SS), int(y1 * SS)
    g[a:b] = np.linspace(top, bottom, max(1, b - a))
    return g[:, None, None]


def moss(c, mask, amount=.35, color=(74, 98, 56)):
    n = sk.value_noise(c.h, c.w, 6 * SS, c.rng, 3)
    m = np.clip((n - (1 - amount)) * 4, 0, 1) * mask
    col = np.array(color, np.float32) * (.8 + .4 * sk.value_noise(c.h, c.w, 1.5 * SS, c.rng, 2)[..., None])
    c.rgb = c.rgb * (1 - m[..., None]) + col * m[..., None]


def sarcophagus():
    c = Canvas(64, 46, 7)
    c.shadow(33, 41, 31, 5, .55)
    front = c.mask(lambda d, s: d.rectangle((5 * s, 20 * s, 59 * s, 41 * s), fill=255))
    lid = c.mask(lambda d, s: d.rectangle((3 * s, 5 * s, 61 * s, 21 * s), fill=255))
    lid_edge = c.mask(lambda d, s: d.rectangle((3 * s, 19 * s, 61 * s, 23 * s), fill=255))
    c.put(front, c.plain(tone=1.0) * vertical(c, 20, 41, .8, .5))
    # Painéis entalhados na frente.
    for x in range(9, 56, 12):
        p = c.mask(lambda d, s, x=x: d.rectangle((x * s, 25 * s, (x + 8) * s, 37 * s), fill=255))
        inner = c.mask(lambda d, s, x=x: d.rectangle(((x + 1) * s, 26 * s, (x + 7) * s, 36 * s), fill=255))
        c.rgb *= (1 - .25 * (p - inner))[..., None]
        c.rgb *= (1 - .12 * inner)[..., None]
        hi = c.mask(lambda d, s, x=x: d.line(((x + 1) * s, 37 * s, (x + 8) * s, 37 * s), width=s))
        c.rgb += (hi * 30)[..., None]
    lid_tex = c.plain(tone=1.04)
    # Figura deitada em relevo na tampa: cabeça, corpo e mãos sobre a espada.
    c.put(lid, lid_tex)
    fig = c.mask(lambda d, s: (d.ellipse((12 * s, 8 * s, 19 * s, 17 * s), fill=255),
                               d.rounded_rectangle((18 * s, 8.5 * s, 50 * s, 16.5 * s), radius=4 * s, fill=255),
                               d.polygon([(50 * s, 9 * s), (56 * s, 12.5 * s), (50 * s, 16 * s)], fill=255)))
    # Relevo: sombra ao sul da figura, brilho ao norte e a própria figura um pouco mais clara.
    below = np.roll(fig, int(1.3 * SS), axis=0) * (1 - fig) * lid
    above = fig * (1 - np.roll(fig, int(1.1 * SS), axis=0))
    c.rgb *= (1 - .45 * below)[..., None]
    c.put(fig, c.plain(tone=1.12) * vertical(c, 8, 17, 1.08, .86))
    c.rgb += (above * 34)[..., None]
    sword = c.mask(lambda d, s: d.line((24 * s, 12.5 * s, 49 * s, 12.5 * s), fill=255, width=s))
    c.rgb = c.rgb * (1 - .3 * sword[..., None])
    hands = c.mask(lambda d, s: d.ellipse((22 * s, 10.5 * s, 26 * s, 14.5 * s), fill=255))
    c.rgb += (hands * 20)[..., None]
    c.put(lid_edge, c.plain(tone=.82) * vertical(c, 19, 23, .9, .6))
    rim = c.mask(lambda d, s: d.line((3 * s, 5.5 * s, 61 * s, 5.5 * s), fill=255, width=s))
    c.rgb += (rim * 34 * lid)[..., None]
    crack = sk.cracks((c.w, c.h), 5, c.rng, (6 * SS, 7 * SS, 58 * SS, 38 * SS), (30, 26, 34, 200), (1, 2), (10, 30))
    c.rgb = sk.blend(c.rgb, crack)
    moss(c, front * vertical(c, 32, 41, 0, 1)[..., 0], .3)
    moss(c, lid, .2)
    c.finish("sarcophagus")


def broken_pillar():
    c = Canvas(30, 72, 11)
    c.shadow(16, 68, 15, 3.5, .55)
    plinth_top = c.mask(lambda d, s: d.rectangle((2 * s, 58 * s, 28 * s, 63 * s), fill=255))
    plinth = c.mask(lambda d, s: d.rectangle((2 * s, 62 * s, 28 * s, 69 * s), fill=255))
    c.put(plinth, c.stone(courses=4, tone=.9) * vertical(c, 62, 69, .8, .5))
    c.put(plinth_top, c.plain(tone=1.15))
    # Fuste cilíndrico com caneluras e topo partido.
    xs = np.arange(c.w, dtype=np.float32) / SS
    rng = c.rng
    top = np.array([9 + 9 * abs(math.sin(i / SS * .9)) * (1 if (i // (2 * SS)) % 2 else .5) + rng.uniform(0, 1.5) for i in range(c.w)], np.float32)
    top = np.convolve(top, np.ones(SS) / SS, mode="same")
    yy = np.arange(c.h, dtype=np.float32)[:, None] / SS
    shaft = ((xs >= 7) & (xs <= 23))[None, :] & (yy >= top[None, :]) & (yy <= 60)
    shaft = shaft.astype(np.float32)
    u = np.clip((xs - 7) / 16, 0, 1) * 2 - 1
    roundness = np.sqrt(np.clip(1 - u * u, 0, 1))
    lit = (.55 + .6 * np.clip(roundness * .8 - u * .45, 0, 1.2))[None, :]
    flutes = (.85 + .15 * np.cos((xs - 7) / 16 * math.pi * 10))[None, :]
    tex = c.plain(tone=1.05) * (lit * flutes)[..., None]
    for y in (24, 40):
        tex[int(y * SS):int(y * SS) + SS] *= .55
    c.put(shaft, tex)
    # Face da quebra, mais clara, logo abaixo do topo.
    brk = ((xs >= 7) & (xs <= 23))[None, :] & (yy >= top[None, :]) & (yy <= top[None, :] + 2.2)
    c.rgb = np.where(brk[..., None], c.rgb * 1.5 + 22, c.rgb)
    moss(c, shaft * (yy > 46), .45)
    # Pedaços caídos.
    for (x, y, w, h) in ((23, 64, 6, 4), (0, 66, 4, 3)):
        m = c.mask(lambda d, s, x=x, y=y, w=w, h=h: d.polygon([(x * s, (y + h) * s), ((x + 1) * s, y * s), ((x + w) * s, (y + 1) * s), ((x + w) * s, (y + h) * s)], fill=255))
        c.put(m, c.plain(tone=1.0))
    c.finish("brokenPillar")


def rubble():
    c = Canvas(52, 28, 13)
    c.shadow(26, 23, 24, 4.5, .5)
    rng = c.rng
    blocks = sorted([(rng.uniform(3, 42), rng.uniform(6, 19), rng.uniform(5, 11), rng.uniform(3, 6)) for _ in range(14)], key=lambda b: b[1])
    for x, y, w, h in blocks:
        tilt = rng.uniform(-1.5, 1.5)
        topm = c.mask(lambda d, s: d.polygon([(x * s, (y + tilt) * s), ((x + w) * s, (y - tilt) * s), ((x + w + 1) * s, (y + h * .5 - tilt) * s), ((x + 1) * s, (y + h * .5 + tilt) * s)], fill=255))
        face = c.mask(lambda d, s: d.polygon([((x + 1) * s, (y + h * .5 + tilt) * s), ((x + w + 1) * s, (y + h * .5 - tilt) * s), ((x + w + 1) * s, (y + h - tilt) * s), ((x + 1) * s, (y + h + tilt) * s)], fill=255))
        tone = rng.uniform(.9, 1.15)
        c.put(face, c.plain(tone=tone * .62))
        c.put(topm, c.plain(tone=tone * 1.12))
    dust = sk.value_noise(c.h, c.w, 2 * SS, rng, 2)
    c.rgb *= (.9 + .2 * dust[..., None])
    moss(c, c.a, .2)
    c.finish("rubble")


def urn():
    c = Canvas(30, 44, 17)
    c.shadow(15, 41, 11, 2.6, .5)
    clay = [(150, 104, 70)]
    xs = np.arange(c.w, dtype=np.float32) / SS
    yy = np.arange(c.h, dtype=np.float32)[:, None] / SS
    cx = 15

    def radius(y):
        r = np.where(y < 5, 5.5, 0.0)
        r = np.where((y >= 5) & (y < 9), 4.0, r)
        body = 4 + 8.5 * np.maximum(np.sin(np.clip((y - 8) / 30, 0, 1) * math.pi), 0) ** .8
        r = np.where((y >= 9) & (y < 37), body, r)
        r = np.where((y >= 37) & (y < 41), 5.5, r)
        return r
    r = radius(yy)
    inside = (np.abs(xs[None, :] - cx) <= r) & (yy >= 2) & (yy < 41)
    u = np.clip((xs[None, :] - cx) / np.maximum(r, .1), -1, 1)
    n = np.sqrt(np.clip(1 - u * u, 0, 1))
    lit = np.clip(.5 + .75 * (n * .8 - u * .5), .3, 1.4)
    tex = c.plain(clay, 1.0) * lit[..., None]
    for y0, y1, col in ((17, 19, (196, 160, 92)), (27, 28, (196, 160, 92))):
        band = (yy >= y0) & (yy < y1)
        tex = np.where(band[..., None], np.array(col, np.float32) * lit[..., None], tex)
    c.put(inside.astype(np.float32), tex)
    mouth = c.mask(lambda d, s: d.ellipse((10 * s, 2 * s, 20 * s, 5 * s), fill=255))
    c.put(mouth, np.zeros(3, np.float32) + 30)
    crack = sk.cracks((c.w, c.h), 2, c.rng, (8 * SS, 12 * SS, 22 * SS, 34 * SS), (50, 30, 20, 200), (1, 1), (8, 16))
    c.rgb = sk.blend(c.rgb, crack)
    c.finish("urn")


def bones():
    c = Canvas(48, 26, 19)
    c.shadow(24, 20, 20, 4, .35)
    rng = c.rng
    bone = np.array([222, 212, 188], np.float32)
    for _ in range(9):
        x, y = rng.uniform(4, 38), rng.uniform(9, 20)
        ang, ln = rng.uniform(-.5, .5), rng.uniform(7, 14)
        x2, y2 = x + math.cos(ang) * ln, y + math.sin(ang) * ln
        m = c.mask(lambda d, s: (d.line((x * s, y * s, x2 * s, y2 * s), fill=255, width=int(1.6 * s)),
                                 d.ellipse(((x - 1.4) * s, (y - 1.4) * s, (x + 1.4) * s, (y + 1.4) * s), fill=255),
                                 d.ellipse(((x2 - 1.4) * s, (y2 - 1.4) * s, (x2 + 1.4) * s, (y2 + 1.4) * s), fill=255)))
        c.put(m, bone * rng.uniform(.75, .95))
        hi = c.mask(lambda d, s: d.line((x * s, (y - .5) * s, x2 * s, (y2 - .5) * s), fill=255, width=max(1, s // 2)))
        c.rgb += (hi * m * 25)[..., None]
    skull = c.mask(lambda d, s: (d.ellipse((17 * s, 3 * s, 29 * s, 13 * s), fill=255), d.rectangle((19 * s, 10 * s, 27 * s, 15 * s), fill=255)))
    shade = np.clip(1.15 - np.linspace(0, .45, c.h)[:, None], .6, 1.2)
    c.put(skull, bone * shade[..., None])
    for ex in (20, 24.5):
        eye = c.mask(lambda d, s, ex=ex: d.ellipse((ex * s, 7 * s, (ex + 2.6) * s, 10 * s), fill=255))
        c.put(eye, np.array([36, 30, 28], np.float32))
    nose = c.mask(lambda d, s: d.polygon([(23 * s, 10.5 * s), (22 * s, 12.5 * s), (24 * s, 12.5 * s)], fill=255))
    c.put(nose, np.array([60, 50, 44], np.float32))
    c.finish("bones")


def candles():
    c = Canvas(34, 30, 23)
    c.shadow(17, 27, 15, 2.5, .4)
    wax = np.array([238, 226, 196], np.float32)
    xs = np.arange(c.w, dtype=np.float32) / SS
    glow = np.zeros((c.h, c.w), np.float32)
    yy, xx = np.mgrid[0:c.h, 0:c.w].astype(np.float32) / SS
    for x, h in ((4, 12), (10, 18), (16, 9), (22, 15), (27, 10)):
        top = 26 - h
        body = c.mask(lambda d, s, x=x, top=top: (d.rectangle((x * s, top * s, (x + 4) * s, 27 * s), fill=255),
                                                    d.ellipse(((x - 1) * s, 25.5 * s, (x + 5) * s, 28 * s), fill=255)))
        u = np.clip((xs - x) / 4, 0, 1) * 2 - 1
        lit = np.clip(.95 - .35 * u, .55, 1.1)[None, :]
        c.put(body, wax * lit[..., None])
        drip = c.mask(lambda d, s, x=x, top=top: d.line(((x + 1) * s, top * s, (x + 1) * s, (top + 3) * s), fill=255, width=s))
        c.rgb += (drip * 18)[..., None]
        flame = c.mask(lambda d, s, x=x, top=top: d.ellipse(((x + 1) * s, (top - 4.5) * s, (x + 3) * s, (top - .5) * s), fill=255))
        c.put(flame, np.array([255, 190, 80], np.float32))
        core = c.mask(lambda d, s, x=x, top=top: d.ellipse(((x + 1.6) * s, (top - 3) * s, (x + 2.4) * s, (top - 1) * s), fill=255))
        c.put(core, np.array([255, 244, 200], np.float32))
        glow = np.maximum(glow, np.clip(1 - np.hypot(xx - x - 2, yy - top + 2) / 5, 0, 1) ** 2)
    c.rgb = c.rgb + (glow * c.a)[..., None] * np.array([60, 36, 0], np.float32)
    c.finish("candles")


for make in (sarcophagus, broken_pillar, rubble, urn, bones, candles):
    make()
print("6 peças da cripta em assets/new-world/prop/")
