"""Calçamento novo de Vadronia (0.10.80).

A pintura da capital (docs/arte/novos-mapas/city.png) tinha as ruas como lajes lisas
rachadas e cheias de manchas de musgo. Este script refaz todo o chão por onde se anda,
seguindo a malha de colisão (game/data/colisao-city.json), e mantém casas, muralha,
fonte, canteiros e postes da pintura:
  - avenida do castelo e praça: paralelepípedos em fiadas, com anéis em volta da fonte;
  - ruas laterais e pátios: lajes irregulares;
  - faixas de grama ao lado da avenida e do pátio continuam grama;
  - sombra de cada construção no chão, meio-fio escuro junto às paredes e musgo só nas juntas.
Escreve assets/new-world/terrain/city.png. Rode a partir de motor/:
    python3 art-tools/city-terrain.py
A base é docs/arte/novos-mapas/city-hd.png (SpriteCook, 0.10.92; ver art-tools/city-hd.py);
as máscaras de chão e grama continuam saindo da pintura original city.png.
"""
import json
import math
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

sys.path.insert(0, str(Path(__file__).resolve().parent))
import stone_kit as sk  # noqa: E402

motor = Path(__file__).resolve().parent.parent
painted = motor.parent / "docs" / "arte" / "novos-mapas" / "city.png"
source = motor.parent / "docs" / "arte" / "novos-mapas" / "city-hd.png"
mask_file = motor / "game" / "data" / "colisao-city.json"
target = motor / "assets" / "new-world" / "terrain" / "city.png"

# Coordenadas da pintura (1920 x 1080).
AVENUE = (858, 1066)           # avenida do castelo até o portão
PAVED_ROWS = (205, 878)        # acima: escadaria do castelo; abaixo: arco do portão
FOUNTAIN = (962, 470, 150)     # centro e raio da roda de paralelepípedos da praça
GRASS = [(786, 262, 858, 398), (786, 556, 858, 884), (1066, 262, 1134, 398), (1066, 556, 1134, 884)]


def blurred(mask, radius):
    img = Image.fromarray((mask * 255).astype(np.uint8))
    return np.asarray(img.filter(ImageFilter.GaussianBlur(radius)), np.float32) / 255


def blurred_img(arr, radius):
    """Média local de um mapa float (sem limite de 0..1)."""
    lo, hi = float(arr.min()), float(arr.max())
    scaled = ((arr - lo) / max(hi - lo, 1e-6) * 255).astype(np.uint8)
    out = np.asarray(Image.fromarray(scaled).filter(ImageFilter.BoxBlur(radius)), np.float32)
    return out / 255 * (hi - lo) + lo


