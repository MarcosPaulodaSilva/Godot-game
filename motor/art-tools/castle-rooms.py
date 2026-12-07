"""Salão e Arquivo no estilo de Grünwald (0.10.97; guia: docs/arte/GUIA-DE-ESTILO.md).

As duas salas vêm de uma geração do SpriteCook com a vila como referência de estilo
(docs/arte/originais/salao-arquivo-spritecook-0.10.97.png), feita sobre uma colagem com
a planta do jogo. A geração deixou as salas mais largas, então este script recorta o chão
(com tapete e manchas de sol), a parede do fundo e o topo dos muros e monta cada sala na
planta exata do jogo (castleWalls em game/data/castle-interiors.js): 600 × 420 unidades em
1200 × 840 px, parede do fundo com 60 unidades de altura, laterais de 20, parede de baixo
com a porta no meio e, no salão, a porta do Arquivo na parede direita. Depois vêm a luz
das janelas, a sombra rente às paredes e a cor puxada para Grünwald (unify-paint.py).

    python3 art-tools/castle-rooms.py
"""
import importlib.util
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps

motor = Path(__file__).resolve().parent.parent
source = motor.parent / "docs" / "arte" / "originais" / "salao-arquivo-spritecook-0.10.97.png"
terrain = motor / "assets" / "new-world" / "terrain"
spec = importlib.util.spec_from_file_location("unify", Path(__file__).with_name("unify-paint.py"))
unify = importlib.util.module_from_spec(spec)
spec.loader.exec_module(unify)

W, H = 1200, 840
TOP, SIDE, BOTTOM = 120, 40, 794        # parede do fundo até y=-150, laterais, parede de baixo
DOOR = (500, 700)                       # porta de baixo, x de -50 a 50
ARCHIVE_DOOR = (638, 742)               # porta do Arquivo na parede direita (y 109 a 161)


def tile(img, w, h):
    out = Image.new("RGB", (w, h))
    tw, th = img.size
    for y in range(0, h, th):
        for x in range(0, w, tw):
            t = img
            if (x // tw) % 2:
                t = ImageOps.mirror(t)
            if (y // th) % 2:
                t = ImageOps.flip(t)
            out.paste(t, (x, y))
    return out


def scaled(img, box, k):
    c = img.crop(box)
    return c.resize((round(c.width * k), round(c.height * k)), Image.LANCZOS)


def room(src, royal):
    """Recortes em pixels da geração (2048 x 1152): salão à esquerda, Arquivo à direita."""
    canvas = Image.new("RGB", (W, H))
    # Chão inteiro da sala com o tapete e as manchas de sol, esticado para a planta do jogo.
    floor_box = (190, 297, 975, 909) if royal else (1099, 300, 1834, 909)
    canvas.paste(src.crop(floor_box).resize((W - 2 * SIDE, BOTTOM - TOP), Image.LANCZOS), (SIDE, TOP))
    # Parede do fundo: janelas em arco (salão) ou friso de pedra (Arquivo).
    wall_box = (190, 160, 975, 300) if royal else (1074, 157, 1850, 300)
    canvas.paste(src.crop(wall_box).resize((W - 2 * SIDE, TOP), Image.LANCZOS), (SIDE, 0))
    # Laterais e parede de baixo: topo dos muros, em ladrilho para não deformar as pedras.
    side = tile(scaled(src, (105, 300, 182, 700), SIDE / 77), SIDE, H)
    canvas.paste(side, (0, 0))
    canvas.paste(ImageOps.mirror(side), (W - SIDE, 0))
    base = tile(scaled(src, (160, 918, 500, 1000), (H - BOTTOM) / 82), W, H - BOTTOM)
    canvas.paste(base.crop((0, 0, DOOR[0], H - BOTTOM)), (0, BOTTOM))
    canvas.paste(base.crop((DOOR[1], 0, W, H - BOTTOM)), (DOOR[1], BOTTOM))
    sill = src.crop((520, 860, 670, 905) if royal else (1430, 860, 1560, 905))
    canvas.paste(sill.resize((DOOR[1] - DOOR[0], H - BOTTOM), Image.LANCZOS), (DOOR[0], BOTTOM))
    if royal:
        # Vão da porta do Arquivo na parede direita: soleira de lajes e batentes.
        threshold = src.crop((800, 600, 870, 700)).resize((SIDE, ARCHIVE_DOOR[1] - ARCHIVE_DOOR[0]), Image.LANCZOS)
        canvas.paste(threshold, (W - SIDE, ARCHIVE_DOOR[0]))
        d = ImageDraw.Draw(canvas)
        for y in (ARCHIVE_DOOR[0] - 6, ARCHIVE_DOOR[1]):
            d.rectangle((W - SIDE - 4, y, W, y + 6), fill=(74, 62, 48))
    return light(canvas, royal)


def light(canvas, royal):
    a = np.asarray(canvas).astype(np.float32)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    shade = np.ones((H, W), np.float32)
    # Sombra rente às paredes: o chão escurece junto ao fundo e às laterais.
    shade *= 1 - .3 * np.exp(-np.clip(yy - TOP, 0, None) / 26) * (yy >= TOP)
    edge = np.minimum(xx - SIDE, W - SIDE - xx)
    shade *= 1 - .3 * np.exp(-np.clip(edge, 0, None) / 22) * (edge >= 0)
    # Luz quente: manchas sob as janelas (salão) ou da lareira do fundo (Arquivo).
    warm = np.zeros((H, W), np.float32)
    centers = [] if royal else [(W / 2, TOP + 60)]
    for cx, cy in centers:
        warm += np.exp(-(((xx - cx) / 120) ** 2 + ((yy - cy) / 150) ** 2))
    warm = np.clip(warm, 0, 1) * (yy > TOP)
    vignette = 1 - .28 * (((xx - W / 2) / (W / 2)) ** 2 + ((yy - H / 2) / (H / 2)) ** 2) / 2
    a *= (shade * vignette)[..., None]
    a += warm[..., None] * np.array([38, 24, 6], np.float32) * (.9 if royal else .7)
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


def main():
    src = Image.open(source).convert("RGB")
    reference = unify.grunwald_reference()
    for zone, royal in (("hall", True), ("archives", False)):
        img = unify.grade(room(src, royal), reference, .4)
        img.save(terrain / f"{zone}.png", optimize=True)
        print(zone, "->", (terrain / f"{zone}.png").relative_to(motor.parent))


if __name__ == "__main__":
    main()
