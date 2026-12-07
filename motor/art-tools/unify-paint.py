"""Acabamento comum das pinturas geradas no SpriteCook (guia: docs/arte/GUIA-DE-ESTILO.md).

Toda pintura de mapa nova passa por aqui antes de entrar no jogo:
1. Limpeza: o gerador às vezes deixa respingos azuis (restos de água) entre as casas;
   cada mancha azul fora das caixas permitidas (estandartes, fonte, poças) é coberta
   com folhagem copiada da própria pintura.
2. Cor: média e contraste de cada canal Lab são puxados 60% na direção de Grünwald
   (o recorte da praça e das casas em assets/new-world/terrain/village.png), para que
   todos os mapas tenham a mesma luz de fim de tarde e a mesma saturação.

    python3 art-tools/unify-paint.py city
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

motor = Path(__file__).resolve().parent.parent
docs = motor.parent / "docs" / "arte"
terrain = motor / "assets" / "new-world" / "terrain"

# zona -> (original do SpriteCook, tamanho final, caixas onde o azul é de verdade,
#          caixa de folhagem usada para cobrir manchas, destinos)
JOBS = {
    "city": dict(
        source=docs / "originais" / "vadronia-spritecook-0.10.95.png",
        size=(1920, 1080),
        keep_blue=[(840, 10, 910, 120), (1140, 10, 1210, 120), (880, 480, 1100, 640)],
        foliage=(740, 95, 850, 175),
        targets=[docs / "novos-mapas" / "city.png", terrain / "city.png"],
    ),
}
STRENGTH = .6


def lab(rgb):
    import cv2
    return cv2.cvtColor(np.asarray(rgb, np.uint8), cv2.COLOR_RGB2LAB).astype(np.float32)


def grunwald_reference():
    # Mesmo recorte usado como referência de estilo no SpriteCook (praça, casas, mata).
    village = Image.open(terrain / "village.png").convert("RGB")
    return village.crop((600, 440, 2600, 1560)).resize((1536, 864), Image.LANCZOS)


def clean_blue(img, keep, foliage_box):
    from scipy import ndimage
    a = np.asarray(img).astype(int)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    stray = (b > r + 20) & (b > g - 10) & (b > 60)
    for x0, y0, x1, y1 in keep:
        stray[y0:y1, x0:x1] = False
    stray = ndimage.binary_dilation(stray, iterations=7)
    labels, _ = ndimage.label(stray)
    foliage = np.asarray(img.crop(foliage_box))
    out = img.copy()
    for box in ndimage.find_objects(labels):
        ys, xs = box
        h, w = ys.stop - ys.start, xs.stop - xs.start
        if h * w < 200:
            continue
        patch = np.tile(foliage, (h // foliage.shape[0] + 1, w // foliage.shape[1] + 1, 1))[:h, :w]
        alpha = Image.fromarray((stray[box] * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2))
        out.paste(Image.fromarray(patch), (xs.start, ys.start), alpha)
    return out


def grade(img, reference, strength=STRENGTH):
    import cv2
    ref, L = lab(reference), lab(img)
    for c in range(3):
        target = (L[..., c] - L[..., c].mean()) / L[..., c].std() * ref[..., c].std() + ref[..., c].mean()
        L[..., c] = L[..., c] * (1 - strength) + target * strength
    return Image.fromarray(cv2.cvtColor(np.clip(L, 0, 255).astype(np.uint8), cv2.COLOR_LAB2RGB))


def main(zones):
    reference = grunwald_reference()
    for zone in zones:
        job = JOBS[zone]
        img = Image.open(job["source"]).convert("RGB")
        img = clean_blue(img, job["keep_blue"], job["foliage"])
        img = grade(img.resize(job["size"], Image.LANCZOS), reference)
        for target in job["targets"]:
            img.save(target, optimize=True)
        print(zone, "->", ", ".join(str(t.relative_to(motor.parent)) for t in job["targets"]))


if __name__ == "__main__":
    main(sys.argv[1:] or list(JOBS))
