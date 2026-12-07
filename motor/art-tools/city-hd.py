"""Pintura HD de Vadronia (0.10.92), montada a partir de edições do SpriteCook.

A pintura original (docs/arte/novos-mapas/city.png) foi cortada em 9 pedaços de
960 x 540 com sobreposição (passo de 480 x 270) e cada pedaço foi redesenhado no
SpriteCook (gpt-image-2, edição, 2048 x 1152) pedindo a mesma planta mais nítida.
Os ids e o prompt estão em docs/arte/novos-mapas/spritecook-vadronia.json.
Este script alinha cada pedaço à pintura (escala e deslocamento medidos por
correlação, tabela ALIGN) e junta os 9 com peso que cai perto das bordas internas,
sem emendas. Escreve docs/arte/novos-mapas/city-hd.png; depois rode
art-tools/city-terrain.py, que repavimenta o chão andável por cima.

    python3 art-tools/city-hd.py <pasta com e_<x>_<y>.png baixados do SpriteCook>
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

motor = Path(__file__).resolve().parent.parent
target = motor.parent / "docs" / "arte" / "novos-mapas" / "city-hd.png"
W, H, TW, TH = 1920, 1080, 960, 540
# (x, y) do pedaço -> (escala x, escala y, desvio x, desvio y), em pixels da pintura.
ALIGN = {
    (0, 0): (1.0, 1.005, 0, 1), (480, 0): (1.0, 1.0, 0, 1), (960, 0): (1.0, 1.0, 0, 2),
    (0, 270): (1.0, 1.005, 0, 4), (480, 270): (1.0, .995, 0, 2), (960, 270): (1.0, 1.0, 0, 1),
    (0, 540): (1.0, 1.0, 1, 2), (480, 540): (1.0, 1.0, 0, 1), (960, 540): (1.0, 1.0, -2, 1),
}


def main(folder):
    acc = np.zeros((H, W, 3))
    total = np.zeros((H, W))
    yy, xx = np.mgrid[0:TH, 0:TW].astype(np.float32)
    far = np.full((TH, TW), 1e4, np.float32)
    for (x, y), (sx, sy, dx, dy) in ALIGN.items():
        edit = Image.open(Path(folder) / f"e_{x}_{y}.png").convert("RGB").resize((TW, TH), Image.LANCZOS)
        affine = (sx, 0, TW / 2 * (1 - sx) + dx, 0, sy, TH / 2 * (1 - sy) + dy)
        tile = np.asarray(edit.transform((TW, TH), Image.AFFINE, affine, Image.BICUBIC), np.float32)
        # Distância à borda interna mais próxima; bordas do mapa não contam.
        d = np.minimum.reduce([xx if x > 0 else far, TW - 1 - xx if x + TW < W else far,
                               yy if y > 0 else far, TH - 1 - yy if y + TH < H else far])
        w = np.clip(d, 0, None) ** 6 + 1e-9
        acc[y:y + TH, x:x + TW] += tile * w[..., None]
        total[y:y + TH, x:x + TW] += w
    out = acc / total[..., None]
    Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).save(target, optimize=True)


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else motor.parent / "local-artifacts" / "spritecook-vadronia")
