"""Peças de campo para o editor de cenários (0.10.90): lenha, feno, fogueira, placa e arbusto.
Pintadas 4x maiores com luz do noroeste, textura de ruído e contorno escuro, no estilo das
peças pintadas (bancos, caixotes, barris), e reduzidas com filtro. Determinístico.
Rode a partir de motor/:  python3 art-tools/outdoor-props.py
"""
import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

out = Path(__file__).resolve().parent.parent / "assets" / "new-world" / "prop"
S = 4
OUTLINE = np.array((34, 24, 16), np.float32)


class Paint:
    def __init__(self, w, h, seed):
        self.w, self.h = w * S, h * S
        self.rgb = np.zeros((self.h, self.w, 3), np.float32)
        self.a = np.zeros((self.h, self.w), np.float32)
        self.rng = np.random.default_rng(seed)
        yy, xx = np.mgrid[0:self.h, 0:self.w]
        self.x, self.y = xx / S, yy / S

    def noise(self, cell, octaves=3):
        total = np.zeros((self.h, self.w), np.float32)
        amp, size, norm = 1.0, cell, 0.0
        for _ in range(octaves):
            gh, gw = int(self.h / (size * S)) + 2, int(self.w / (size * S)) + 2
            g = Image.fromarray((self.rng.random((gh, gw)) * 255).astype(np.uint8))
            g = np.asarray(g.resize((self.w, self.h), Image.BICUBIC), np.float32) / 255
            total += g * amp
            norm += amp
            amp *= .5
            size = max(1, size / 2)
        return total / norm

    def mask(self, fn):
        m = Image.new("L", (self.w, self.h), 0)
        fn(ImageDraw.Draw(m))
        return np.asarray(m.filter(ImageFilter.GaussianBlur(.6)), np.float32) / 255

    def put(self, m, color):
        m3 = m[..., None]
        self.rgb = self.rgb * (1 - m3) + color * m3
        self.a = np.maximum(self.a, m)

    def save(self, name, width_px):
        # Contorno: a silhueta engordada fica escura por trás de tudo.
        alpha = Image.fromarray((self.a * 255).astype(np.uint8))
        ring = np.asarray(alpha.filter(ImageFilter.MaxFilter(2 * S + 1)), np.float32) / 255
        rgb = self.rgb * self.a[..., None] + OUTLINE * (1 - self.a[..., None])
        a = np.maximum(self.a, ring)
        img = Image.fromarray(np.dstack([np.clip(rgb, 0, 255), a * 255]).astype(np.uint8), "RGBA")
        box = img.getbbox()
        img = img.crop(box)
        h = round(img.height * width_px / img.width)
        img.resize((width_px, h), Image.LANCZOS).save(out / f"{name}.png")
        print(name, width_px, h)


def shade(base, light, k):
    """Mistura cor base com luz (k em -1..1: negativo escurece)."""
    base = np.array(base, np.float32)
    k = np.clip(k, -1, 1)[..., None]
    lit = base + (np.array(light, np.float32) - base) * np.maximum(k, 0)
    return lit * (1 + np.minimum(k, 0) * .55)


def disc(p, cx, cy, rx, ry):
    return p.mask(lambda d: d.ellipse([(cx - rx) * S, (cy - ry) * S, (cx + rx) * S, (cy + ry) * S], fill=255))


def logpile():
    p = Paint(64, 46, 11)
    r = 7.2
    rows = [(4, 38), (3, 26.5), (2, 15)]
    for count, cy in rows:
        for i in range(count):
            cx = 32 + (i - (count - 1) / 2) * r * 2.02
            face = disc(p, cx, cy, r, r)
            d = np.hypot(p.x - cx, p.y - cy) / r
            rings = .5 + .5 * np.sin(d * 9 + p.noise(2) * 2)
            wood = shade((196, 150, 98), (232, 196, 140), .3 - d * .6 + rings * .25)
            bark = shade((84, 56, 34), (128, 90, 58), -.2 + (p.noise(1) - .5))
            col = np.where((d > .8)[..., None], bark, wood)
            p.put(face, col)
            p.put(disc(p, cx - .3, cy - .3, 1.1, 1.1), np.array((120, 84, 52), np.float32))
    p.save("logpile", 216)


def haystack():
    p = Paint(64, 48, 12)
    cx, base = 32, 44
    dome = p.mask(lambda d: (d.ellipse([6 * S, 8 * S, 58 * S, 60 * S], fill=255),
                             d.rectangle([0, base * S, p.w, p.h], fill=0)))
    # Fios de palha: ruído esticado na vertical.
    streak = np.asarray(Image.fromarray((p.rng.random((8, 160)) * 255).astype(np.uint8))
                        .resize((p.w, p.h), Image.BICUBIC), np.float32) / 255
    k = (cx - 8 - p.x) / 30 * .6 + (base - 6 - p.y) / 36 * .6 - .2 + (streak - .5) * .9 + (p.noise(3) - .5) * .5
    p.put(dome, shade((178, 140, 62), (236, 208, 128), k))
    # Sombra na base e palha solta saindo da borda de baixo.
    p.rgb *= (1 - np.clip((p.y - (base - 8)) / 8, 0, 1) * .35)[..., None]
    for i in range(18):
        x0 = 10 + p.rng.random() * 44
        y0 = base - .5 - p.rng.random() * 2
        dx = (x0 - cx) / 26 * 4 + (p.rng.random() - .5) * 3
        straw = p.mask(lambda d: d.line([x0 * S, y0 * S, (x0 + dx) * S, (y0 + .8 + p.rng.random() * 1.2) * S],
                                        fill=255, width=int(.7 * S)))
        p.put(straw, np.array((222, 190, 104), np.float32))
    p.save("haystack", 220)


