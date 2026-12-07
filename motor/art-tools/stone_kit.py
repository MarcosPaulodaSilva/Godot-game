"""Pedra procedural com volume para os cenários (0.10.80).

Peças comuns aos geradores de chão: ruído, lajes com cantos gastos e relevo, luz vinda do
noroeste (a mesma dos sprites pintados), rejunte afundado, rachaduras e manchas. Tudo é
determinístico: a mesma semente gera os mesmos pixels.
"""
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

LIGHT = np.array([-0.45, -0.62, 0.64])
LIGHT = LIGHT / np.linalg.norm(LIGHT)


def value_noise(h, w, cell, rng, octaves=4, persistence=.5):
    """Ruído suave em [0, 1] com `octaves` camadas, a primeira com células de `cell` px."""
    total = np.zeros((h, w), np.float32)
    amp, norm = 1.0, 0.0
    for _ in range(octaves):
        gh, gw = int(h / cell) + 3, int(w / cell) + 3
        grid = rng.random((gh, gw)).astype(np.float32)
        img = Image.fromarray((grid * 255).astype(np.uint8)).resize(
            (int(gw * cell), int(gh * cell)), Image.BICUBIC)
        arr = np.asarray(img, np.float32)[:h, :w] / 255
        total += arr * amp
        norm += amp
        amp *= persistence
        cell = max(1.0, cell / 2)
    return total / norm


def lay_courses(w, h, rng, row=(30, 44), slab=(40, 76), stagger=True, top=0.0):
    """Fileiras de lajes de comprimento irregular. Devolve uma lista de retângulos
    (x0, y0, x1, y1) que cobrem w x h."""
    rects = []
    y = top
    while y < h:
        rh = rng.uniform(*row)
        x = -rng.uniform(0, slab[1]) if stagger else 0.0
        while x < w:
            sw = rng.uniform(*slab)
            rects.append((x, y, x + sw, y + rh))
            x += sw
        y += rh
    return rects


def stone_field(w, h, rects, rng, warp=3.0, corner=5.0, bevel=5.0, warp_cell=40, noise=None, repeat=None):
    """Mapa de lajes: índice da laje em cada pixel, distância até a borda (positiva dentro)
    e altura com relevo. As bordas são deformadas por ruído para não parecerem régua."""
    label = np.full((h, w), -1, np.int32)
    r = np.array(rects, np.float32)
    for i, (x0, y0, x1, y1) in enumerate(rects):
        a, b = max(0, int(math.floor(y0))), min(h, int(math.ceil(y1)))
        c, d = max(0, int(math.floor(x0))), min(w, int(math.ceil(x1)))
        if a < b and c < d:
            label[a:b, c:d] = i
    noise = noise or value_noise
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    nx = (noise(h, w, warp_cell, rng, 3) - .5) * 2 * warp
    ny = (noise(h, w, warp_cell, rng, 3) - .5) * 2 * warp
    wx = np.clip(xx + nx, 0, w - 1)
    wy = np.clip(yy + ny, 0, h - 1)
    lab = label[wy.astype(np.int32), wx.astype(np.int32)]
    lab = np.where(lab < 0, 0, lab)
    x0, y0, x1, y1 = r[lab, 0], r[lab, 1], r[lab, 2], r[lab, 3]
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    hx, hy = (x1 - x0) / 2, (y1 - y0) / 2
    rad = np.minimum(corner, np.minimum(hx, hy) * .5)
    qx = np.abs(wx - cx) - (hx - rad)
    qy = np.abs(wy - cy) - (hy - rad)
    outside = np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0)
    dist = rad - outside
    # Lascas: a borda come um pouco da laje em pontos soltos.
    chip = noise(h, w, 4, rng, 2)
    dist = dist - np.clip(chip - .62, 0, 1) * 6 * (dist < 5)
    n = len(rects)
    if repeat:
        # Cópias da mesma laje (ladrilhos sem emenda) recebem o mesmo relevo.
        n = repeat
        lab = lab % repeat
    tilt_x = rng.normal(0, .5, n).astype(np.float32)
    tilt_y = rng.normal(0, .5, n).astype(np.float32)
    lift = rng.uniform(.75, 1.15, n).astype(np.float32)
    edge = np.clip(dist / bevel, 0, 1)
    edge = edge * edge * (3 - 2 * edge)
    bumps = noise(h, w, 10, rng, 3)
    height = edge * lift[lab] * 3.2
    height += (tilt_x[lab] * (wx - cx) / np.maximum(hx, 1) + tilt_y[lab] * (wy - cy) / np.maximum(hy, 1)) * .55 * edge
    height += (bumps - .5) * 1.1 * edge
    return lab, dist, height


