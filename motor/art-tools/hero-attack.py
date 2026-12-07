"""Quadros de ataque do herói (0.10.79), feitos dos quadros parados pintados: o braço da arma é
recortado na altura do ombro, girado e colado de volta, e o buraco que ele deixa no tronco é
preenchido com as cores vizinhas. Dois quadros por direção: preparo (a) e golpe (b). A tela
ganha margem em cima e dos lados, por igual, para os pés continuarem no mesmo lugar.
Rode a partir de motor/:
    python3 art-tools/hero-attack.py
Escreve assets/new-world/actor/hero-attack-{a,b}-{direção}.png e imprime as mãos para
game/data/hero-hands.js.
"""
import colorsys, json, math
from pathlib import Path
from PIL import Image, ImageDraw

root = Path(__file__).resolve().parent.parent / "assets" / "new-world" / "actor"
pad_x, pad_top = 34, 40

# Quadro parado, contorno do braço da arma, ombro (pivô), punho e as direções que o punho
# aponta (a partir do ombro) no preparo e no golpe.
arms = {
    "down": ("hero-0", [(0, 66), (17, 66), (18, 114), (0, 114)], (10, 68), (9, 104), (-.55, -.85), (.45, .9)),
    "up": ("hero-2", [(52, 66), (69, 66), (69, 114), (52, 114)], (60, 68), (62, 104), (.95, .15), (-.25, -1)),
    "right": ("hero-1", [(14, 72), (41, 72), (41, 118), (14, 118)], (27, 74), (27, 109), (-.65, -.8), (1, .18)),
    "left": ("hero-3", [(17, 72), (45, 72), (45, 118), (17, 118)], (31, 74), (29, 109), (.65, -.8), (-1, .18)),
}

def coat(pixel):
    """O casaco verde-azulado fica no corpo: só manga, braçadeira, punho e contorno saem."""
    r, g, b, a = pixel
    hue, sat, val = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
    return a > 0 and .42 <= hue <= .6 and sat > .15 and val > .16

def fill_hole(image, hole):
    """Preenche os pixels do buraco que ficam dentro do corpo com a cor dos vizinhos."""
    px = image.load()
    w, h = image.size
    inside = set()
    for y in range(h):
        row = [x for x in range(w) if px[x, y][3] > 0 and (x, y) not in hole]
        if not row:
            continue
        lo, hi = min(row), max(row)
        for x in range(lo, hi + 1):
            if (x, y) in hole:
                inside.add((x, y))
    todo = set(inside)
    while todo:
        done = []
        for x, y in todo:
            near = [px[x + dx, y + dy] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))
                    if 0 <= x + dx < w and 0 <= y + dy < h and px[x + dx, y + dy][3] > 0 and (x + dx, y + dy) not in todo]
            # Prefere o pano às linhas de contorno, para o remendo não virar uma mancha escura.
            light = [c for c in near if max(c[:3]) > 60]
            near = light or near
            if near:
                done.append(((x, y), tuple(sum(c[i] for c in near) // len(near) for i in range(3)) + (255,)))
        if not done:
            break
        for (x, y), color in done:
            px[x, y] = color
            todo.discard((x, y))

def rotate_point(p, c, a):
    x, y = p[0] - c[0], p[1] - c[1]
    return (c[0] + x * math.cos(a) - y * math.sin(a), c[1] + x * math.sin(a) + y * math.cos(a))

hands = {}
for direction, (name, polygon, shoulder, fist, windup, strike) in arms.items():
    base = Image.open(root / f"{name}.png").convert("RGBA")
    w, h = base.size
    mask = Image.new("L", base.size, 0)
    ImageDraw.Draw(mask).polygon(polygon, fill=255)
    arm = Image.new("RGBA", base.size)
    arm.paste(base, (0, 0), mask)
    body = base.copy()
    hole = set()
    mpx, bpx = mask.load(), body.load()
    src = base.load()
    dark = lambda c: max(c[:3]) < 70
    def limb(x, y):
        # Contorno escuro só vai junto quando encosta numa parte clara do braço.
        c = src[x, y]
        if c[3] == 0 or coat(c):
            return False
        # De frente e de costas o braço fica na beira do corpo: tudo o que não é casaco sai.
        if direction in ("down", "up") or not dark(c):
            return True
        return any(0 <= x + dx < w and 0 <= y + dy < h and mpx[x + dx, y + dy] and src[x + dx, y + dy][3] > 0
                   and not dark(src[x + dx, y + dy]) and not coat(src[x + dx, y + dy])
                   for dx in (-1, 0, 1) for dy in (-1, 0, 1))
    for y in range(h):
        for x in range(w):
            if mpx[x, y] and limb(x, y):
                hole.add((x, y))
                bpx[x, y] = (0, 0, 0, 0)
            elif mpx[x, y]:
                arm.putpixel((x, y), (0, 0, 0, 0))
    fill_hole(body, hole)
    rest = math.atan2(fist[1] - shoulder[1], fist[0] - shoulder[0])
    for pose, target in (("a", windup), ("b", strike)):
        turn = math.atan2(target[1], target[0]) - rest
        canvas = Image.new("RGBA", (w + 2 * pad_x, h + pad_top))
        canvas.alpha_composite(body, (pad_x, pad_top))
        moved = Image.new("RGBA", canvas.size)
        moved.alpha_composite(arm, (pad_x, pad_top))
        pivot = (shoulder[0] + pad_x, shoulder[1] + pad_top)
        # PIL gira no sentido anti-horário em graus; na tela (y para baixo) o ângulo é o oposto.
        moved = moved.rotate(-math.degrees(turn), resample=Image.NEAREST, center=pivot)
        # De costas, o braço levantado passa por trás da cabeça; nas outras direções, na frente.
        if direction == "up" and pose == "b":
            moved.alpha_composite(canvas)
            canvas = moved
        else:
            canvas.alpha_composite(moved)
        canvas.save(root / f"hero-attack-{pose}-{direction}.png")
        fx, fy = rotate_point((fist[0] + pad_x, fist[1] + pad_top), pivot, turn)
        hands[f"hero-attack-{pose}-{direction}"] = {"main": [round(fx), round(fy)], "angle": round(math.atan2(target[1], target[0]), 2)}
print(json.dumps(hands))