def campfire():
    p = Paint(56, 44, 13)
    cx, cy = 28, 32
    # Cinzas e brasas no chão.
    ash = disc(p, cx, cy, 15, 6.5)
    glow = np.clip(1 - np.hypot((p.x - cx) / 12, (p.y - cy) / 5), 0, 1)
    p.put(ash, shade((58, 50, 46), (240, 120, 44), glow * 1.4 - .2 + (p.noise(1) - .5) * .4))
    # Toras cruzadas.
    for a in (-.45, .45, 0):
        dx, dy = math.cos(a) * 12, math.sin(a) * 3.5 - 1
        log = p.mask(lambda d: d.line([(cx - dx) * S, (cy + dy + 1) * S, (cx + dx) * S, (cy - dy - 1) * S],
                                      fill=255, width=int(4.2 * S)))
        k = (cy - p.y) / 3 * .5 + (p.noise(1) - .5) * .6
        p.put(log, shade((86, 56, 34), (148, 102, 64), k))
        p.put(log * glow ** 2, np.array((226, 110, 40), np.float32))
    # Chama: três línguas de fogo, do vermelho ao amarelo no miolo.
    def flame(x, h, w):
        return p.mask(lambda d: d.polygon([((x - w) * S, (cy - 1) * S), ((x - w * .4) * S, (cy - h * .55) * S),
                                           (x * S, (cy - h) * S), ((x + w * .5) * S, (cy - h * .5) * S),
                                           ((x + w) * S, (cy - 1) * S)], fill=255))
    for x, h, w, col in ((cx - 4, 15, 5, (214, 70, 30)), (cx + 4, 17, 5, (214, 70, 30)), (cx, 24, 7, (232, 104, 36)),
                         (cx, 18, 4.5, (246, 168, 58)), (cx, 11, 2.6, (255, 232, 150))):
        p.put(flame(x, h, w), np.array(col, np.float32))
    # Anel de pedras na frente e atrás.
    for i in range(9):
        t = i / 9 * math.tau
        sx, sy = cx + math.cos(t) * 16.5, cy + math.sin(t) * 7.2
        if math.sin(t) < -.2 and abs(math.cos(t)) < .5:
            continue
        rx = 3.6 + p.rng.random() * 1.2
        st = disc(p, sx, sy, rx, rx * .72)
        k = ((sx - p.x) + (sy - p.y)) / rx * .45 + (p.noise(1) - .5) * .5
        p.put(st, shade((112, 106, 98), (178, 172, 160), k))
    p.save("campfire", 168)


def signpost():
    p = Paint(40, 64, 14)
    post = p.mask(lambda d: d.rectangle([18 * S, 10 * S, 22.5 * S, 62 * S], fill=255))
    k = (20 - p.x) / 2.5 * .5 + (p.noise(1.2) - .5) * .7
    p.put(post, shade((104, 70, 42), (160, 116, 72), k))

    def board(y, right):
        pts = [(9, y), (31, y), (36, y + 4), (31, y + 8), (9, y + 8)] if right else \
              [(31, y), (9, y), (4, y + 4), (9, y + 8), (31, y + 8)]
        return p.mask(lambda d: d.polygon([(a * S, b * S) for a, b in pts], fill=255))
    grain = np.asarray(Image.fromarray((p.rng.random((40, 6)) * 255).astype(np.uint8))
                       .resize((p.w, p.h), Image.BICUBIC), np.float32) / 255
    for y, right in ((14, True), (25, False)):
        b = board(y, right)
        k = (y + 4 - p.y) / 4 * .45 + (grain - .5) * .6
        p.put(b, shade((156, 112, 68), (212, 170, 112), k))
        for nx in (12, 28):
            p.put(disc(p, nx, y + 4, .8, .8), np.array((70, 66, 62), np.float32))
        # Letras riscadas: traços curtos escuros.
        for j in range(5):
            lx = 14 + j * 2.6
            mark = p.mask(lambda d: d.line([lx * S, (y + 2.6) * S, (lx + 1.2) * S, (y + 5.4) * S], fill=255, width=int(.6 * S)))
            p.put(mark * b, np.array((92, 62, 36), np.float32))
    p.save("signpost", 120)


def bush():
    p = Paint(60, 44, 15)
    blobs = [(18, 28, 12), (32, 22, 14), (45, 28, 12), (26, 33, 11), (39, 33, 11)]
    for bx, by, r in blobs:
        m = disc(p, bx, by, r, r * .86)
        n = p.noise(1.2, 4)
        k = ((bx - 4 - p.x) + (by - 5 - p.y)) / r * .45 + (n - .5) * 1.1
        p.put(m, shade((52, 92, 44), (138, 184, 86), k))
    # Folhas claras soltas e umas flores.
    for i in range(26):
        x, y = 8 + p.rng.random() * 44, 12 + p.rng.random() * 26
        if p.a[int(y * S), int(x * S)] < .9:
            continue
        p.put(disc(p, x, y, 1.1, .7), np.array((150, 196, 98), np.float32))
    for i in range(7):
        x, y = 12 + p.rng.random() * 36, 16 + p.rng.random() * 20
        if p.a[int(y * S), int(x * S)] < .9:
            continue
        p.put(disc(p, x, y, 1.2, 1.2), np.array((238, 226, 214), np.float32))
        p.put(disc(p, x, y, .45, .45), np.array((232, 190, 70), np.float32))
    p.save("bush", 200)


if __name__ == "__main__":
    logpile()
    haystack()
    campfire()
    signpost()
    bush()