def shade(height, strength=1.0):
    """Luz difusa de um mapa de alturas: 1 = plano, >1 voltado para a luz."""
    gy, gx = np.gradient(height)
    nz = np.ones_like(height)
    nx, ny = -gx * strength, -gy * strength
    norm = np.sqrt(nx * nx + ny * ny + nz * nz)
    d = (nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]) / norm
    return d / LIGHT[2]


def palette_albedo(lab, palette, rng, jitter=.07):
    """Cor de cada laje: um tom da paleta com variação própria de brilho e matiz."""
    n = int(lab.max()) + 1
    pal = np.array(palette, np.float32)
    pick = pal[rng.integers(0, len(pal), n)]
    pick *= rng.uniform(1 - jitter, 1 + jitter, (n, 1)).astype(np.float32)
    pick += rng.normal(0, 3, (n, 3)).astype(np.float32)
    return pick[lab]


def compose(albedo, dist, height, grout, rng, grain=.06, light=1.0, ao_width=3.0, grout_width=1.1, noise=None):
    """Junta cor, relevo e rejunte numa imagem RGB float."""
    h, w = dist.shape
    lit = shade(height, light)
    lit = np.clip(.66 + .34 * lit, .38, 1.3)
    img = albedo * lit[..., None]
    fine = (noise or value_noise)(h, w, 2, rng, 2)
    img *= (1 - grain + 2 * grain * fine)[..., None]
    ao = np.clip(dist / ao_width, 0, 1)
    img *= (.72 + .28 * ao)[..., None]
    gm = np.clip(1 - dist / grout_width, 0, 1)[..., None]
    g = np.array(grout, np.float32) * (.8 + .4 * fine[..., None])
    return img * (1 - gm) + g * gm


