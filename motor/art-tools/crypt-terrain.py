"""Chão e muralhas da Cripta do Marco Partido (0.10.80; câmaras separadas desde a 0.10.96).

Escreve:
  assets/new-world/terrain/crypt-<n>.png   chão de cada câmara + muralhas do contorno, com
                                           a escada aberta no meio da muralha sul
  assets/new-world/terrain/crypt-wall.png  texturas de topo e face das muralhas que o jogo
                                           monta em tempo real (blocos que mudam com a
                                           planta da expedição)
Rode a partir de motor/:  python3 art-tools/crypt-terrain.py
Escala: 2 pixels por unidade do mundo. Tamanhos e estilos batem com cryptChambers em
game/data/crypt-chambers.js e as muralhas com cryptPerimeter em game/regions.js. As portas
do norte mudam de lugar com a planta: o jogo desenha a grade por cima da muralha pintada.
"""
import math
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

sys.path.insert(0, str(Path(__file__).resolve().parent))
import stone_kit as sk  # noqa: E402

# Estilo de Grünwald (0.10.98; docs/arte/GUIA-DE-ESTILO.md): o chão das câmaras e a face
# da muralha norte vêm de uma geração do SpriteCook com a vila e o salão como referência
# de estilo. O chão é ladrilhado em espelho e recebe por cima o tom, o musgo, as poças e
# as runas de cada estilo; a face norte, com arcos e tochas, é repetida na largura.
MATERIAL = Path(__file__).resolve().parents[2] / "docs" / "arte" / "originais" / "cripta-spritecook-0.10.98.png"
MAT_SCALE = .86          # 2,33 px por unidade na geração -> 2 px no jogo
TINT = {"earth": (1.04, 1.0, .93), "water": (.9, .97, 1.02), "rune": (.96, .9, 1.06)}
GROUT = (40, 31, 25)     # juntas marrom-escuras, nunca pretas
_material = {}


def material(name):
    if name not in _material:
        src = Image.open(MATERIAL).convert("RGB")
        box = {"floor": (150, 440, 1900, 975), "north": (70, 0, 1980, 230)}[name]
        c = src.crop(box)
        if name == "floor":
            c = c.resize((round(c.width * MAT_SCALE), round(c.height * MAT_SCALE)), Image.LANCZOS)
        _material[name] = c
    return _material[name]