def components(mask, min_area):
    """Mantém só as manchas conectadas com pelo menos `min_area` pixels (busca em grade
    reduzida a 1/4, rápida o bastante sem scipy)."""
    small = np.asarray(Image.fromarray((mask * 255).astype(np.uint8)).resize(
        (mask.shape[1] // 4, mask.shape[0] // 4), Image.BOX), np.float32) > 127
    h, w = small.shape
    keep = np.zeros_like(small)
    seen = np.zeros_like(small)
    for y in range(h):
        for x in range(w):
            if not small[y, x] or seen[y, x]:
                continue
            stack, cells = [(y, x)], []
            seen[y, x] = True
            while stack:
                cy, cx = stack.pop()
                cells.append((cy, cx))
                for ny, nx in ((cy + 1, cx), (cy - 1, cx), (cy, cx + 1), (cy, cx - 1)):
                    if 0 <= ny < h and 0 <= nx < w and small[ny, nx] and not seen[ny, nx]:
                        seen[ny, nx] = True
                        stack.append((ny, nx))
            if len(cells) * 16 >= min_area:
                for cy, cx in cells:
                    keep[cy, cx] = True
    up = Image.fromarray((keep * 255).astype(np.uint8)).resize((mask.shape[1], mask.shape[0]), Image.NEAREST)
    return np.asarray(up) > 127


def ring_field(w, h, cx, cy, radius, rng):
    """Roda de paralelepípedos: anéis concêntricos, cada um dividido em pedras do mesmo
    comprimento de arco. Devolve índice, distância à borda e altura como stone_field."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    dx, dy = xx - cx, (yy - cy) * 1.0
    r = np.hypot(dx, dy)
    theta = np.arctan2(dy, dx) + math.pi
    band = 15.0
    ring = np.floor(r / band)
    count = np.maximum(6, np.round(2 * math.pi * (ring + .5) * band / 24))
    shift = (ring * 0.37) % 1
    seg = (theta / (2 * math.pi) * count + shift)
    k = np.floor(seg)
    radial = np.minimum(r - ring * band, (ring + 1) * band - r)
    arc = np.minimum(seg - k, k + 1 - seg) * (2 * math.pi / count) * np.maximum(r, 1)
    dist = np.minimum(radial, arc) - .6
    lab = (ring * 400 + k).astype(np.int64)
    _, lab = np.unique(lab, return_inverse=True)
    lab = lab.reshape(h, w)
    edge = np.clip(dist / 3.2, 0, 1)
    edge = edge * edge * (3 - 2 * edge)
    bumps = sk.value_noise(h, w, 6, rng, 2)
    height = edge * 3 + (bumps - .5) * edge
    return lab, dist, height, r < radius


def main():
    painting = Image.open(source).convert("RGB")
    W, H = painting.size
    base = np.asarray(painting, np.float32)
    # Máscaras (chão velho, grama) saem da pintura original; os pixels, da versão HD.
    orig = np.asarray(Image.open(painted).convert("RGB"), np.float32)
    plan = json.loads(mask_file.read_text())
    walk = np.ones((H, W), bool)
    for x, y, w, h in plan["retangulos"]:
        walk[y:y + h, x:x + w] = False
    rows = np.zeros((H, W), bool)
    rows[PAVED_ROWS[0]:PAVED_ROWS[1]] = True
    ground = walk & rows
    # O quadrado bloqueado da fonte tinha chão velho nos cantos: só a bacia fica.
    fx, fy, _ = FOUNTAIN
    yy0, xx0 = np.mgrid[0:H, 0:W].astype(np.float32)
    basin = ((xx0 - fx) / 61) ** 2 + ((yy0 - (fy + 6)) / 58) ** 2 < 1
    square = (np.abs(xx0 - fx) < 64) & (np.abs(yy0 - (fy + 2)) < 64)
    ground |= square & ~basin & ~walk
    # Chão velho que sobrou dentro dos retângulos bloqueados (cantos em volta de telhados,
    # canteiros e alpendres): bege liso, sem as juntas das paredes, encostado no chão andável.
    mean = blurred_img(orig.mean(2), 3)
    var = blurred_img((orig.mean(2) - mean) ** 2, 3)
    r, g, b = orig[..., 0], orig[..., 1], orig[..., 2]
    beige = (r > 150) & (r - b > 40) & (r - b < 85) & (g > b + 20) & (var < 90)
    near = blurred(walk.astype(np.float32), 30) > .02
    leftover = beige & ~walk & rows & near
    leftover = blurred(leftover.astype(np.float32), 4) > .5
    ground |= leftover & ~basin

    # Grama: verde forte em manchas grandes, e as faixas ao lado da avenida.
    mx, mn = orig.max(2), orig.min(2)
    sat = (mx - mn) / np.maximum(mx, 1)
    green = (sat > .5) & (orig[..., 1] >= orig[..., 2] + 20)
    soft = blurred(green.astype(np.float32), 10)
    strips = np.zeros((H, W), bool)
    for x0, y0, x1, y1 in GRASS:
        strips[y0:y1, x0:x1] = True
    grass = ((soft > .45) & strips) | components((soft > .6) & ground & ~strips, 9000)
    grass &= ground
    paved = ground & ~grass

    rng = np.random.default_rng(1771)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    # Ruas laterais: lajes irregulares.
    lab_f, dist_f, h_f = sk.stone_field(W, H, sk.lay_flagstones(W, H, 21, rng), rng, warp=2.2, corner=3.5, bevel=3)
    alb_f = sk.palette_albedo(lab_f, [(158, 144, 116), (148, 135, 110), (164, 150, 121), (140, 129, 106), (153, 141, 117), (132, 124, 104)], rng, .08)
    # Avenida: paralelepípedos em fiadas.
    lab_s, dist_s, h_s = sk.stone_field(W, H, sk.lay_courses(W, H, rng, row=(14, 16), slab=(20, 30)), rng,
                                        warp=1.2, corner=3, bevel=2.6, warp_cell=16)
    alb_s = sk.palette_albedo(lab_s, [(156, 148, 130), (146, 139, 123), (162, 153, 134), (138, 132, 118), (151, 144, 128)], rng, .07)
    lab_r, dist_r, h_r, in_ring = ring_field(W, H, *FOUNTAIN, rng)
    alb_r = sk.palette_albedo(lab_r, [(160, 151, 132), (150, 143, 126), (166, 157, 137), (144, 137, 121)], rng, .06)
    avenue = (xx >= AVENUE[0]) & (xx < AVENUE[1])
    use_s = avenue[..., None]
    use_r = in_ring[..., None]
    albedo = np.where(use_r, alb_r, np.where(use_s, alb_s, alb_f))
    dist = np.where(in_ring, dist_r, np.where(avenue, dist_s, dist_f))
    height = np.where(in_ring, h_r, np.where(avenue, h_s, h_f * 1.8)) * 1.4
    # Fio de pedra que separa a avenida das ruas e emoldura a roda da praça.
    rim = (np.abs(xx - AVENUE[0]) < 2.5) | (np.abs(xx - AVENUE[1]) < 2.5)
    rim |= np.abs(np.hypot(xx - FOUNTAIN[0], yy - FOUNTAIN[1]) - FOUNTAIN[2]) < 2.5
    dist = np.where(rim, np.minimum(dist, .3), dist)
    stain = sk.value_noise(H, W, 120, rng, 4)
    albedo *= (.88 + .24 * stain)[..., None]
    stone = sk.compose(albedo, dist, height, (52, 46, 38), rng, grain=.07, light=1.6, ao_width=3.5, grout_width=1.7)
    # Musgo e terra só nas juntas, mais perto das casas e das faixas de grama.
    near_wall = blurred((~walk & ~ground).astype(np.float32), 18)
    near_grass = blurred(grass.astype(np.float32), 14)
    patch = sk.value_noise(H, W, 40, rng, 4)
    seam = np.clip(1 - dist / 3, 0, 1)
    moss = np.clip((patch - .45) * 2.5 + near_wall * 1.6 + near_grass * 2.2, 0, 1) * seam * .5
    fine = sk.value_noise(H, W, 3, rng, 2)
    moss_c = np.array([86, 104, 48], np.float32) * (.75 + .5 * fine[..., None])
    stone = stone * (1 - moss[..., None]) + moss_c * moss[..., None]
    stone = sk.blend(stone, sk.cracks((W, H), 60, rng, (0, 0, W, H), (60, 52, 44, 110), (1, 1), (12, 40)))
    # Trilha mais gasta no meio da avenida.
    worn = np.exp(-((xx - 962) / 60) ** 2) * avenue
    stone *= (1 + .05 * worn)[..., None]

    # Mesmo acabamento da pintura (pixel art ampliada): bordas nítidas e menos tons.
    crisp = Image.fromarray(np.clip(stone, 0, 255).astype(np.uint8))
    crisp = crisp.filter(ImageFilter.UnsharpMask(radius=2, percent=80, threshold=2))
    crisp = crisp.quantize(colors=48, method=Image.MEDIANCUT, dither=Image.NONE).convert("RGB")
    stone = np.asarray(crisp, np.float32) * .9

    # Junta: pintura fora do chão, pedra nova onde se pisa, com borda suave.
    keep_grass = blurred(grass.astype(np.float32), 1.5)
    edge = blurred(paved.astype(np.float32), 1.2) * (1 - keep_grass)
    out = base * (1 - edge[..., None]) + stone * edge[..., None]
    # Meio-fio: escurece o calçamento junto a paredes, canteiros e grama.
    solid = ~walk & ~ground
    blocked = (solid | grass).astype(np.float32)
    curb = np.clip(blurred(blocked, 5) * 1.6, 0, 1) * paved
    out *= (1 - .32 * curb)[..., None]
    # Sombra que cada construção, poste e canteiro joga no chão (luz do noroeste).
    caster = solid.astype(np.float32)
    shadow = np.zeros_like(caster)
    shadow[10:, 12:] = caster[:-10, :-12]
    shadow = blurred(shadow, 6) * ground
    out *= (1 - .3 * shadow)[..., None]
    sk.save(out, target)


if __name__ == "__main__":
    main()