def cracks(size, count, rng, area, color, width=(1, 2), length=(20, 70), branch=.15):
    """Camada RGBA de rachaduras finas que andam e se ramificam."""
    layer = Image.new("RGBA", size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(layer)
    x0, y0, x1, y1 = area

    def walk(x, y, ang, steps, wd):
        pts = [(x, y)]
        for _ in range(int(steps)):
            ang += rng.uniform(-.55, .55)
            x += math.cos(ang) * 4
            y += math.sin(ang) * 4
            pts.append((x, y))
            if rng.random() < branch / 4 and steps > 6:
                walk(x, y, ang + rng.choice([-1, 1]) * rng.uniform(.6, 1.2), steps * .4, max(1, wd - 1))
        draw.line(pts, fill=color, width=int(wd))
    for _ in range(count):
        walk(rng.uniform(x0, x1), rng.uniform(y0, y1), rng.uniform(0, 2 * math.pi),
             rng.uniform(*length) / 4, rng.integers(width[0], width[1] + 1))
    return layer


def blend(img, layer, blur=0):
    """Aplica uma camada RGBA (PIL) sobre a imagem float."""
    if blur:
        layer = layer.filter(ImageFilter.GaussianBlur(blur))
    arr = np.asarray(layer, np.float32)
    a = arr[..., 3:4] / 255
    return img * (1 - a) + arr[..., :3] * a


def save(img, path, alpha=None):
    rgb = np.clip(img, 0, 255).astype(np.uint8)
    if alpha is not None:
        rgba = np.dstack([rgb, np.clip(alpha, 0, 255).astype(np.uint8)])
        Image.fromarray(rgba, "RGBA").save(path, optimize=True)
    else:
        Image.fromarray(rgb, "RGB").save(path, optimize=True)


def lay_flagstones(w, h, cell, rng, sizes=((2, 2), (2, 1), (1, 2), (1, 1), (3, 2), (2, 3)),
                   weights=(5, 4, 4, 2, 2, 2), jitter=.22):
    """Lajes de piso em mosaico irregular: uma malha de células de `cell` px agrupadas em
    blocos 1x1 a 3x2, sem fileiras corridas (fileiras corridas parecem parede de frente).
    As linhas da malha são deslocadas um pouco para nenhuma junta ficar na régua."""
    cols, rows = int(math.ceil(w / cell)) + 1, int(math.ceil(h / cell)) + 1
    xs = np.arange(cols + 1, dtype=np.float32) * cell + rng.uniform(-jitter, jitter, cols + 1) * cell - cell * .5
    ys = np.arange(rows + 1, dtype=np.float32) * cell + rng.uniform(-jitter, jitter, rows + 1) * cell - cell * .5
    used = np.zeros((rows, cols), bool)
    p = np.array(weights, np.float64)
    p /= p.sum()
    rects = []
    for r in range(rows):
        for c in range(cols):
            if used[r, c]:
                continue
            order = rng.choice(len(sizes), len(sizes), replace=False, p=p)
            for k in order:
                sw, sh = sizes[k]
                if r + sh <= rows and c + sw <= cols and not used[r:r + sh, c:c + sw].any():
                    break
            else:
                sw, sh = 1, 1
            used[r:r + sh, c:c + sw] = True
            rects.append((xs[c], ys[r], xs[c + sw], ys[r + sh]))
    return rects


def periodic_noise(period):
    """Ruído que repete a cada `period` px nos dois eixos, para texturas sem emenda.
    Serve no lugar de value_noise (mesma assinatura)."""
    def noise(h, w, cell, rng, octaves=4, persistence=.5):
        total = np.zeros((period, period), np.float32)
        amp, norm = 1.0, 0.0
        for _ in range(octaves):
            n = max(1, round(period / cell))
            grid = np.tile(rng.random((n, n)).astype(np.float32), (3, 3))
            step = period / n
            img = Image.fromarray((grid * 255).astype(np.uint8)).resize(
                (period * 3, period * 3), Image.BICUBIC)
            arr = np.asarray(img, np.float32)[period:2 * period, period:2 * period] / 255
            total += arr * amp
            norm += amp
            amp *= persistence
            cell = max(1.0, cell / 2)
        total /= norm
        reps = (int(math.ceil(h / period)), int(math.ceil(w / period)))
        return np.tile(total, reps)[:h, :w]
    return noise


def torus_flagstones(period, cell, rng, sizes=((2, 2), (2, 1), (1, 2), (1, 1)), weights=(5, 4, 4, 2), jitter=.2):
    """Como lay_flagstones, mas numa malha que fecha nas bordas: devolve os retângulos de
    um ladrilho de `period` px repetidos nas 3 x 3 posições vizinhas (canvas 3 x period,
    com o ladrilho no meio)."""
    n = period // cell
    xs = np.arange(n, dtype=np.float32) * cell + rng.uniform(-jitter, jitter, n) * cell
    ys = np.arange(n, dtype=np.float32) * cell + rng.uniform(-jitter, jitter, n) * cell
    line = lambda arr, i: arr[i % n] + (i // n) * period
    used = np.zeros((n, n), bool)
    p = np.array(weights, np.float64)
    p /= p.sum()
    base = []
    for r in range(n):
        for c in range(n):
            if used[r, c]:
                continue
            for k in rng.choice(len(sizes), len(sizes), replace=False, p=p):
                sw, sh = sizes[k]
                cells = [((r + j) % n, (c + i) % n) for j in range(sh) for i in range(sw)]
                if not any(used[a, b] for a, b in cells):
                    break
            else:
                sw, sh, cells = 1, 1, [(r, c)]
            for a, b in cells:
                used[a, b] = True
            base.append((line(xs, c), line(ys, r), line(xs, c + sw), line(ys, r + sh)))
    rects = []
    for oy in (0, period, 2 * period):
        for ox in (0, period, 2 * period):
            rects += [(x0 + ox, y0 + oy, x1 + ox, y1 + oy) for x0, y0, x1, y1 in base]
    return rects


def torus_courses(period, rows, rng, slab=(20, 30)):
    """Fiadas que fecham nas bordas: `rows` fiadas por ladrilho, cada uma com pedras que
    somam exatamente `period` px. Mesmo formato de saída que torus_flagstones."""
    h = period / rows
    base = []
    for r in range(rows):
        widths = []
        while sum(widths) < period - slab[1]:
            widths.append(rng.uniform(*slab))
        widths.append(period - sum(widths))
        x = rng.uniform(0, period)
        for wd in widths:
            base.append((x, r * h, x + wd, (r + 1) * h))
            x += wd
    rects = []
    for oy in (0, period, 2 * period):
        for ox in (-period, 0, period, 2 * period, 3 * period):
            rects += [(x0 + ox, y0 + oy, x1 + ox, y1 + oy) for x0, y0, x1, y1 in base]
    return rects