def mirrored(img, w, h, ox=0, oy=0):
    tw, th = img.size
    out = Image.new("RGB", (w, h))
    for y in range(-oy, h, th):
        for x in range(-ox, w, tw):
            t = img
            if ((x + ox) // tw) % 2:
                t = t.transpose(Image.FLIP_LEFT_RIGHT)
            if ((y + oy) // th) % 2:
                t = t.transpose(Image.FLIP_TOP_BOTTOM)
            out.paste(t, (x, y))
    return np.asarray(out).astype(np.float32)

S = 2
W = 700 * S  # largura do atlas das muralhas
out = Path(__file__).resolve().parent.parent / "assets" / "new-world" / "terrain"

# As cinco câmaras (tamanho em unidades e estilo), na ordem de cryptChambers.
ROOMS = [
    dict(size=(760, 460), style=0, seed=11, entry=True),
    dict(size=(880, 540), style=0, seed=13),
    dict(size=(680, 420), style=1, seed=29),
    dict(size=(900, 540), style=1, seed=23),
    dict(size=(840, 600), style=2, seed=37),
]

# Estilos: entrada com terra e musgo, galeria úmida e a nave do Guardião com luz violeta
# nas frestas.
chambers = [
    dict(kind="earth", top=482, h=198, seed=11,
         stone=[(96, 88, 80), (92, 84, 78), (100, 91, 82), (88, 81, 76), (95, 87, 79)],
         grout=(34, 29, 27), wall=[(112, 100, 84), (102, 91, 76), (122, 108, 90)]),
    dict(kind="water", top=248, h=234, seed=23,
         stone=[(76, 86, 92), (72, 82, 88), (80, 90, 95), (70, 79, 86), (78, 87, 90)],
         grout=(24, 29, 33), wall=[(100, 96, 88), (92, 88, 80), (110, 104, 94)]),
    dict(kind="rune", top=0, h=248, seed=37,
         stone=[(82, 76, 92), (78, 72, 88), (86, 79, 96), (76, 70, 86), (84, 78, 92)],
         grout=(26, 22, 32), wall=[(102, 92, 98), (94, 84, 90), (112, 100, 106)]),
]

NORTH_WALL, NORTH_CAP, SIDE_WALL, SOUTH_WALL = 43, 14, 20, 28
STAIR = 48  # meia largura da escada ao sul (unidades)


def floor(ch, W, h):
    rng = np.random.default_rng(ch["seed"])
    big = ch["kind"] == "rune"
    mat = material("floor")
    img = mirrored(mat, W, h, int(rng.integers(0, mat.width)), int(rng.integers(0, mat.height)))
    img *= np.array(TINT[ch["kind"]], np.float32)
    # Juntas para o musgo: onde a pedra pintada fica mais escura que a vizinhança.
    lum = img.mean(axis=2)
    local = np.asarray(Image.fromarray(np.clip(lum, 0, 255).astype(np.uint8)).filter(ImageFilter.BoxBlur(6)), np.float32)
    dist = np.clip((lum - local * .82) / 3, 0, 12)
    # Manchas grandes de umidade e sujeira deixam o chão menos uniforme.
    stain = sk.value_noise(h, W, 90, rng, 4)
    img *= (.88 + .24 * stain)[..., None]
    yy, xx = np.mgrid[0:h, 0:W].astype(np.float32)
    cx = W / 2
    if big:
        # Corredor da porta da nave até a saída do Guardião: lajes mais lisas e claras,
        # com um fio de pedra clara na borda.
        lane = np.abs(xx - cx) < 58 * S
        img = np.where(lane[..., None], img * 1.1 + 6, img)
        rim = (np.abs(np.abs(xx - cx) - 58 * S) < 2)
        img = np.where(rim[..., None], img * .55 + 50, img)
    # Trilha gasta no meio: mais clara e lisa onde todos pisam.
    path = np.exp(-((xx - cx) / (95 * S)) ** 2)
    img *= (1 + .08 * path)[..., None]
    size = (W, h)
    if ch["kind"] == "earth":
        dirt = sk.value_noise(h, W, 50, rng, 4)
        drift = np.clip((yy - (h - 110 * S)) / (110 * S), 0, 1) ** 1.4
        drift = np.clip(drift * 1.3 + (dirt - .55) * 1.4 * drift, 0, 1)
        drift = np.where(np.abs(xx - cx) < 60 * S, drift * 1.25, drift * .85)
        earth = np.array([92, 76, 54], np.float32) * (.8 + .4 * dirt[..., None])
        img = img * (1 - drift[..., None] * .85) + earth * drift[..., None] * .85
        mossy(img, dist, rng, h, amount=.75)
    elif ch["kind"] == "water":
        mossy(img, dist, rng, h, amount=.6, color=(56, 80, 66))
        puddles(img, rng, h)
    else:
        mossy(img, dist, rng, h, amount=.12, color=(70, 66, 84))
    img = sk.blend(img, sk.cracks(size, 18, rng, (0, 0, W, h), (44, 32, 24, 120), (1, 2), (30, 110)))
    if ch["kind"] == "rune":
        glow = sk.cracks(size, 9, rng, (60 * S, 40 * S, W - 60 * S, h - 30 * S), (176, 120, 255, 255), (2, 3), (50, 120), .3)
        halo = glow.copy()
        halo.putalpha(halo.getchannel("A").point(lambda v: v * .7))
        img = sk.blend(img, halo, blur=6)
        core = Image.new("RGBA", glow.size, (172, 128, 230, 0))
        core.putalpha(glow.getchannel("A").point(lambda v: v * .45))
        img = sk.blend(img, core)
    pebbles(img, rng, h)
    # Sombra junto às paredes de cada câmara: norte (a face projeta sombra) e laterais.
    north = np.clip(1 - yy / (46 * S), 0, 1) ** 1.6
    sides = np.clip(1 - np.minimum(xx, W - 1 - xx) / (64 * S), 0, 1) ** 1.8
    dark = 1 - .55 * north - .4 * sides
    south = np.clip((yy - (h - 30 * S)) / (30 * S), 0, 1)
    dark -= .18 * south
    img *= np.clip(dark, .25, 1)[..., None]
    return img


def mossy(img, dist, rng, h, amount, color=(66, 88, 52)):
    """Musgo nas juntas e em tufos, mais denso perto das paredes laterais."""
    w = img.shape[1]
    patch = sk.value_noise(h, w, 46, rng, 4)
    xx = np.arange(w, dtype=np.float32)[None, :]
    edge = np.clip(1 - np.minimum(xx, w - 1 - xx) / (150 * S), 0, 1)
    where = np.clip((patch - .5) * 4 + edge * 1.6 - (1 - amount) * 1.4, 0, 1)
    seam = np.clip(1 - dist / 6, 0, 1)
    m = np.clip(where * (seam * 1.0 + .3), 0, .92)
    fine = sk.value_noise(h, w, 3, rng, 2)
    c = np.array(color, np.float32) * (.75 + .5 * fine[..., None])
    img[:] = img * (1 - m[..., None]) + c * m[..., None]


def puddles(img, rng, h):
    """Poças rasas de contorno irregular: escuras por dentro, com reflexo frio na borda
    de cima e uma linha úmida em volta."""
    w = img.shape[1]
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    shape = sk.value_noise(h, w, 22, rng, 3)
    field = np.zeros((h, w), np.float32)
    for _ in range(8):
        x, y = rng.uniform(70 * S, w - 70 * S), rng.uniform(40 * S, h - 40 * S)
        rx = rng.uniform(16, 36) * S
        field = np.maximum(field, np.exp(-(((xx - x) / rx) ** 2 + ((yy - y) / (rx * .5)) ** 2)))
    v = field * (.55 + .9 * shape)
    m = np.clip((v - .55) * 6, 0, 1)
    wet = np.clip((v - .35) * 3, 0, 1)
    img[:] *= (1 - .22 * wet)[..., None]
    water = np.array([30, 46, 58], np.float32)
    img[:] = img * (1 - m[..., None] * .5) + water * m[..., None] * .5
    # A borda norte da poça fica na sombra; a sul pega o brilho das tochas.
    edge_n = np.clip(m - np.roll(m, 4, axis=0), 0, 1)
    edge_s = np.clip(m - np.roll(m, -4, axis=0), 0, 1)
    img[:] *= (1 - .35 * edge_n)[..., None]
    img[:] += edge_s[..., None] * np.array([70, 104, 120], np.float32) * .5
    streak = m * np.clip(sk.value_noise(h, w, 6, rng, 2) - .6, 0, 1) * 2
    img[:] += streak[..., None] * np.array([60, 90, 110], np.float32) * .5


def pebbles(img, rng, h):
    w = img.shape[1]
    layer = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for _ in range(int(w * h / 9000)):
        x, y = rng.uniform(0, w), rng.uniform(0, h)
        r = rng.uniform(1, 2.6)
        v = int(rng.uniform(110, 160))
        d.ellipse((x - r, y - r * .7, x + r, y + r * .7), fill=(v, v - 6, v - 10, 200))
        d.point((x - r * .3, y - r * .3), fill=(220, 214, 206, 140))
        d.line((x - r, y + r * .8, x + r, y + r * .8), fill=(10, 8, 10, 90))
    img[:] = sk.blend(img, layer)


def wall_face(w, h, palette, rng, courses=(15, 18)):
    """Face de muralha vista de frente: fiadas de pedra aparelhada, escurecendo até o chão."""
    rects = sk.lay_courses(w, h, rng, row=courses, slab=(34, 66))
    lab, dist, height = sk.stone_field(w, h, rects, rng, warp=1.4, corner=3, bevel=3.5, warp_cell=24)
    albedo = sk.palette_albedo(lab, palette, rng, .09)
    img = sk.compose(albedo, dist, height * 1.2, GROUT, rng, grain=.08, ao_width=2.5)
    img = sk.blend(img, sk.cracks((w, h), int(w / 70), rng, (0, 0, w, h), (40, 30, 22, 110), (1, 1), (10, 30)))
    return img


def wall_cap(w, h, palette, rng):
    """Topo da muralha visto de cima: lajes grossas, mais claras, com musgo nas juntas."""
    rects = sk.lay_courses(w, h, rng, row=(14, 22), slab=(22, 46))
    lab, dist, height = sk.stone_field(w, h, rects, rng, warp=1.6, corner=3, bevel=3, warp_cell=20)
    albedo = sk.palette_albedo(lab, [tuple(c * 1.12 for c in p) for p in palette], rng, .08)
    img = sk.compose(albedo, dist, height, GROUT, rng, grain=.07, ao_width=2)
    return img


def paste(dst, src, x, y):
    h, w = src.shape[:2]
    dst[y:y + h, x:x + w] = src


def perimeter(img, pal, seed, entry):
    """Muralhas do contorno: a do norte mostra o topo e a face; as laterais e a do sul
    aparecem só pelo topo, com sombra no chão do lado de dentro."""
    H, W = img.shape[:2]
    rng = np.random.default_rng(seed)
    cap_h, face_h = NORTH_CAP * S, (NORTH_WALL - NORTH_CAP) * S
    # Face norte pintada (arcos, pilastras e tochas), repetida na largura da câmara.
    band = material("north")
    k = (cap_h + face_h) / band.height
    band = band.resize((round(band.width * k), cap_h + face_h), Image.LANCZOS)
    face = mirrored(band, W, cap_h + face_h, int(rng.integers(0, band.width)))
    paste(img, face, 0, 0)
    units = W // S
    # Faixa de sombra que a muralha joga no chão logo abaixo da face.
    y = NORTH_WALL * S
    img[y:y + 3, :] *= .45
    # Laterais: topo, borda interna escura e sombra no chão.
    for side in (0, 1):
        sw = SIDE_WALL * S
        c = wall_cap(sw, H, pal, rng)
        c *= np.linspace(1.05, .9, H, dtype=np.float32)[:, None, None]
        x0 = 0 if side == 0 else W - sw
        paste(img, c, x0, 0)
        edge = sw - 3 if side == 0 else 0
        img[:, x0 + edge:x0 + edge + 3] *= .4
        for k in range(10):
            xs = sw + k if side == 0 else W - sw - 1 - k
            img[NORTH_WALL * S:, xs] *= .62 + .038 * k
    # Sul: topo baixo com a escada ao meio (a porta é desenhada pelo jogo por cima).
    sh = SOUTH_WALL * S
    c = wall_cap(W, sh, pal, rng)
    c *= np.linspace(.95, .75, sh, dtype=np.float32)[:, None, None]
    gate = (units // 2 - STAIR, units // 2 + STAIR)
    keep = img[H - sh:, gate[0] * S:gate[1] * S].copy()
    paste(img, c, 0, H - sh)
    img[H - sh:H - sh + 3, :] = img[H - sh:H - sh + 3, :] * .5 + 60
    # Degraus: na entrada sobem para a vila (cada vez mais claros); nas outras câmaras
    # descem da câmara anterior (cada vez mais escuros).
    steps = keep
    for i, y in enumerate(range(0, sh, 9)):
        fade = (1 - i * .09) if not entry else (1 + i * .05)
        steps[y:y + 9] = steps[y:y + 9] * fade
        steps[y:y + 2] = steps[y:y + 2] * .5 + 40
    paste(img, steps, gate[0] * S, H - sh)


def atlas():
    """Topo (80 unidades) e face (40 unidades) da muralha de cada câmara, lado a lado na
    largura da cripta: o jogo corta o trecho certo para cada bloco, sem emendas."""
    rows = []
    rng = np.random.default_rng(404)
    for ch in chambers:
        rows.append(wall_cap(W, 80 * S, ch["wall"], rng))
        rows.append(wall_face(W, 40 * S, ch["wall"], rng))
    sk.save(np.concatenate(rows, axis=0), out / "crypt-wall.png")


def main():
    for n, room in enumerate(ROOMS):
        w, h = room["size"][0] * S, room["size"][1] * S
        ch = dict(chambers[room["style"]], seed=room["seed"])
        img = floor(ch, w, h)
        perimeter(img, ch["wall"], 99 + n, room.get("entry", False))
        # Penumbra: o centro da câmara é onde a luz das tochas chega.
        yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
        # Mais escuro que Grünwald: a mesma pedra quente, só que debaixo da terra.
        v = .82 - .26 * (((xx - w / 2) / (w / 2)) ** 2) - .14 * (((yy - h / 2) / (h / 2)) ** 2)
        img *= v[..., None]
        sk.save(img, out / f"crypt-{n}.png")
    old = out / "crypt.png"
    if old.exists():
        old.unlink()
    atlas()


if __name__ == "__main__":
    main()
